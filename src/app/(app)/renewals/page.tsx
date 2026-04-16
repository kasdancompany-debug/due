import Link from "next/link";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/empty-state";
import { RenewalsList } from "@/components/renewals/renewals-list";
import { RenewalsToolbar } from "@/components/renewals/renewals-toolbar";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RenewalLimitCallout } from "@/components/billing/renewal-limit-callout";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import { getOrgBillingSnapshot } from "@/server/queries/billing";
import { requireSessionUser } from "@/server/auth/session";
import {
  listRenewalCategories,
  listRenewalsForOrg,
  type RenewalListSort,
} from "@/server/queries/renewals";
import { FileStack, Search } from "lucide-react";

type PageProps = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    category?: string;
    sort?: string;
    error?: string;
  }>;
};

function parseSort(raw: string | undefined): RenewalListSort {
  if (raw === "next_date_desc" || raw === "created") {
    return raw;
  }
  return "next_date";
}

export default async function RenewalsPage({ searchParams }: PageProps) {
  const user = await requireSessionUser();
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/onboarding");
  }

  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const status = sp.status ?? "all";
  const categoryId = sp.category ?? "all";
  const sort = parseSort(sp.sort);

  const [items, categories, billingSnapshot] = await Promise.all([
    listRenewalsForOrg(org.organization_id, {
      q: q || undefined,
      status,
      categoryId,
      sort,
    }),
    listRenewalCategories(org.organization_id),
    getOrgBillingSnapshot(org.organization_id),
  ]);

  const hasFilters =
    q.length > 0 ||
    (status !== "all" && status !== undefined) ||
    (categoryId !== "all" && categoryId !== undefined) ||
    sort !== "next_date";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Renewals"
        description="Every tracked obligation with an owner and next date."
      >
        <div className="flex flex-wrap gap-2">
          <Link
            href="/renewals/import"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Import CSV
          </Link>
          <Link href="/renewals/new" className={cn(buttonVariants())}>
            Add item
          </Link>
        </div>
      </PageHeader>

      {sp.error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {decodeURIComponent(sp.error)}
        </p>
      ) : null}

      {billingSnapshot ? (
        <RenewalLimitCallout snapshot={billingSnapshot} />
      ) : null}

      <RenewalsToolbar
        q={q}
        status={status}
        categoryId={categoryId}
        sort={sort}
        categories={categories}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={hasFilters ? Search : FileStack}
          title={hasFilters ? "No matches" : "No renewals in this workspace yet"}
          description={
            hasFilters
              ? "Widen the search or clear filters. The item may be under a different status or category."
              : "Add one item you cannot afford to miss, or import a CSV if your list already exists."
          }
          action={
            hasFilters
              ? { label: "Clear filters", href: "/renewals" }
              : { label: "Add your first item", href: "/renewals/new" }
          }
        />
      ) : (
        <RenewalsList items={items} />
      )}
    </div>
  );
}
