import Link from "next/link";

import { formatDeliveryLine } from "@/lib/renewals/reminder-delivery-format";
import type { ReminderDeliveryRow, RenewalReminderRow } from "@/types/database";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Bell } from "lucide-react";

type PreviewRow = {
  reminder: RenewalReminderRow;
  sendOnLabel: string;
  offsetLabel: string;
};

type Props = {
  timeZone: string;
  preview: PreviewRow[];
  deliveries: ReminderDeliveryRow[];
  canManageSettings: boolean;
};

export function RenewalReminderPanel({
  timeZone,
  preview,
  deliveries,
  canManageSettings,
}: Props) {
  return (
    <Card className="border-border/60 shadow-card">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="size-4 text-muted-foreground" aria-hidden />
            <div>
              <CardTitle className="text-base">Email reminders</CardTitle>
              <CardDescription>
                Scheduled sends relative to your next deadline (
                <span className="font-mono text-xs">{timeZone}</span> calendar days). Keep
                owners ahead of what&apos;s due without manual follow-up.
              </CardDescription>
            </div>
          </div>
          {canManageSettings ? (
            <Link
              href="/settings#reminders"
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Settings
            </Link>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Upcoming sends (preview)
          </h3>
          {preview.length === 0 ? (
            <p className="text-sm text-muted-foreground leading-relaxed">
              No reminder schedule for this item yet.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {preview.map((row) => (
                <li
                  key={row.reminder.id}
                  className="flex flex-col gap-0.5 border-b border-border/30 pb-2 last:border-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-muted-foreground">{row.offsetLabel}</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {row.sendOnLabel}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Recent deliveries
          </h3>
          {deliveries.length === 0 ? (
            <p className="text-sm text-muted-foreground leading-relaxed">
              No reminder emails sent yet for this item.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              {deliveries.map((d) => (
                <li key={d.id}>{formatDeliveryLine(d)}</li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
