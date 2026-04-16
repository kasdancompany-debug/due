import type { PlanKey } from "@/lib/billing/plans";

/** Single source of truth for DB → app plan key (matches `organizations.plan_key` check). */
export function parsePlanKey(
  value: string | null | undefined,
): PlanKey | null {
  if (value === "starter" || value === "pro" || value === "scale") {
    return value;
  }
  return null;
}
