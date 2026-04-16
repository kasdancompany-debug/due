import { APP_NAME } from "@/lib/constants";
import { getAppUrl } from "@/lib/env";

export type ReminderEmailKind = "before" | "same_day" | "overdue";

export function buildReminderSubject(input: {
  kind: ReminderEmailKind;
  title: string;
  offsetDays: number;
}): string {
  const t = input.title.trim() || "Item";
  switch (input.kind) {
    case "overdue":
      return `Overdue: ${t}`;
    case "same_day":
      return `Due today: ${t}`;
    default: {
      const n = input.offsetDays;
      const block = n === 1 ? "1 day" : `${n} days`;
      return `Due in ${block}: ${t}`;
    }
  }
}

export function buildReminderHtml(input: {
  orgName: string;
  title: string;
  vendor: string | null;
  deadlineFormatted: string;
  urgencyTitle: string;
  bodyLine: string;
  daysRemainingLabel: string;
  renewalUrl: string;
}): string {
  const vendor = input.vendor
    ? `<p style="margin:10px 0 0;color:#525252;font-size:14px;">Provider: ${escapeHtml(input.vendor)}</p>`
    : "";

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#fafafa;font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fafafa;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border:1px solid #e5e5e5;border-radius:12px;padding:26px 26px 22px;">
          <tr>
            <td>
              <p style="margin:0 0 10px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#737373;">${escapeHtml(APP_NAME)} · ${escapeHtml(input.orgName)}</p>
              <h1 style="margin:0;font-size:20px;font-weight:600;color:#171717;line-height:1.35;">${escapeHtml(input.urgencyTitle)}</h1>
              <p style="margin:14px 0 0;font-size:16px;font-weight:600;color:#171717;line-height:1.4;">${escapeHtml(input.title)}</p>
              ${vendor}
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0 0;border:1px solid #e5e5e5;border-radius:10px;background:#fafafa;">
                <tr>
                  <td style="padding:12px 14px;">
                    <p style="margin:0;font-size:13px;color:#525252;">Due date</p>
                    <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#171717;">${escapeHtml(input.deadlineFormatted)}</p>
                  </td>
                  <td style="padding:12px 14px;border-left:1px solid #e5e5e5;">
                    <p style="margin:0;font-size:13px;color:#525252;">Timing</p>
                    <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#171717;">${escapeHtml(input.daysRemainingLabel)}</p>
                  </td>
                </tr>
              </table>
              <p style="margin:18px 0 0;font-size:15px;color:#262626;line-height:1.5;">${escapeHtml(input.bodyLine)}</p>
              <p style="margin:24px 0 0;">
                <a href="${input.renewalUrl}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;padding:11px 18px;border-radius:8px;">Open in ${escapeHtml(APP_NAME)}</a>
              </p>
              <p style="margin:22px 0 0;font-size:12px;color:#737373;line-height:1.55;">You are receiving this because you are the assigned owner or notification contact for this item. Reminder timing is managed in your ${escapeHtml(APP_NAME)} workspace.</p>
              <p style="margin:8px 0 0;font-size:12px;color:#a3a3a3;line-height:1.5;">${escapeHtml(APP_NAME)} helps teams stay ahead of operational deadlines.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildReminderText(input: {
  urgencyTitle: string;
  title: string;
  vendor: string | null;
  deadlineFormatted: string;
  daysRemainingLabel: string;
  bodyLine: string;
  renewalUrl: string;
}): string {
  return [
    input.urgencyTitle,
    "",
    `Item: ${input.title}`,
    input.vendor ? `Provider: ${input.vendor}` : null,
    `Due date: ${input.deadlineFormatted}`,
    `Timing: ${input.daysRemainingLabel}`,
    "",
    input.bodyLine,
    "",
    `Open in ${APP_NAME}: ${input.renewalUrl}`,
    "",
    `Reminder from ${APP_NAME}. You are listed as the owner or notification contact for this item.`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildReminderBodyLine(input: {
  kind: ReminderEmailKind;
  offsetDays: number;
}): string {
  if (input.kind === "overdue") {
    const n = Math.abs(input.offsetDays);
    return n === 1
      ? "This item is one calendar day past its deadline."
      : `This item is ${n} calendar days past its deadline.`;
  }
  if (input.kind === "same_day") {
    return "This item is due today.";
  }
  const d = input.offsetDays;
  return d === 1
    ? "This item is due tomorrow."
    : `This item is due in ${d} days.`;
}

export function buildReminderUrgencyTitle(input: {
  kind: ReminderEmailKind;
  offsetDays: number;
}): string {
  if (input.kind === "overdue") {
    const n = Math.abs(input.offsetDays);
    return n === 1 ? "Overdue by 1 day" : `Overdue by ${n} days`;
  }
  if (input.kind === "same_day") {
    return "Due today";
  }
  const n = input.offsetDays;
  return n === 1 ? "Due in 1 day" : `Due in ${n} days`;
}

export function buildDaysRemainingLabel(input: {
  kind: ReminderEmailKind;
  offsetDays: number;
}): string {
  if (input.kind === "overdue") {
    const n = Math.abs(input.offsetDays);
    return n === 1 ? "1 day overdue" : `${n} days overdue`;
  }
  if (input.kind === "same_day") {
    return "Due today";
  }
  const n = input.offsetDays;
  return n === 1 ? "1 day remaining" : `${n} days remaining`;
}

export function renewalDetailUrl(renewalId: string): string {
  const base = getAppUrl().replace(/\/$/, "");
  return `${base}/renewals/${renewalId}`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
