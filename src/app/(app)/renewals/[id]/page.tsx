import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { RenewalStatusBadge } from "@/components/renewals/renewal-status-badge";
import { RenewalDetailActions } from "@/components/renewals/renewal-detail-actions";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { describeActivity } from "@/lib/renewals/activity-labels";
import { getRenewalDisplayStatus } from "@/lib/renewals/display-status";
import {
  dueSoonLabel,
  formatMoney,
  formatShortDate,
  RENEWAL_TYPE_LABELS,
} from "@/lib/renewals/format";
import { cn } from "@/lib/utils";
import { RenewalReminderPanel } from "@/components/reminders/renewal-reminder-panel";
import {
  getOrgReminderSettingsForUser,
  getPrimaryOrganizationForUser,
} from "@/server/organization/queries";
import {
  getReminderSchedulePreview,
  listRecentReminderDeliveries,
} from "@/server/queries/reminder-ui";
import { getSessionUser, requireSessionUser } from "@/server/auth/session";
import { listRenewalAttachments } from "@/server/queries/renewal-attachments";
import {
  getRenewalById,
  listRenewalActivity,
} from "@/server/queries/renewals";
import { RenewalAttachmentsPanel } from "@/components/renewals/renewal-attachments-panel";
import { CalendarClock, CircleDollarSign, FileText, UserRound } from "lucide-react";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const user = await getSessionUser();
  const org = user ? await getPrimaryOrganizationForUser(user.id) : null;
  if (!user || !org) {
    return { title: "Renewal" };
  }
  const detail = await getRenewalById(org.organization_id, id);
  return {
    title: detail ? `${detail.renewal.title} · Renewals` : "Renewal",
  };
}

function ownerLabel(ownerUserId: string | null): string {
  if (!ownerUserId) return "Unassigned";
  return `Member ${ownerUserId.slice(0, 8)}…`;
}

export default async function RenewalDetailPage({ params }: Props) {
  const { id } = await params;
  const user = await requireSessionUser();
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/onboarding");
  }

  const [detail, activity, attachments, orgRem] = await Promise.all([
    getRenewalById(org.organization_id, id),
    listRenewalActivity(org.organization_id, id),
    listRenewalAttachments(org.organization_id, id),
    getOrgReminderSettingsForUser(user.id),
  ]);

  if (!detail) {
    notFound();
  }

  const tz = orgRem?.reminder_timezone ?? "UTC";
  const [schedulePreview, reminderDeliveries] = await Promise.all([
    getReminderSchedulePreview(
      org.organization_id,
      id,
      detail.renewal.next_deadline,
      tz,
    ),
    listRecentReminderDeliveries(org.organization_id, id),
  ]);

  const { renewal, category } = detail;
  const displayStatus = getRenewalDisplayStatus(renewal);
  const dueHint = dueSoonLabel(renewal.next_deadline);
  const canManageAttachments =
    renewal.status !== "archived" && renewal.status !== "completed";

  return (
    <div className="space-y-8">
      <PageHeader
        title={renewal.title}
        description={
          renewal.vendor_or_provider
            ? renewal.vendor_or_provider
            : "Due"
        }
      >
        <Link
          href="/renewals"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Back to list
        </Link>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base">Operational record</CardTitle>
                <RenewalStatusBadge status={displayStatus} />
                {dueHint ? (
                  <span className="text-sm text-muted-foreground">{dueHint}</span>
                ) : null}
              </div>
              <CardDescription>
                Source of truth for ownership, deadlines, and documents.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Title</dt>
                  <dd className="font-medium">{renewal.title}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Vendor / provider</dt>
                  <dd className="font-medium">
                    {renewal.vendor_or_provider ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Category</dt>
                  <dd className="font-medium">{category?.name ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Renewal type</dt>
                  <dd className="font-medium">
                    {RENEWAL_TYPE_LABELS[renewal.renewal_type]}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Owner</dt>
                  <dd className="font-medium">{ownerLabel(renewal.owner_user_id)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Cost</dt>
                  <dd className="font-medium tabular-nums">
                    {formatMoney(renewal.cost, renewal.currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Renewal date</dt>
                  <dd className="font-medium">{formatShortDate(renewal.renewal_date)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Expiry date</dt>
                  <dd className="font-medium">{formatShortDate(renewal.expiry_date)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Next deadline</dt>
                  <dd className="font-medium">{formatShortDate(renewal.next_deadline)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="font-medium capitalize">
                    {displayStatus.replace(/_/g, " ")}
                  </dd>
                </div>
              </dl>
              <Separator />
              <div>
                <h3 className="mb-2 text-sm font-medium text-muted-foreground">Notes</h3>
                {renewal.notes ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {renewal.notes}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">No notes added.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <RenewalAttachmentsPanel
            renewalId={renewal.id}
            attachments={attachments}
            canManage={canManageAttachments}
          />

          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="text-base">Activity log</CardTitle>
              <CardDescription>
                All changes are tracked for audit and handoffs.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activity.length === 0 ? (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  No activity yet. Status changes, reminders, edits, and ownership
                  updates appear here chronologically.
                </p>
              ) : (
                <ul className="space-y-4">
                  {activity.map((log) => (
                    <li
                      key={log.id}
                      className="rounded-lg border border-border/60 bg-muted/10 px-4 py-3"
                    >
                      <p className="text-sm font-medium leading-snug">
                        {describeActivity(log.action, log.metadata)}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {log.actor_user_id
                          ? `By member ${log.actor_user_id.slice(0, 8)}… · `
                          : ""}
                        {new Date(log.created_at).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-border/60 shadow-card">
            <CardHeader>
              <CardTitle className="text-base">Actions</CardTitle>
              <CardDescription>
                Mark as renewed, edit details, archive, or delete with confirmation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <RenewalDetailActions
                renewalId={renewal.id}
                title={renewal.title}
                status={renewal.status}
                renewalType={renewal.renewal_type}
                renewalDate={renewal.renewal_date}
                expiryDate={renewal.expiry_date}
              />
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick facts</CardTitle>
              <CardDescription>
                Snapshot for operations and finance handoffs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <CalendarClock className="size-4" aria-hidden />
                  Next deadline
                </span>
                <span className="font-medium">{formatShortDate(renewal.next_deadline)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <CircleDollarSign className="size-4" aria-hidden />
                  Cost
                </span>
                <span className="font-medium tabular-nums">
                  {formatMoney(renewal.cost, renewal.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <UserRound className="size-4" aria-hidden />
                  Owner
                </span>
                <span className="font-medium">{ownerLabel(renewal.owner_user_id)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <FileText className="size-4" aria-hidden />
                  Attachments
                </span>
                <span className="font-medium">{attachments.length}</span>
              </div>
            </CardContent>
          </Card>

          <RenewalReminderPanel
            timeZone={tz}
            preview={schedulePreview}
            deliveries={reminderDeliveries}
            canManageSettings={
              orgRem?.role === "owner" || orgRem?.role === "admin"
            }
          />

        </div>
      </div>
    </div>
  );
}
