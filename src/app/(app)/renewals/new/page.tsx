import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { RenewalForm } from "@/components/renewals/renewal-form";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createRenewal } from "@/server/actions/renewals";
import { requireSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import { listRenewalCategories } from "@/server/queries/renewals";
import { listOrganizationMembers } from "@/server/queries/org-members";

export const metadata: Metadata = {
  title: "Add item",
};

export default async function NewRenewalPage() {
  const user = await requireSessionUser();
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/onboarding");
  }

  const [categories, members] = await Promise.all([
    listRenewalCategories(org.organization_id),
    listOrganizationMembers(org.organization_id),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Add item"
        description="Only name, due date, and owner are required. Add the rest when you have time."
      >
        <Link
          href="/renewals"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Back to list
        </Link>
      </PageHeader>

      <RenewalForm
        mode="create"
        action={createRenewal}
        categories={categories}
        members={members}
        cancelHref="/renewals"
        initialValues={{
          owner_user_id: user.id,
          currency: "USD",
        }}
      />
    </div>
  );
}
