import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ActivityFeedList } from "@/components/activity/activity-feed-list";
import { CategoryBreakdown } from "@/components/dashboard/category-breakdown";
import { DashboardKpiCards } from "@/components/dashboard/dashboard-kpi-cards";
import { ImportSampleButton } from "@/components/dashboard/import-sample-button";
import { NewUserGuide } from "@/components/dashboard/new-user-guide";
import { QuickAddDueItem } from "@/components/dashboard/quick-add-due-item";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RenewalMiniList } from "@/components/dashboard/renewal-mini-list";
import { TimelinePreview } from "@/components/dashboard/timeline-preview";
import { WhatsAtRiskSection } from "@/components/dashboard/whats-at-risk-section";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import { listRecentActivity } from "@/server/queries/activity-feed";
import { getDashboardData } from "@/server/queries/dashboard";
import { listOrganizationMembers } from "@/server/queries/org-members";
import { requireSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: `Dashboard · ${APP_NAME}`,
};

function canImportSampleData(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.ENABLE_SAMPLE_DATA_IMPORT === "true"
  );
}

export default async function DashboardPage() {
  const user = await requireSessionUser();
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/onboarding");
  }

  const [data, recentActivity, members] = await Promise.all([
    getDashboardData(org.organization_id, org.name),
    listRecentActivity(org.organization_id, 8),
    listOrganizationMembers(org.organization_id),
  ]);
  const isNewOrg = data.totalRenewalCount === 0;
  const showSampleImport = canImportSampleData() && isNewOrg;
  const attentionThisWeek = data.overdueList.length + data.kpis.dueNext7Days;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description={`${org.name} — prevent revenue, compliance, and vendor surprises before they become incidents.`}
      >
        <div className="flex flex-wrap items-center gap-2">
          {showSampleImport ? <ImportSampleButton /> : null}
          <Link href="/renewals/new" className={cn(buttonVariants())}>
            Add an item
          </Link>
        </div>
      </PageHeader>

      {members.length > 0 ? (
        <QuickAddDueItem members={members} defaultOwnerId={user.id} />
      ) : null}

      <WhatsAtRiskSection riskLens={data.riskLens} />

      {isNewOrg ? (
        <NewUserGuide orgName={org.name} showImportSample={showSampleImport} />
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              What needs attention
            </h2>
            <p className="text-xs text-muted-foreground">
              {attentionThisWeek === 0
                ? "Nothing overdue or due this week."
                : `${attentionThisWeek} item${attentionThisWeek === 1 ? "" : "s"} due this week need attention.`}
            </p>
          </div>
        </div>
        <DashboardKpiCards kpis={data.kpis} />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="space-y-4 rounded-xl border border-border/60 bg-card/60 p-5 shadow-sm">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Action required
              </h2>
              <p className="text-xs text-muted-foreground">
                Overdue and due-soon items, sorted by next deadline.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <RenewalMiniList
                title="Overdue"
                description="Past due date — resolve, update, or complete"
                items={data.overdueList}
                emptyTitle="Nothing overdue"
                emptyDescription="Keep owners and reminder settings current to stay ahead."
              />
              <RenewalMiniList
                title="Due in next 30 days"
                description="Items that should already be in motion"
                items={data.upcoming}
                emptyTitle="Nothing due in the next 30 days"
                emptyDescription="Your short-term window is clear."
              />
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-border/60 bg-card/60 p-5 shadow-sm">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Visibility
              </h2>
              <p className="text-xs text-muted-foreground">
                Recent changes so handoffs stay reliable.
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <RenewalMiniList
                title="Recently updated"
                items={data.recentlyUpdated}
                emptyTitle="No recent updates yet"
                emptyDescription="Updates to owners, dates, and statuses appear here."
                deadlineLabel="Next"
              />
              <RenewalMiniList
                title="Recently added"
                items={data.recentlyAdded}
                emptyTitle="Nothing added recently"
                emptyDescription="Add an item to start building visibility."
                deadlineLabel="Next"
              />
            </div>
            <section className="space-y-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold tracking-tight text-foreground">
                    Activity feed preview
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Who changed what, and when
                  </p>
                </div>
                <Link
                  href="/activity"
                  className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  View all
                </Link>
              </div>
              <ActivityFeedList rows={recentActivity} compact />
            </section>
          </section>

          <section className="space-y-4 rounded-xl border border-border/60 bg-card/60 p-5 shadow-sm">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                High-value insights
              </h2>
              <p className="text-xs text-muted-foreground">
                Reduce risk, strengthen ownership, prevent costly misses.
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <RenewalMiniList
                title="Top upcoming costs"
                description="Highest open amounts on the books"
                items={data.highCost}
                emptyTitle="No tracked costs yet"
                emptyDescription="Add cost fields to unlock spend visibility."
                deadlineLabel="Next"
              />
              <RenewalMiniList
                title="Items with no owner"
                description="Assign ownership to close accountability gaps"
                items={data.withoutOwner}
                emptyTitle="Every open item has an owner"
                emptyDescription="Strong ownership across the workspace."
                deadlineLabel="Next"
              />
              <RenewalMiniList
                title="Items missing attachments"
                description="Keep contracts and documents on-record"
                items={data.missingAttachments}
                emptyTitle="No attachment gaps found"
                emptyDescription="Records look complete for open items."
                deadlineLabel="Next"
              />
            </div>
          </section>

          <TimelinePreview days={data.timeline} />
        </div>

        <div className="space-y-6">
          <QuickActions />
          <CategoryBreakdown slices={data.categorySlices} />
        </div>
      </div>
    </div>
  );
}
