import "server-only";

import { Resend } from "resend";

import {
  buildReminderBodyLine,
  buildReminderText,
  buildReminderUrgencyTitle,
  buildDaysRemainingLabel,
  buildReminderHtml,
  buildReminderSubject,
  renewalDetailUrl,
  type ReminderEmailKind,
} from "@/lib/email/reminder-templates";
import {
  calendarTodayInTimeZone,
  daysFromTodayToDeadline,
} from "@/lib/reminders/calendar";
import { ACTIVITY } from "@/lib/activity/actions";
import { ENTITY } from "@/lib/activity/entity-types";
import { logActivity } from "@/server/activity/log";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";
import type { RenewalItemWithDeadlineRow } from "@/types/database";

const OPEN = ["active", "due_soon", "overdue"] as const;
const MAX_SENDS_PER_RUN = 80;
const MS_BETWEEN_SENDS = 120;

type OrgRow = {
  id: string;
  name: string;
  reminder_timezone: string;
  notification_email: string | null;
};

export type ProcessRemindersResult = {
  scanned: number;
  sent: number;
  skipped: number;
  failed: number;
  errors: string[];
};

function classifyOffset(offsetDays: number): ReminderEmailKind {
  if (offsetDays < 0) return "overdue";
  if (offsetDays === 0) return "same_day";
  return "before";
}

async function resolveRecipientEmail(input: {
  admin: ReturnType<typeof createServiceRoleClient>;
  ownerUserId: string | null;
  notificationEmail: string | null;
}): Promise<string | null> {
  if (input.notificationEmail?.trim()) {
    return input.notificationEmail.trim();
  }
  if (!input.ownerUserId) {
    return null;
  }
  const { data, error } = await input.admin.auth.admin.getUserById(
    input.ownerUserId,
  );
  if (error || !data.user?.email) {
    return null;
  }
  return data.user.email;
}

export async function processDueReminders(): Promise<ProcessRemindersResult> {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";

  const result: ProcessRemindersResult = {
    scanned: 0,
    sent: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  if (!resendKey) {
    result.errors.push("RESEND_API_KEY is not set; skipping send.");
    return result;
  }

  const resend = new Resend(resendKey);
  const admin = createServiceRoleClient();

  const { data: reminderRows, error: rErr } = await admin
    .from("renewal_reminders")
    .select(
      "id, organization_id, renewal_item_id, offset_days, is_active, last_sent_for_deadline",
    )
    .eq("is_active", true);

  if (rErr || !reminderRows) {
    result.errors.push(rErr?.message ?? "Failed to load reminders");
    return result;
  }

  const itemIds = [...new Set(reminderRows.map((r) => r.renewal_item_id))];
  if (itemIds.length === 0) {
    return result;
  }

  const { data: items, error: iErr } = await admin
    .from("renewal_items_with_deadline")
    .select("*")
    .in("id", itemIds);

  if (iErr || !items) {
    result.errors.push(iErr?.message ?? "Failed to load renewal items");
    return result;
  }

  const itemById = new Map(
    (items as RenewalItemWithDeadlineRow[]).map((row) => [row.id, row]),
  );

  const orgIds = [...new Set(reminderRows.map((r) => r.organization_id))];
  const { data: orgs, error: oErr } = await admin
    .from("organizations")
    .select("id, name, reminder_timezone, notification_email")
    .in("id", orgIds);

  if (oErr || !orgs) {
    result.errors.push(oErr?.message ?? "Failed to load organizations");
    return result;
  }

  const orgById = new Map((orgs as OrgRow[]).map((o) => [o.id, o]));

  for (const rem of reminderRows) {
    if (result.sent >= MAX_SENDS_PER_RUN) {
      break;
    }

    result.scanned += 1;
    const item = itemById.get(rem.renewal_item_id);
    const org = orgById.get(rem.organization_id);
    if (!item || !org) {
      result.skipped += 1;
      continue;
    }

    if (!OPEN.includes(item.status as (typeof OPEN)[number])) {
      result.skipped += 1;
      continue;
    }

    const deadline = item.next_deadline;
    if (!deadline) {
      result.skipped += 1;
      continue;
    }

    const tz = org.reminder_timezone || "UTC";
    const today = calendarTodayInTimeZone(tz);
    const anchor = deadline.slice(0, 10);
    const days = daysFromTodayToDeadline(today, anchor);

    if (days === null) {
      result.skipped += 1;
      continue;
    }

    if (days !== rem.offset_days) {
      result.skipped += 1;
      continue;
    }

    if (rem.last_sent_for_deadline === anchor) {
      result.skipped += 1;
      continue;
    }

    const { data: existing } = await admin
      .from("reminder_deliveries")
      .select("id")
      .eq("renewal_reminder_id", rem.id)
      .eq("anchor_deadline_date", anchor)
      .maybeSingle();

    if (existing) {
      result.skipped += 1;
      continue;
    }

    const recipient = await resolveRecipientEmail({
      admin,
      ownerUserId: item.owner_user_id,
      notificationEmail: org.notification_email,
    });

    if (!recipient) {
      result.skipped += 1;
      result.errors.push(`No email for item ${item.id}`);
      continue;
    }

    const kind = classifyOffset(rem.offset_days);
    const subject = buildReminderSubject({
      kind,
      title: item.title,
      offsetDays: rem.offset_days,
    });

    const deadlineFormatted = new Date(`${anchor}T12:00:00.000Z`).toLocaleDateString(
      undefined,
      { dateStyle: "long", timeZone: tz },
    );

    const bodyLine = buildReminderBodyLine({
      kind,
      offsetDays: rem.offset_days,
    });
    const urgencyTitle = buildReminderUrgencyTitle({
      kind,
      offsetDays: rem.offset_days,
    });
    const daysRemainingLabel = buildDaysRemainingLabel({
      kind,
      offsetDays: rem.offset_days,
    });
    const renewalUrl = renewalDetailUrl(item.id);

    const html = buildReminderHtml({
      orgName: org.name,
      title: item.title,
      vendor: item.vendor_or_provider,
      deadlineFormatted,
      urgencyTitle,
      bodyLine,
      daysRemainingLabel,
      renewalUrl,
    });
    const text = buildReminderText({
      urgencyTitle,
      title: item.title,
      vendor: item.vendor_or_provider,
      deadlineFormatted,
      daysRemainingLabel,
      bodyLine,
      renewalUrl,
    });

    const { data: reservedDelivery, error: reserveErr } = await admin
      .from("reminder_deliveries")
      .insert({
        organization_id: rem.organization_id,
        renewal_item_id: rem.renewal_item_id,
        renewal_reminder_id: rem.id,
        anchor_deadline_date: anchor,
        recipient_email: recipient,
        status: "pending",
      })
      .select("id")
      .single();

    if (reserveErr?.code === "23505") {
      result.skipped += 1;
      continue;
    }
    if (reserveErr || !reservedDelivery) {
      result.failed += 1;
      result.errors.push(reserveErr?.message ?? "Failed to reserve reminder delivery.");
      continue;
    }

    try {
      const { data: sendData, error: sendErr } = await resend.emails.send({
        from: `Due <${fromEmail}>`,
        to: recipient,
        subject,
        html,
        text,
      });

      if (sendErr) {
        result.failed += 1;
        result.errors.push(sendErr.message);

        await admin
          .from("reminder_deliveries")
          .update({
            status: "failed",
            error_message: sendErr.message,
          })
          .eq("id", reservedDelivery.id);

        continue;
      }

      const messageId =
        sendData && typeof sendData === "object" && "id" in sendData
          ? String((sendData as { id?: string }).id ?? "")
          : null;

      const { error: insErr } = await admin
        .from("reminder_deliveries")
        .update({
          resend_message_id: messageId || null,
          status: "sent",
          error_message: null,
        })
        .eq("id", reservedDelivery.id);

      if (insErr) {
        result.failed += 1;
        result.errors.push(insErr.message);
        continue;
      }

      await admin
        .from("renewal_reminders")
        .update({
          last_sent_at: new Date().toISOString(),
          last_sent_for_deadline: anchor,
        })
        .eq("id", rem.id);

      const meta: Json = {
        title: item.title,
        reminder_id: rem.id,
        offset_days: rem.offset_days,
        days_remaining_label: daysRemainingLabel,
        anchor_deadline: anchor,
        recipient,
        resend_message_id: messageId,
        delivery_id: reservedDelivery.id,
      };

      await logActivity(admin, {
        organizationId: rem.organization_id,
        actorUserId: null,
        entityType: ENTITY.renewalItem,
        entityId: item.id,
        action: ACTIVITY.reminderEmailSent,
        metadata: meta,
      });

      result.sent += 1;
      await new Promise((r) => setTimeout(r, MS_BETWEEN_SENDS));
    } catch (e) {
      result.failed += 1;
      const errMessage = e instanceof Error ? e.message : String(e);
      result.errors.push(errMessage);
      await admin
        .from("reminder_deliveries")
        .update({
          status: "failed",
          error_message: errMessage,
        })
        .eq("id", reservedDelivery.id);
    }
  }

  return result;
}
