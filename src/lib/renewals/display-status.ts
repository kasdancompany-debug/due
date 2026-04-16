import { computeRenewalStatusFromDates } from "@/lib/renewals/compute-status";
import type { RenewalItemRow, RenewalStatus, RenewalType } from "@/types/database";

/**
 * Status persisted on save for non-terminal renewals (active / due_soon / overdue).
 */
export function deriveStoredRenewalStatus(row: {
  renewal_type: RenewalType;
  renewal_date: string | null;
  expiry_date: string | null;
}): Exclude<RenewalStatus, "completed" | "archived"> {
  return computeRenewalStatusFromDates({
    renewalType: row.renewal_type,
    renewalDate: row.renewal_date,
    expiryDate: row.expiry_date,
  });
}

/**
 * Badge + UI: terminal states stay fixed; open items reflect the latest dates.
 */
export function getRenewalDisplayStatus(row: RenewalItemRow): RenewalStatus {
  if (row.status === "completed" || row.status === "archived") {
    return row.status;
  }
  return deriveStoredRenewalStatus(row);
}
