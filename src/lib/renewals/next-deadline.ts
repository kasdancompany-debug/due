import type { RenewalType } from "@/types/database";

/** Mirrors SQL `public.renewal_next_deadline` */
export function renewalNextDeadline(
  renewalType: RenewalType,
  renewalDate: string | null,
  expiryDate: string | null,
): string | null {
  if (renewalType === "expiry_only") {
    return expiryDate;
  }
  return renewalDate ?? expiryDate ?? null;
}

export const DUE_SOON_DAYS = 30;

/** Calendar-day comparison in local timezone */
export function daysUntil(dateIso: string | null): number | null {
  if (!dateIso) return null;
  const target = parseLocalDate(dateIso);
  if (!target) return null;
  const today = startOfLocalDay(new Date());
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function parseLocalDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  return new Date(y, mo, d);
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
