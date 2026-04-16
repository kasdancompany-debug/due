import "server-only";

import {
  assertRenewalBatchCapacity,
  billingWriteMode,
  effectivePlanKeyForLimits,
} from "@/lib/billing/access";
import { parsePlanKey } from "@/lib/billing/plan-key";
import { createClient } from "@/lib/supabase/server";

export async function checkRenewalCreateAllowed(organizationId: string): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const supabase = await createClient();
  const { data: org, error: orgErr } = await supabase
    .from("organizations")
    .select("plan_key, subscription_status")
    .eq("id", organizationId)
    .maybeSingle();

  if (orgErr || !org) {
    return { ok: false, error: "Workspace not found." };
  }

  const status = org.subscription_status;
  const mode = billingWriteMode(status);
  if (mode === "read_only") {
    return {
      ok: false,
      error:
        "Your subscription is inactive. Renew in Billing to add or edit renewals.",
    };
  }
  if (mode === "no_new_items") {
    return {
      ok: false,
      error:
        "Payment is past due. Update your payment method in Billing before adding new renewals.",
    };
  }

  const { count, error: cErr } = await supabase
    .from("renewal_items")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", organizationId);

  if (cErr) {
    return { ok: false, error: cErr.message };
  }

  const effective = effectivePlanKeyForLimits({
    planKey: parsePlanKey(org.plan_key),
    subscriptionStatus: status,
  });

  const r = assertRenewalBatchCapacity(count ?? 0, 1, effective);
  if (!r.ok) return { ok: false, error: r.message };
  return { ok: true };
}

export async function checkRenewalBatchAllowed(
  organizationId: string,
  additional: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (additional < 1) return { ok: true };

  const supabase = await createClient();
  const { data: org, error: orgErr } = await supabase
    .from("organizations")
    .select("plan_key, subscription_status")
    .eq("id", organizationId)
    .maybeSingle();

  if (orgErr || !org) {
    return { ok: false, error: "Workspace not found." };
  }

  const status = org.subscription_status;
  const mode = billingWriteMode(status);
  if (mode === "read_only") {
    return {
      ok: false,
      error:
        "Your subscription is inactive. Renew in Billing to add or edit renewals.",
    };
  }
  if (mode === "no_new_items") {
    return {
      ok: false,
      error:
        "Payment is past due. Update your payment method in Billing before adding renewals.",
    };
  }

  const { count, error: cErr } = await supabase
    .from("renewal_items")
    .select("*", { count: "exact", head: true })
    .eq("organization_id", organizationId);

  if (cErr) {
    return { ok: false, error: cErr.message };
  }

  const effective = effectivePlanKeyForLimits({
    planKey: parsePlanKey(org.plan_key),
    subscriptionStatus: status,
  });

  const batch = assertRenewalBatchCapacity(count ?? 0, additional, effective);
  if (!batch.ok) return { ok: false, error: batch.message };
  return { ok: true };
}
