import { formatShortDate } from "@/lib/renewals/format";
import type { ReminderDeliveryRow } from "@/types/database";

export function formatDeliveryLine(row: ReminderDeliveryRow): string {
  const when = formatShortDate(row.anchor_deadline_date);
  const to = row.recipient_email;
  const st = row.status === "sent" ? "Sent" : "Failed";
  return `${st} · ${when} · ${to}`;
}
