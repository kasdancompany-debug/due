"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ACTIVITY } from "@/lib/activity/actions";
import { ENTITY } from "@/lib/activity/entity-types";
import { deriveStoredRenewalStatus } from "@/lib/renewals/display-status";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { parseQuickAddInput } from "@/lib/renewals/quick-add-parse";
import {
  parseRecordRenewalForm,
  parseRenewalForm,
} from "@/lib/validations/renewal";
import { logActivity } from "@/server/activity/log";
import { checkRenewalCreateAllowed } from "@/server/billing/renewal-guard";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export type RenewalActionState =
  | { ok: true }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string>;
    };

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
  if (!user) {
    redirect("/login");
  }
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    return { ok: false, error: "No workspace found." };
  }
  return {
    ok: true,
    organizationId: org.organization_id,
    userId: user.id,
    actorEmail: user.email ?? null,
  };
}

function costToDb(cost: string | null): string | null {
  if (cost === null || cost === undefined) return null;
  const n = Number(cost);
  if (Number.isNaN(n) || n < 0) return null;
  return n.toFixed(2);
}

async function verifyCategory(
  organizationId: string,
  categoryId: string | null,
): Promise<boolean> {
  if (!categoryId) return true;
  const supabase = await createClient();
  const { data } = await supabase
    .from("renewal_categories")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("id", categoryId)
    .maybeSingle();
  return !!data;
}

async function verifyMember(
  organizationId: string,
  userId: string | null,
): Promise<boolean> {
  if (!userId) return true;
  const supabase = await createClient();
  const { data } = await supabase
    .from("organization_members")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .maybeSingle();
  return !!data;
}

export async function createRenewal(
  _prev: RenewalActionState | undefined,
  formData: FormData,
): Promise<RenewalActionState> {
  const parsed = parseRenewalForm(formData);
  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
      fieldErrors: parsed.fieldErrors,
    };
  }

  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  const guard = await checkRenewalCreateAllowed(ctx.organizationId);
  if (!guard.ok) {
    return { ok: false, error: guard.error };
  }

  if (!(await verifyCategory(ctx.organizationId, parsed.data.category_id))) {
    return { ok: false, error: "Pick a valid category or leave it blank." };
  }
  if (!(await verifyMember(ctx.organizationId, parsed.data.owner_user_id))) {
    return { ok: false, error: "Owner must be a member of this workspace." };
  }

  if (!parsed.data.owner_user_id) {
    return {
      ok: false,
      error: "Assign an owner.",
      fieldErrors: { owner_user_id: "Required" },
    };
  }

  const d = parsed.data;
  const status = deriveStoredRenewalStatus({
    renewal_type: d.renewal_type,
    renewal_date: d.renewal_date,
    expiry_date: d.expiry_date,
  });

  const supabase = await createClient();
  const { data: inserted, error } = await supabase
    .from("renewal_items")
    .insert({
      organization_id: ctx.organizationId,
      title: d.title,
      vendor_or_provider: d.vendor_or_provider,
      category_id: d.category_id,
      renewal_type: d.renewal_type,
      start_date: d.start_date,
      renewal_date: d.renewal_date,
      expiry_date: d.expiry_date,
      cost: costToDb(d.cost),
      currency: d.currency,
      owner_user_id: d.owner_user_id,
      notes: d.notes,
      status,
      created_by_user_id: ctx.userId,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "Could not create renewal." };
  }

  await logActivity(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: inserted.id,
    action: ACTIVITY.renewalCreated,
    metadata: { title: d.title },
  });

  revalidatePath("/renewals");
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  redirect(`/renewals/${inserted.id}`);
}

export async function quickAddRenewal(
  _prev: RenewalActionState | undefined,
  formData: FormData,
): Promise<RenewalActionState> {
  const natural = String(formData.get("natural_language") ?? "").trim();
  const fallbackDate = String(formData.get("due_date_fallback") ?? "").trim();
  const ownerRaw = String(formData.get("owner_user_id") ?? "").trim();

  if (!ownerRaw) {
    return { ok: false, error: "Choose an owner." };
  }

  let title: string;
  let renewal_date: string;

  const nlParsed = parseQuickAddInput(natural);
  if (nlParsed.ok) {
    title = nlParsed.title;
    renewal_date = nlParsed.renewal_date;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)) {
    title = natural.trim() || "Due item";
    renewal_date = fallbackDate;
  } else {
    return { ok: false, error: nlParsed.error };
  }

  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  if (!(await verifyMember(ctx.organizationId, ownerRaw))) {
    return { ok: false, error: "Owner must be a member of this workspace." };
  }

  const guard = await checkRenewalCreateAllowed(ctx.organizationId);
  if (!guard.ok) {
    return { ok: false, error: guard.error };
  }

  const renewal_type = "manual_renew" as const;
  const status = deriveStoredRenewalStatus({
    renewal_type,
    renewal_date,
    expiry_date: null,
  });

  const supabase = await createClient();
  const { data: inserted, error } = await supabase
    .from("renewal_items")
    .insert({
      organization_id: ctx.organizationId,
      title,
      vendor_or_provider: null,
      category_id: null,
      renewal_type,
      start_date: null,
      renewal_date,
      expiry_date: null,
      cost: null,
      currency: "USD",
      owner_user_id: ownerRaw,
      notes: null,
      status,
      created_by_user_id: ctx.userId,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "Could not create item." };
  }

  await logActivity(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: inserted.id,
    action: ACTIVITY.renewalCreated,
    metadata: { title },
  });

  revalidatePath("/renewals");
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  redirect(`/renewals/${inserted.id}`);
}

export async function updateRenewal(
  _prev: RenewalActionState | undefined,
  formData: FormData,
): Promise<RenewalActionState> {
  const id = String(formData.get("id") ?? "");
  if (!id) {
    return { ok: false, error: "Missing renewal id." };
  }

  const parsed = parseRenewalForm(formData);
  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
      fieldErrors: parsed.fieldErrors,
    };
  }

  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  if (!(await verifyCategory(ctx.organizationId, parsed.data.category_id))) {
    return { ok: false, error: "Pick a valid category or leave it blank." };
  }
  if (!(await verifyMember(ctx.organizationId, parsed.data.owner_user_id))) {
    return { ok: false, error: "Owner must be a member of this workspace." };
  }

  const supabase = await createClient();
  const { data: existing, error: fetchErr } = await supabase
    .from("renewal_items")
    .select("id, status, title")
    .eq("organization_id", ctx.organizationId)
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return { ok: false, error: "Renewal not found." };
  }

  if (existing.status === "archived") {
    return {
      ok: false,
      error: "Unarchive this renewal before editing.",
    };
  }
  if (existing.status === "completed") {
    return {
      ok: false,
      error: "Completed renewals cannot be edited.",
    };
  }

  const d = parsed.data;
  const status = deriveStoredRenewalStatus({
    renewal_type: d.renewal_type,
    renewal_date: d.renewal_date,
    expiry_date: d.expiry_date,
  });

  const { error } = await supabase
    .from("renewal_items")
    .update({
      title: d.title,
      vendor_or_provider: d.vendor_or_provider,
      category_id: d.category_id,
      renewal_type: d.renewal_type,
      start_date: d.start_date,
      renewal_date: d.renewal_date,
      expiry_date: d.expiry_date,
      cost: costToDb(d.cost),
      currency: d.currency,
      owner_user_id: d.owner_user_id,
      notes: d.notes,
      status,
    })
    .eq("organization_id", ctx.organizationId)
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  const statusChanged = existing.status !== status;
  const meta: Json = statusChanged
    ? {
        title: d.title,
        from_status: existing.status,
        to_status: status,
      }
    : { title: d.title };

  await logActivity(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: id,
    action: statusChanged
      ? ACTIVITY.renewalStatusChanged
      : ACTIVITY.renewalUpdated,
    metadata: meta,
  });

  revalidatePath("/renewals");
  revalidatePath(`/renewals/${id}`);
  revalidatePath(`/renewals/${id}/edit`);
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  return { ok: true };
}

export async function deleteRenewal(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/renewals?error=missing");

  const ctx = await getOrgContext();
  if (!ctx.ok) redirect(`/renewals?error=${encodeURIComponent(ctx.error)}`);

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("renewal_items")
    .select("title")
    .eq("organization_id", ctx.organizationId)
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase
    .from("renewal_items")
    .delete()
    .eq("organization_id", ctx.organizationId)
    .eq("id", id);

  if (error) {
    redirect(`/renewals/${id}?error=${encodeURIComponent(error.message)}`);
  }

  await logActivity(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: id,
    action: ACTIVITY.renewalDeleted,
    metadata: { title: row?.title },
  });

  revalidatePath("/renewals");
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  redirect("/renewals");
}

export async function archiveRenewal(renewalId: string): Promise<RenewalActionState> {
  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("renewal_items")
    .select("title, status")
    .eq("organization_id", ctx.organizationId)
    .eq("id", renewalId)
    .maybeSingle();

  if (!row) return { ok: false, error: "Renewal not found." };
  if (row.status === "archived") {
    return { ok: false, error: "Already archived." };
  }

  const { error } = await supabase
    .from("renewal_items")
    .update({ status: "archived" })
    .eq("organization_id", ctx.organizationId)
    .eq("id", renewalId);

  if (error) return { ok: false, error: error.message };

  await logActivity(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: renewalId,
    action: ACTIVITY.renewalArchived,
    metadata: { title: row.title },
  });

  revalidatePath("/renewals");
  revalidatePath(`/renewals/${renewalId}`);
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  return { ok: true };
}

export async function completeRenewal(renewalId: string): Promise<RenewalActionState> {
  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("renewal_items")
    .select("title, status")
    .eq("organization_id", ctx.organizationId)
    .eq("id", renewalId)
    .maybeSingle();

  if (!row) return { ok: false, error: "Renewal not found." };
  if (row.status === "archived") {
    return { ok: false, error: "Unarchive before marking complete." };
  }
  if (row.status === "completed") {
    return { ok: false, error: "Already completed." };
  }

  const { error } = await supabase
    .from("renewal_items")
    .update({ status: "completed" })
    .eq("organization_id", ctx.organizationId)
    .eq("id", renewalId);

  if (error) return { ok: false, error: error.message };

  await logActivity(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: renewalId,
    action: ACTIVITY.renewalCompleted,
    metadata: { title: row.title },
  });

  revalidatePath("/renewals");
  revalidatePath(`/renewals/${renewalId}`);
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  return { ok: true };
}

export async function recordRenewalAction(
  _prev: RenewalActionState | undefined,
  formData: FormData,
): Promise<RenewalActionState> {
  const id = String(formData.get("id") ?? "");
  if (!id) {
    return { ok: false, error: "Missing renewal id." };
  }

  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  const supabase = await createClient();
  const { data: existing, error: fetchErr } = await supabase
    .from("renewal_items")
    .select(
      "id, title, renewal_type, status, renewal_date, expiry_date, vendor_or_provider",
    )
    .eq("organization_id", ctx.organizationId)
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return { ok: false, error: "Renewal not found." };
  }

  if (existing.status === "archived") {
    return { ok: false, error: "Unarchive this renewal before recording a renewal." };
  }
  if (existing.status === "completed") {
    return { ok: false, error: "Completed renewals cannot be renewed. Add a new item instead." };
  }

  const parsed = parseRecordRenewalForm(formData, existing.renewal_type);
  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
      fieldErrors: parsed.fieldErrors,
    };
  }

  let nextRenewal: string | null;
  let nextExpiry: string | null;
  if (existing.renewal_type === "expiry_only") {
    nextExpiry = parsed.data.expiry_date!;
    nextRenewal = parsed.data.renewal_date ?? null;
  } else {
    nextRenewal = parsed.data.renewal_date!;
    nextExpiry = parsed.data.expiry_date ?? existing.expiry_date;
  }

  const status = deriveStoredRenewalStatus({
    renewal_type: existing.renewal_type,
    renewal_date: nextRenewal,
    expiry_date: nextExpiry,
  });

  const { error } = await supabase
    .from("renewal_items")
    .update({
      renewal_date: nextRenewal,
      expiry_date: nextExpiry,
      status,
    })
    .eq("organization_id", ctx.organizationId)
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  await logActivity(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: id,
    action: ACTIVITY.renewalRecorded,
    metadata: {
      title: existing.title,
      renewal_date: nextRenewal,
      expiry_date: nextExpiry,
    },
  });

  revalidatePath("/renewals");
  revalidatePath(`/renewals/${id}`);
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  return { ok: true };
}

export async function unarchiveRenewal(renewalId: string): Promise<RenewalActionState> {
  const ctx = await getOrgContext();
  if (!ctx.ok) return ctx;

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("renewal_items")
    .select("title, renewal_type, renewal_date, expiry_date")
    .eq("organization_id", ctx.organizationId)
    .eq("id", renewalId)
    .maybeSingle();

  if (!row) return { ok: false, error: "Renewal not found." };

  const status = deriveStoredRenewalStatus({
    renewal_type: row.renewal_type,
    renewal_date: row.renewal_date,
    expiry_date: row.expiry_date,
  });

  const { error } = await supabase
    .from("renewal_items")
    .update({ status })
    .eq("organization_id", ctx.organizationId)
    .eq("id", renewalId);

  if (error) return { ok: false, error: error.message };

  await logActivity(supabase, {
    organizationId: ctx.organizationId,
    actorUserId: ctx.userId,
    actorEmail: ctx.actorEmail,
    entityType: ENTITY.renewalItem,
    entityId: renewalId,
    action: ACTIVITY.renewalUnarchived,
    metadata: { title: row.title },
  });

  revalidatePath("/renewals");
  revalidatePath(`/renewals/${renewalId}`);
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  return { ok: true };
}
