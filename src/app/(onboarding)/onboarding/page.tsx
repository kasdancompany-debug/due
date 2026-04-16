import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OnboardingProgress } from "@/components/onboarding/onboarding-progress";
import { PmPortfolioTypeForm } from "@/components/onboarding/pm-portfolio-type-form";
import { parsePmObligationsJson } from "@/lib/property-manager/parse-obligations";
import { type PmPortfolioType } from "@/lib/property-manager/starter-portfolio";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export const metadata: Metadata = {
  title: "Portfolio type",
};

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function OnboardingPortfolioPage({ searchParams }: Props) {
  const { error } = await searchParams;

  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    redirect("/login");
  }

  const obligations = parsePmObligationsJson(org.pm_obligations);
  if (org.pm_portfolio_type && obligations.length > 0) {
    redirect("/onboarding/starter");
  }
  if (org.pm_portfolio_type) {
    redirect("/onboarding/obligations");
  }

  const defaultType = org.pm_portfolio_type as PmPortfolioType | null;

  return (
    <div className="space-y-6">
      <OnboardingProgress step={1} />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">What do you manage?</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Due is built for property managers who cannot afford surprise lapses—missed lease
          notices, insurance gaps, failed inspections, or silent vendor renewals. Start by
          describing the portfolio shape; we will tailor the first risk picture to match.
        </p>
      </div>

      <PmPortfolioTypeForm defaultType={defaultType} urlError={error} />
    </div>
  );
}
