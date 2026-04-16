import type { PmRiskBucket } from "@/types/database";

/**
 * When `pm_risk_bucket` is unset (legacy imports), infer a bucket from title and category name.
 */
export function inferRenewalRiskBucket(input: {
  pm_risk_bucket: PmRiskBucket | null;
  title: string;
  categoryName: string | null;
}): PmRiskBucket {
  if (input.pm_risk_bucket) {
    return input.pm_risk_bucket;
  }
  const t = `${input.title} ${input.categoryName ?? ""}`.toLowerCase();

  const revenueHints =
    /\b(lease|rent|cam|tenant|rollover|occupancy|arrears|notice|option)\b/;
  const complianceHints =
    /\b(inspection|fire|life safety|permit|certificate|coi|code|covenant|compliance|osha|ada|insurance)\b/;
  const operationalHints =
    /\b(vendor|contract|service|hvac|elevator|security|janitorial|landscap|warrant)\b/;

  if (revenueHints.test(t)) return "revenue";
  if (complianceHints.test(t)) return "compliance";
  if (operationalHints.test(t)) return "operational";

  return "operational";
}
