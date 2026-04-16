import "server-only";

import { previewSendDateForOffset } from "@/lib/reminders/calendar";
import { createClient } from "@/lib/supabase/server";
import type { ReminderDeliveryRow, RenewalReminderRow } from "@/types/database";

export type ReminderPreviewRow = {
  reminder: RenewalReminderRow;
  sendOnLabel: string;
  offsetLabel: string;
};

function offsetLabel(offsetDays: number): string {
  if (offsetDays < 0) {
    const n = Math.abs(offsetDays);
    return n === 1 ? "1 day after deadline" : `${n} days after deadline`;
  }
  if (offsetDays === 0) return "Same day as deadline";
  if (offsetDays === 1) return "1 day before";
  return `${offsetDays} days before`;
}

export async function getReminderSchedulePreview(
  organizationId: string,
  renewalItemId: string,
  nextDeadlineYmd: string | null,
  timezone: string,
): Promise<ReminderPreviewRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_reminders")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("renewal_item_id", renewalItemId)
    .order("offset_days", { ascending: false });

  if (error || !data) {
    return [];
  }

  const rows = data as RenewalReminderRow[];
  if (!nextDeadlineYmd) {
    return rows.map((r) => ({
      reminder: r,
      sendOnLabel: "—",
      offsetLabel: offsetLabel(r.offset_days),
    }));
  }

  const anchor = nextDeadlineYmd.slice(0, 10);
  return rows.map((r) => {
    const sendYmd = previewSendDateForOffset({
      anchorDeadlineYmd: anchor,
      offsetDays: r.offset_days,
    });
    const sendOn = new Date(`${sendYmd}T12:00:00.000Z`).toLocaleDateString(
      undefined,
      { dateStyle: "medium", timeZone: timezone || "UTC" },
    );
    return {
      reminder: r,
      sendOnLabel: sendOn,
      offsetLabel: offsetLabel(r.offset_days),
    };
  });
}

export async function listRecentReminderDeliveries(
  organizationId: string,
  renewalItemId: string,
  limit = 12,
): Promise<ReminderDeliveryRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reminder_deliveries")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("renewal_item_id", renewalItemId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return [];
  }
  return (data ?? []) as ReminderDeliveryRow[];
}
