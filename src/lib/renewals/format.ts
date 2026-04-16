import { DUE_SOON_DAYS, daysUntil } from "@/lib/renewals/next-deadline";
import type { RenewalType } from "@/types/database";

export const RENEWAL_TYPE_LABELS: Record<RenewalType, string> = {
  auto_renew: "Auto-renew",
  manual_renew: "Manual renew",
  expiry_only: "Expiry only",
};

export function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const raw = iso.trim();
  if (!raw) return "—";
  const d = new Date(raw + "T12:00:00");
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatMoney(amount: string | null, currency: string): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const n = Number(amount);
  if (Number.isNaN(n)) return `${amount} ${currency}`;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${n} ${currency}`;
  }
}

export function dueSoonLabel(nextDeadlineIso: string | null): string | null {
  const days = daysUntil(nextDeadlineIso);
  if (days === null) return null;
  if (days < 0) {
    return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
  }
  if (days === 0) return "Due today";
  if (days <= DUE_SOON_DAYS) {
    return `Due in ${days} day${days === 1 ? "" : "s"}`;
  }
  return null;
}
