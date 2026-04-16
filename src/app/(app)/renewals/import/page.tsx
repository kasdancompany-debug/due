import { redirect } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { RenewalsCsvImportWizard } from "@/components/renewals/renewals-csv-import-wizard";
import { APP_NAME } from "@/lib/constants";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import { requireSessionUser } from "@/server/auth/session";

export default async function RenewalsImportPage() {
  const user = await requireSessionUser();
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/onboarding");
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Import from CSV"
        description={`Map columns, preview rows, then load obligations into ${APP_NAME}—no retyping.`}
      />
      <RenewalsCsvImportWizard />
    </div>
  );
}
