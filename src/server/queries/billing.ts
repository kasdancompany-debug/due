import "server-only";

import {
  billingWriteMode,
  effectivePlanKeyForLimits,
  limitsForEffectivePlan,
  renewalLimitWarningThreshold,
  type BillingWriteMode,
} from "@/lib/billing/access";
import { parsePlanKey } from "@/lib/billing/plan-key";
import type { PlanKey } from "@/lib/billing/plans";
import { PLANS } from "@/lib/billing/plans";
import { createClient } from "@/lib/supabase/server";
import type { OrganizationRow } from "@/types/database";

export type OrgBillingSnapshot = {
  organizationId: string;
  organizationName: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  planKey: PlanKey | null;
  subscriptionStatus: string | null;
  subscriptionCurrentPeriodEnd: string | null;
  trialEndsAt: string | null;
  effectivePlan: PlanKey;
  limits: ReturnType<typeof limitsForEffectivePlan>;
  writeMode: BillingWriteMode;
  renewalCount: number;
  memberCount: number;
  renewalWarning: "at" | "near" | null;
};

export async function getOrgBillingSnapshot(
  organizationId: string,
): Promise<OrgBillingSnapshot | null> {
  const supabase = await createClient();
  const { data: org, error: orgErr } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", organizationId)
    .maybeSingle();

  if (orgErr || !org) {
    if (orgErr) console.error("getOrgBillingSnapshot", orgErr.message);
    return null;
  }

  const row = org as OrganizationRow;

  const [{ count: renewalCount }, { count: memberCount }] = await Promise.all([
    supabase
      .from("renewal_items")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organizationId),
    supabase
      .from("organization_members")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organizationId),
  ]);

  const planKey = parsePlanKey(row.plan_key);
  const effectivePlan = effectivePlanKeyForLimits({
    planKey,
    subscriptionStatus: row.subscription_status,
  });

  const limits = limitsForEffectivePlan(effectivePlan);
  const writeMode = billingWriteMode(row.subscription_status);
  const renewalWarning = renewalLimitWarningThreshold(
    renewalCount ?? 0,
    effectivePlan,
  );

  return {
    organizationId,
    organizationName: row.name,
    stripeCustomerId: row.stripe_customer_id,
    stripeSubscriptionId: row.stripe_subscription_id,
    planKey,
    subscriptionStatus: row.subscription_status,
    subscriptionCurrentPeriodEnd: row.subscription_current_period_end,
    trialEndsAt: row.trial_ends_at,
    effectivePlan,
    limits,
    writeMode,
    renewalCount: renewalCount ?? 0,
    memberCount: memberCount ?? 0,
    renewalWarning,
  };
}

export function formatPlanSummary(snapshot: OrgBillingSnapshot): string {
  const name = PLANS[snapshot.effectivePlan].name;
  const st = snapshot.subscriptionStatus;
  if (!st) {
    return `${name} limits (subscribe to unlock paid tiers)`;
  }
  if (st === "trialing") return `${name} · Trial`;
  if (st === "active") return `${name} · Active`;
  if (st === "past_due") return `${name} · Past due`;
  if (st === "canceled") return `Canceled`;
  return `${name} · ${st.replace(/_/g, " ")}`;
}
