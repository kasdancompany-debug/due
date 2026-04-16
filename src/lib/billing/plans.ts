/**
 * Product tiers (must match DB `organizations.plan_key` check constraint).
 * Prices are configured in Stripe; amounts here are for UI copy only.
 */
export type PlanKey = "starter" | "pro" | "scale";

export type PlanLimits = {
  /** Max renewal items; null = unlimited */
  maxRenewals: number | null;
  /** Max workspace members (seats) */
  maxMembers: number | null;
  /** Max distinct organizations per account (future-proof) */
  maxWorkspaces: number | null;
};

export const PLANS: Record<
  PlanKey,
  {
    name: string;
    priceLabel: string;
    /** Display only — charge amounts come from Stripe Prices */
    tagline: string;
    limits: PlanLimits;
    features: string[];
    highlight?: boolean;
  }
> = {
  starter: {
    name: "Starter",
    priceLabel: "$99",
    tagline: "For teams moving from spreadsheets to a system of record",
    limits: {
      maxRenewals: 50,
      maxMembers: 3,
      maxWorkspaces: 1,
    },
    features: [
      "1 workspace",
      "Up to 50 tracked items",
      "Up to 3 members",
      "Reminders and activity history",
    ],
  },
  pro: {
    name: "Pro",
    priceLabel: "$299",
    tagline: "For growing teams with shared operational accountability",
    limits: {
      maxRenewals: 250,
      maxMembers: 10,
      maxWorkspaces: 3,
    },
    features: [
      "Up to 3 workspaces",
      "Up to 250 tracked items",
      "Up to 10 members",
      "Everything in Starter",
    ],
    highlight: true,
  },
  scale: {
    name: "Scale",
    priceLabel: "$499",
    tagline: "For enterprise-scale operational portfolios",
    limits: {
      maxRenewals: null,
      maxMembers: null,
      maxWorkspaces: null,
    },
    features: [
      "Unlimited tracked items",
      "Unlimited members (fair use)",
      "Unlimited workspaces",
      "Priority support (coming soon)",
    ],
  },
};

export function planLabel(key: PlanKey | null): string {
  if (!key) return "No active plan";
  return PLANS[key].name;
}
