import { serverEnv } from "@/lib/env";

import { PLANS, type PlanKey, type PlanLimits } from "./plans";

export type BillingWriteMode = "full" | "no_new_items" | "read_only";

/** When false, limits and subscription gates are not enforced (local dev). */
export function isStripeBillingConfigured(): boolean {
  return Boolean(serverEnv.STRIPE_SECRET_KEY?.trim());
}

/**
 * Effective plan for **limits** (renewal/member caps).
 * - With Stripe off: behave like Scale (no caps).
 * - Pre-subscription (null status): Starter caps until they subscribe.
 * - Active / trialing: use synced `plan_key` or infer Starter.
 */
export function effectivePlanKeyForLimits(input: {
  planKey: PlanKey | null;
  subscriptionStatus: string | null;
}): PlanKey {
  if (!isStripeBillingConfigured()) {
    return "scale";
  }
  const s = input.subscriptionStatus;
  if (s === "active" || s === "trialing") {
    return input.planKey ?? "starter";
  }
  /* No subscription yet — conservative Starter caps + upgrade path */
  if (!s) {
    return "starter";
  }
  /* Past due / unpaid: keep last plan for limit math; writes gated separately */
  if (s === "past_due" || s === "unpaid") {
    return input.planKey ?? "starter";
  }
  return input.planKey ?? "starter";
}

export function limitsForEffectivePlan(key: PlanKey): PlanLimits {
  return PLANS[key].limits;
}

/** What mutations are allowed based on subscription state. */
export function billingWriteMode(subscriptionStatus: string | null): BillingWriteMode {
  if (!isStripeBillingConfigured()) {
    return "full";
  }
  const s = subscriptionStatus;
  if (s === "active" || s === "trialing") {
    return "full";
  }
  if (s === "past_due") {
    /* Payment retry in progress — don’t add load; edits to existing OK */
    return "no_new_items";
  }
  if (!s) {
    /* Not subscribed yet — allow onboarding usage within Starter limits */
    return "full";
  }
  if (
    s === "canceled" ||
    s === "incomplete_expired" ||
    s === "unpaid" ||
    s === "paused"
  ) {
    return "read_only";
  }
  /* incomplete: user abandoned checkout */
  if (s === "incomplete") {
    return "full";
  }
  return "read_only";
}

export function assertRenewalBatchCapacity(
  currentCount: number,
  additional: number,
  effectivePlan: PlanKey,
): { ok: true } | { ok: false; message: string } {
  const max = limitsForEffectivePlan(effectivePlan).maxRenewals;
  if (max === null) return { ok: true };
  if (additional < 1) return { ok: true };
  if (currentCount + additional > max) {
    return {
      ok: false,
      message: `Your ${PLANS[effectivePlan].name} plan allows up to ${max} renewal items. Upgrade to add more.`,
    };
  }
  return { ok: true };
}

export function assertWithinRenewalLimit(
  currentCount: number,
  effectivePlan: PlanKey,
): { ok: true } | { ok: false; message: string } {
  return assertRenewalBatchCapacity(currentCount, 1, effectivePlan);
}

export function assertWithinMemberLimit(
  currentMembers: number,
  effectivePlan: PlanKey,
): { ok: true } | { ok: false; message: string } {
  const max = limitsForEffectivePlan(effectivePlan).maxMembers;
  if (max === null) return { ok: true };
  if (currentMembers >= max) {
    return {
      ok: false,
      message: `Your ${PLANS[effectivePlan].name} plan allows up to ${max} users.`,
    };
  }
  return { ok: true };
}

export function renewalLimitWarningThreshold(
  current: number,
  effectivePlan: PlanKey,
): "at" | "near" | null {
  const max = limitsForEffectivePlan(effectivePlan).maxRenewals;
  if (max === null) return null;
  if (current >= max) return "at";
  if (current >= Math.floor(max * 0.85)) return "near";
  return null;
}
