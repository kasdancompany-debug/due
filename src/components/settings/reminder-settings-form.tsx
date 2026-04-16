"use client";

import { useActionState } from "react";

import {
  updateOrgReminderSettings,
  type OrgReminderActionState,
} from "@/server/actions/org-reminders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REMINDER_TIMEZONE_OPTIONS } from "@/lib/constants/timezones";
import type { OrgReminderSettingsRow } from "@/server/organization/queries";

type Props = {
  settings: OrgReminderSettingsRow;
  canEdit: boolean;
};

function timezoneOptions(current: string): { value: string; label: string }[] {
  const base: { value: string; label: string }[] = [...REMINDER_TIMEZONE_OPTIONS];
  if (!base.some((o) => o.value === current)) {
    base.unshift({ value: current, label: current });
  }
  return base;
}

export function ReminderSettingsForm({ settings, canEdit }: Props) {
  const tzOpts = timezoneOptions(settings.reminder_timezone);
  const [state, action, pending] = useActionState(
    updateOrgReminderSettings,
    undefined as OrgReminderActionState | undefined,
  );

  return (
    <form action={action} className="space-y-6">
      {state?.ok === false ? (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      ) : null}
      {state?.ok === true ? (
        <p className="text-sm text-muted-foreground" role="status">
          Reminder settings updated.
        </p>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="reminder_timezone">Reminder calendar zone</Label>
        <select
          id="reminder_timezone"
          name="reminder_timezone"
          className="h-8 w-full max-w-md rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          defaultValue={settings.reminder_timezone}
          disabled={!canEdit}
        >
          {tzOpts.map((z) => (
            <option key={z.value} value={z.value}>
              {z.label} ({z.value})
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground leading-relaxed">
          &quot;Today&quot; uses this time zone&apos;s calendar date (not UTC midnight) so
          reminders align with how your team manages deadlines.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="reminder_include_same_day"
            defaultChecked={settings.reminder_include_same_day}
            disabled={!canEdit}
            className="size-4 rounded border-input"
          />
          Send on the due date
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="reminder_include_overdue"
            defaultChecked={settings.reminder_include_overdue}
            disabled={!canEdit}
            className="size-4 rounded border-input"
          />
          Send one day overdue
        </label>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Default offsets <strong className="font-medium text-foreground">30, 14, 7, and 1</strong>{" "}
        days before apply to new items. Optional flags add reminder rows for{" "}
        <strong className="font-medium text-foreground">same day</strong> and{" "}
        <strong className="font-medium text-foreground">one day overdue</strong>. Existing items
        keep their reminder rows until dates change.
      </p>

      <div className="space-y-2">
        <Label htmlFor="notification_email">Fallback notification email</Label>
        <Input
          id="notification_email"
          name="notification_email"
          type="email"
          placeholder="ops@company.com"
          defaultValue={settings.notification_email ?? ""}
          disabled={!canEdit}
          autoComplete="email"
        />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Used when an item owner email cannot be resolved. Leave blank to only
          notify owners.
        </p>
      </div>

      {canEdit ? (
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          Only workspace owners and admins can change reminder settings.
        </p>
      )}
    </form>
  );
}
