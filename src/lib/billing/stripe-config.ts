import { serverEnv } from "@/lib/env";

import type { PlanKey } from "./plans";

/** Map Stripe Price id → plan (from env). Unknown ids → null. */
export function planKeyFromStripePriceId(
  priceId: string | null | undefined,
): PlanKey | null {
  if (!priceId) return null;
  if (priceId === serverEnv.STRIPE_PRICE_STARTER) return "starter";
  if (priceId === serverEnv.STRIPE_PRICE_PRO) return "pro";
  if (priceId === serverEnv.STRIPE_PRICE_SCALE) return "scale";
  return null;
}

export function stripePriceIdForPlan(plan: PlanKey): string | null {
  switch (plan) {
    case "starter":
      return serverEnv.STRIPE_PRICE_STARTER ?? null;
    case "pro":
      return serverEnv.STRIPE_PRICE_PRO ?? null;
    case "scale":
      return serverEnv.STRIPE_PRICE_SCALE ?? null;
    default:
      return null;
  }
}

export function trialDaysForCheckout(): number | undefined {
  const d = serverEnv.STRIPE_TRIAL_DAYS;
  if (d === undefined || d === null || Number.isNaN(d) || d <= 0) {
    return undefined;
  }
  return Math.min(90, Math.floor(d));
}
