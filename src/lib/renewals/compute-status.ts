import { DUE_SOON_DAYS, renewalNextDeadline } from "@/lib/renewals/next-deadline";
import type { RenewalStatus, RenewalType } from "@/types/database";

/**
 * Computes display status from dates when item is not completed/archived.
 * Uses calendar-day comparison in local timezone.
 */
export function computeRenewalStatusFromDates(input: {
  renewalType: RenewalType;
  renewalDate: string | null;
  expiryDate: string | null;
}): Exclude<RenewalStatus, "completed" | "archived"> {
  const next = renewalNextDeadline(
    input.renewalType,
    input.renewalDate,
    input.expiryDate,
  );
  if (!next) {
    return "active";
  }

  const today = startOfTodayLocal();
  const t = parseIsoDateOnly(next);
  if (!t) return "active";

  if (t < today) {
    return "overdue";
  }
  const diffMs = t.getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= DUE_SOON_DAYS) {
    return "due_soon";
  }
  return "active";
}

function parseIsoDateOnly(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function startOfTodayLocal(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
