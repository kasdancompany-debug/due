"use server";

import { revalidatePath } from "next/cache";

import { ACTIVITY } from "@/lib/activity/actions";
import { ENTITY } from "@/lib/activity/entity-types";
import { deriveStoredRenewalStatus } from "@/lib/renewals/display-status";
import { createClient } from "@/lib/supabase/server";
import type { RenewalType } from "@/types/database";
import { checkRenewalBatchAllowed } from "@/server/billing/renewal-guard";
import { logActivity } from "@/server/activity/log";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export type SampleImportResult =
  | { ok: true; imported: number }
  | { ok: false; error: string };

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function utcTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function sampleImportAllowed(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.ENABLE_SAMPLE_DATA_IMPORT === "true"
  );
}

type SampleRow = {
  title: string;
  vendor: string | null;
  categoryName: string;
  renewal_type: RenewalType;
  start_date: string | null;
  renewal_date: string | null;
  expiry_date: string | null;
  cost: string | null;
  currency: string;
};

export async function importSampleRenewalData(): Promise<SampleImportResult> {
  if (!sampleImportAllowed()) {
    return { ok: false, error: "Sample import is not enabled for this environment." };
  }

  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: "Sign in to import sample data." };
  }

  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    return { ok: false, error: "No workspace found." };
  }

  const supabase = await createClient();

  const { count: existing, error: countErr } = await supabase
    .from("renewal_items")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", org.organization_id);

  if (countErr) {
    return { ok: false, error: countErr.message };
  }
  if ((existing ?? 0) > 0) {
    return {
      ok: false,
      error: "Sample data is only available when you have no renewals yet.",
    };
  }

  const today = utcTodayIso();

  const categoryNames = [
    "Insurance",
    "Software & SaaS",
    "Compliance",
    "Facilities & utilities",
  ];

  const { data: existingCats } = await supabase
    .from("renewal_categories")
    .select("id, name")
    .eq("organization_id", org.organization_id);

  const byName = new Map((existingCats ?? []).map((c) => [c.name, c.id]));
  const toCreate = categoryNames.filter((n) => !byName.has(n));

  if (toCreate.length > 0) {
    const { data: inserted, error: catErr } = await supabase
      .from("renewal_categories")
      .insert(
        toCreate.map((name) => ({
          organization_id: org.organization_id,
          name,
        })),
      )
      .select("id, name");

    if (catErr || !inserted) {
      return { ok: false, error: catErr?.message ?? "Could not create categories." };
    }
    for (const c of inserted) {
      byName.set(c.name, c.id);
    }
  }

  const cid = (name: string) => byName.get(name)!;

  const rows: SampleRow[] = [
    {
      title: "General liability insurance",
      vendor: "Northbridge Risk",
      categoryName: "Insurance",
      renewal_type: "manual_renew",
      start_date: addDaysIso(today, -380),
      renewal_date: addDaysIso(today, -12),
      expiry_date: addDaysIso(today, -5),
      cost: "8420.00",
      currency: "USD",
    },
    {
      title: "Workers compensation",
      vendor: "State fund",
      categoryName: "Insurance",
      renewal_type: "manual_renew",
      start_date: addDaysIso(today, -200),
      renewal_date: addDaysIso(today, -3),
      expiry_date: addDaysIso(today, 20),
      cost: "12600.00",
      currency: "USD",
    },
    {
      title: "Company-wide Slack",
      vendor: "Slack Technologies",
      categoryName: "Software & SaaS",
      renewal_type: "auto_renew",
      start_date: addDaysIso(today, -400),
      renewal_date: addDaysIso(today, 4),
      expiry_date: null,
      cost: "11880.00",
      currency: "USD",
    },
    {
      title: "AWS production",
      vendor: "Amazon Web Services",
      categoryName: "Software & SaaS",
      renewal_type: "manual_renew",
      start_date: null,
      renewal_date: addDaysIso(today, 9),
      expiry_date: null,
      cost: "54000.00",
      currency: "USD",
    },
    {
      title: "Corporate domain bundle",
      vendor: "Registrar",
      categoryName: "Software & SaaS",
      renewal_type: "expiry_only",
      start_date: null,
      renewal_date: null,
      expiry_date: addDaysIso(today, 11),
      cost: "249.00",
      currency: "USD",
    },
    {
      title: "SOC 2 Type II audit",
      vendor: "Audit Partners LLC",
      categoryName: "Compliance",
      renewal_type: "manual_renew",
      start_date: addDaysIso(today, -300),
      renewal_date: addDaysIso(today, 18),
      expiry_date: addDaysIso(today, 400),
      cost: "22000.00",
      currency: "USD",
    },
    {
      title: "Business registration",
      vendor: "Secretary of State",
      categoryName: "Compliance",
      renewal_type: "expiry_only",
      start_date: null,
      renewal_date: null,
      expiry_date: addDaysIso(today, 26),
      cost: "350.00",
      currency: "USD",
    },
    {
      title: "Office lease",
      vendor: "Harbor Properties",
      categoryName: "Facilities & utilities",
      renewal_type: "manual_renew",
      start_date: addDaysIso(today, -500),
      renewal_date: addDaysIso(today, 45),
      expiry_date: addDaysIso(today, 365),
      cost: "96000.00",
      currency: "USD",
    },
    {
      title: "Water treatment service",
      vendor: "ClearFlow",
      categoryName: "Facilities & utilities",
      renewal_type: "auto_renew",
      start_date: null,
      renewal_date: addDaysIso(today, 52),
      expiry_date: null,
      cost: "4800.00",
      currency: "USD",
    },
    {
      title: "Notion workspace",
      vendor: "Notion Labs",
      categoryName: "Software & SaaS",
      renewal_type: "auto_renew",
      start_date: null,
      renewal_date: addDaysIso(today, 74),
      expiry_date: null,
      cost: "2880.00",
      currency: "USD",
    },
  ];

  const inserts = rows.map((r) => {
    const status = deriveStoredRenewalStatus({
      renewal_type: r.renewal_type,
      renewal_date: r.renewal_date,
      expiry_date: r.expiry_date,
    });
    return {
      organization_id: org.organization_id,
      title: r.title,
      vendor_or_provider: r.vendor,
      category_id: cid(r.categoryName),
      renewal_type: r.renewal_type,
      start_date: r.start_date,
      renewal_date: r.renewal_date,
      expiry_date: r.expiry_date,
      cost: r.cost,
      currency: r.currency,
      status,
      owner_user_id: user.id,
      created_by_user_id: user.id,
    };
  });

  const batchGuard = await checkRenewalBatchAllowed(
    org.organization_id,
    rows.length,
  );
  if (!batchGuard.ok) {
    return { ok: false, error: batchGuard.error };
  }

  const { error: insErr } = await supabase.from("renewal_items").insert(inserts);

  if (insErr) {
    return { ok: false, error: insErr.message };
  }

  await logActivity(supabase, {
    organizationId: org.organization_id,
    actorUserId: user.id,
    actorEmail: user.email ?? null,
    entityType: ENTITY.organization,
    entityId: org.organization_id,
    action: ACTIVITY.demoSampleImported,
    metadata: { count: rows.length },
  });

  revalidatePath("/dashboard");
  revalidatePath("/renewals");
  revalidatePath("/calendar");
  revalidatePath("/activity");

  return { ok: true, imported: rows.length };
}
