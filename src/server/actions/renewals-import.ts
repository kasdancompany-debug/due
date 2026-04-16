"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ACTIVITY } from "@/lib/activity/actions";
import { ENTITY } from "@/lib/activity/entity-types";
import { deriveStoredRenewalStatus } from "@/lib/renewals/display-status";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/server/activity/log";
import { getSessionUser } from "@/server/auth/session";
import { checkRenewalBatchAllowed } from "@/server/billing/renewal-guard";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import type { RenewalType } from "@/types/database";

const csvImportRowSchema = z.object({
  title: z.string().trim().min(1).max(200),
  vendor_or_provider: z.string().trim().max(200).nullable().optional(),
  category_name: z.string().trim().max(120).nullable().optional(),
  renewal_date: z.string().trim().nullable().optional(),
  expiry_date: z.string().trim().nullable().optional(),
  cost: z.string().trim().nullable().optional(),
});

type CsvImportRowInput = z.infer<typeof csvImportRowSchema>;

export type CsvImportResult =
  | {
      ok: true;
      inserted: number;
      skipped: number;
      errors: string[];
    }
  | { ok: false; error: string; errors?: string[] };

function validDate(v: string | null | undefined): string | null {
  if (!v) return null;
  const s = v.trim();
  if (!s) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function validCost(v: string | null | undefined): string | null {
  if (!v) return null;
  const s = v.trim().replace(/[$,]/g, "");
  if (!s) return null;
  const n = Number(s);
  if (Number.isNaN(n) || n < 0) return null;
  return n.toFixed(2);
}

async function getOrgContext(): Promise<
  | {
      ok: true;
      organizationId: string;
      userId: string;
      actorEmail: string | null;
    }
  | { ok: false; error: string }
> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Sign in to import renewals." };
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) return { ok: false, error: "No workspace found." };
  return {
    ok: true,
    organizationId: org.organization_id,
    userId: user.id,
    actorEmail: user.email ?? null,
  };
}

export async function importRenewalsFromCsv(
  rows: CsvImportRowInput[],
): Promise<CsvImportResult> {
  if (!rows.length) {
    return { ok: false, error: "Nothing to import." };
  }
  if (rows.length > 500) {
    return { ok: false, error: "Import up to 500 rows at a time." };
  }

  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  type ParsedRowOk = { index: number; data: CsvImportRowInput };
  const parsedRows: ParsedRowOk[] = rows
    .map((row, index) => {
      const parsed = csvImportRowSchema.safeParse(row);
      return parsed.success ? { index, data: parsed.data } : null;
    })
    .filter((r): r is ParsedRowOk => r !== null);

  if (!parsedRows.length) {
    return { ok: false, error: "No valid rows to import." };
  }

  const prepared: Array<{
    title: string;
    vendor_or_provider: string | null;
    category_name: string | null;
    renewal_date: string | null;
    expiry_date: string | null;
    cost: string | null;
    renewal_type: RenewalType;
    row: number;
  }> = [];
  const errors: string[] = [];

  for (const item of parsedRows) {
    const row = item.data;
    const renewalDate = validDate(row.renewal_date);
    const expiryDate = validDate(row.expiry_date);
    if (!renewalDate && !expiryDate) {
      errors.push(`Row ${item.index + 2}: Add renewal date or expiry date.`);
      continue;
    }
    if (row.renewal_date && !renewalDate) {
      errors.push(`Row ${item.index + 2}: Renewal date must be YYYY-MM-DD.`);
      continue;
    }
    if (row.expiry_date && !expiryDate) {
      errors.push(`Row ${item.index + 2}: Expiry date must be YYYY-MM-DD.`);
      continue;
    }
    const cost = validCost(row.cost);
    if (row.cost && !cost) {
      errors.push(`Row ${item.index + 2}: Invalid cost value.`);
      continue;
    }

    prepared.push({
      title: row.title.trim(),
      vendor_or_provider: row.vendor_or_provider?.trim() || null,
      category_name: row.category_name?.trim() || null,
      renewal_date: renewalDate,
      expiry_date: expiryDate,
      cost,
      renewal_type: renewalDate ? "manual_renew" : "expiry_only",
      row: item.index + 2,
    });
  }

  if (!prepared.length) {
    return {
      ok: false,
      error: "All rows were invalid. Fix errors and try again.",
      errors: errors.slice(0, 20),
    };
  }

  const guard = await checkRenewalBatchAllowed(ctx.organizationId, prepared.length);
  if (!guard.ok) {
    return { ok: false, error: guard.error };
  }

  const supabase = await createClient();
  const categoryNames = [
    ...new Set(prepared.map((r) => r.category_name).filter(Boolean)),
  ] as string[];
  const categoryIdByName = new Map<string, string>();

  if (categoryNames.length > 0) {
    const { data: existing } = await supabase
      .from("renewal_categories")
      .select("id, name")
      .eq("organization_id", ctx.organizationId)
      .in("name", categoryNames);

    for (const c of existing ?? []) {
      categoryIdByName.set(c.name.toLowerCase(), c.id);
    }

    for (const name of categoryNames) {
      const key = name.toLowerCase();
      if (categoryIdByName.has(key)) continue;
      const { data: created, error: createErr } = await supabase
        .from("renewal_categories")
        .insert({
          organization_id: ctx.organizationId,
          name,
        })
        .select("id, name")
        .single();
      if (createErr || !created) {
        errors.push(`Could not create category "${name}".`);
        continue;
      }
      categoryIdByName.set(created.name.toLowerCase(), created.id);
    }
  }

  const insertPayload = prepared.map((r) => ({
    organization_id: ctx.organizationId,
    title: r.title,
    vendor_or_provider: r.vendor_or_provider,
    category_id: r.category_name
      ? (categoryIdByName.get(r.category_name.toLowerCase()) ?? null)
      : null,
    renewal_type: r.renewal_type,
    renewal_date: r.renewal_date,
    expiry_date: r.expiry_date,
    cost: r.cost,
    currency: "USD",
    owner_user_id: null,
    notes: null,
    status: deriveStoredRenewalStatus({
      renewal_type: r.renewal_type,
      renewal_date: r.renewal_date,
      expiry_date: r.expiry_date,
    }),
    created_by_user_id: ctx.userId,
  }));

  const { data: inserted, error: insertErr } = await supabase
    .from("renewal_items")
    .insert(insertPayload)
    .select("id, title");

  if (insertErr) {
    return { ok: false, error: `Import failed: ${insertErr.message}` };
  }

  await Promise.all(
    (inserted ?? []).map((row) =>
      logActivity(supabase, {
        organizationId: ctx.organizationId,
        actorUserId: ctx.userId,
        actorEmail: ctx.actorEmail,
        entityType: ENTITY.renewalItem,
        entityId: row.id,
        action: ACTIVITY.renewalCreated,
        metadata: { title: row.title, source: "csv_import" },
      }),
    ),
  );

  revalidatePath("/renewals");
  revalidatePath("/dashboard");
  revalidatePath("/activity");

  return {
    ok: true,
    inserted: inserted?.length ?? 0,
    skipped: rows.length - (inserted?.length ?? 0),
    errors: errors.slice(0, 20),
  };
}
