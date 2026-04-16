import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OnboardingProgress } from "@/components/onboarding/onboarding-progress";
import { PmStarterConfirmForm } from "@/components/onboarding/pm-starter-confirm-form";
import { parsePmObligationsJson } from "@/lib/property-manager/parse-obligations";
import {
  buildStarterRenewalRows,
  isPmPortfolioType,
  utcTodayIso,
} from "@/lib/property-manager/starter-portfolio";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

const BUCKET_COPY: Record<string, string> = {
  revenue: "Revenue risk — leases, rent, and recoveries",
  compliance: "Compliance risk — permits, inspections, and coverage",
  operational: "Operational risk — vendors and critical services",
};

export const metadata: Metadata = {
  title: "Starter portfolio",
};

export default async function OnboardingStarterPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/onboarding/starter");
  }

  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/login");
  }

  const portfolio = org.pm_portfolio_type;
  if (!portfolio || !isPmPortfolioType(portfolio)) {
    redirect("/onboarding");
  }

  const obligations = parsePmObligationsJson(org.pm_obligations);
  if (obligations.length === 0) {
    redirect("/onboarding/obligations");
  }

  const rows = buildStarterRenewalRows(obligations, portfolio, utcTodayIso());
  const preview = rows.map((r) => ({
    title: r.title,
    renewal_date: r.renewal_date,
    bucketLabel: BUCKET_COPY[r.pm_risk_bucket] ?? r.pm_risk_bucket,
  }));

  return (
    <div className="space-y-2">
      <OnboardingProgress step={3} />
      <h1 className="text-2xl font-semibold tracking-tight">Your starter risk calendar</h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        These items are drafts with suggested first deadlines and reminder schedules. Edit
        titles, owners, or dates anytime—nothing is locked in, but you leave onboarding with
        a concrete accountability map instead of an empty tracker.
      </p>
      <div className="pt-6">
        <PmStarterConfirmForm preview={preview} />
      </div>
    </div>
  );
}
