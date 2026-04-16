import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OnboardingProgress } from "@/components/onboarding/onboarding-progress";
import { PmObligationsForm } from "@/components/onboarding/pm-obligations-form";
import { parsePmObligationsJson } from "@/lib/property-manager/parse-obligations";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export const metadata: Metadata = {
  title: "Obligations",
};

export default async function OnboardingObligationsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/onboarding/obligations");
  }

  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/login");
  }

  if (!org.pm_portfolio_type) {
    redirect("/onboarding");
  }

  const obligations = parsePmObligationsJson(org.pm_obligations);
  if (obligations.length > 0) {
    redirect("/onboarding/starter");
  }

  return (
    <div className="space-y-2">
      <OnboardingProgress step={2} />
      <h1 className="text-2xl font-semibold tracking-tight">What usually carries the risk?</h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Select the obligations you need visibility on. We will generate a focused starter
        set with realistic due dates and reminders—revenue exposure, compliance deadlines,
        and operational handoffs your team can own immediately.
      </p>
      <div className="pt-6">
        <PmObligationsForm defaultSelected={obligations} />
      </div>
    </div>
  );
}
