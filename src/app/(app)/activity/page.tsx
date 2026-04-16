import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ActivityFeedFilters } from "@/components/activity/activity-feed-filters";
import { ActivityFeedList } from "@/components/activity/activity-feed-list";
import { ActivityPagination } from "@/components/activity/activity-pagination";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { APP_NAME } from "@/lib/constants";
import { requireSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import { listActivityFeed } from "@/server/queries/activity-feed";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: `Activity · ${APP_NAME}`,
};

type PageProps = {
  searchParams: Promise<{ page?: string; action?: string }>;
};

export default async function ActivityPage({ searchParams }: PageProps) {
  const user = await requireSessionUser();
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/onboarding");
  }

  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const action = sp.action?.trim() || "all";

  const feed = await listActivityFeed({
    organizationId: org.organization_id,
    page,
    action: action === "all" ? null : action,
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Activity"
        description="Renewal edits, reminders sent, and file changes in one timeline—so audits and handoffs do not depend on memory."
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {feed.total === 0
            ? "No events yet—add or edit renewals and this log fills in automatically."
            : `${feed.total} event${feed.total === 1 ? "" : "s"} recorded`}
        </p>
        <ActivityFeedFilters currentAction={action} />
      </div>

      <ActivityFeedList rows={feed.rows} />

      <ActivityPagination
        page={feed.page}
        pageCount={feed.pageCount}
        action={action}
      />

      <p className="text-center text-xs text-muted-foreground">
        <Link href="/dashboard" className={cn(buttonVariants({ variant: "link" }), "h-auto p-0")}>
          Back to dashboard
        </Link>
      </p>
    </div>
  );
}
