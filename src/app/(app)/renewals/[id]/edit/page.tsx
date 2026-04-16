import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { RenewalForm } from "@/components/renewals/renewal-form";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { updateRenewal } from "@/server/actions/renewals";
import { getSessionUser, requireSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import {
  getRenewalById,
  listRenewalCategories,
} from "@/server/queries/renewals";
import { listOrganizationMembers } from "@/server/queries/org-members";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const user = await getSessionUser();
  const org = user ? await getPrimaryOrganizationForUser(user.id) : null;
  if (!user || !org) {
    return { title: "Edit renewal" };
  }
  const detail = await getRenewalById(org.organization_id, id);
  return {
    title: detail ? `Edit · ${detail.renewal.title}` : "Edit renewal",
  };
}

export default async function EditRenewalPage({ params }: Props) {
  const { id } = await params;
  const user = await requireSessionUser();
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/onboarding");
  }

  const [detail, categories, members] = await Promise.all([
    getRenewalById(org.organization_id, id),
    listRenewalCategories(org.organization_id),
    listOrganizationMembers(org.organization_id),
  ]);

  if (!detail) {
    notFound();
  }

  const { renewal } = detail;
  const blocked =
    renewal.status === "completed" || renewal.status === "archived";

  if (blocked) {
    const archived = renewal.status === "archived";
    return (
      <div className="space-y-8">
        <PageHeader title="Edit renewal" description="This renewal cannot be edited.">
          <Link
            href={`/renewals/${id}`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            View renewal
          </Link>
        </PageHeader>
        <Card className="max-w-xl border-border/60 shadow-card">
          <CardHeader>
            <CardTitle className="text-base">
              {archived ? "Archived" : "Completed"}
            </CardTitle>
            <CardDescription>
              {archived
                ? "Unarchive this renewal from the detail page, then you can edit fields again."
                : "Completed renewals stay read-only. Add a new renewal if terms changed."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href={`/renewals/${id}`} className={cn(buttonVariants())}>
              Go to detail
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const r = renewal;
  return (
    <div className="space-y-8">
      <PageHeader
        title="Edit renewal"
        description="Changes apply immediately after you save."
      >
        <Link
          href={`/renewals/${id}`}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Cancel
        </Link>
      </PageHeader>

      <RenewalForm
        mode="edit"
        renewalId={id}
        action={updateRenewal}
        categories={categories}
        members={members}
        cancelHref={`/renewals/${id}`}
        initialValues={{
          title: r.title,
          vendor_or_provider: r.vendor_or_provider ?? "",
          category_id: r.category_id ?? "",
          renewal_type: r.renewal_type,
          start_date: r.start_date ?? "",
          renewal_date: r.renewal_date ?? "",
          expiry_date: r.expiry_date ?? "",
          cost: r.cost ?? "",
          currency: r.currency,
          owner_user_id: r.owner_user_id ?? "",
          notes: r.notes ?? "",
        }}
      />
    </div>
  );
}
