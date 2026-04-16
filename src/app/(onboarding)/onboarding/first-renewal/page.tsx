import { redirect } from "next/navigation";

/** Legacy step — replaced by property-manager onboarding. */
export default function OnboardingFirstRenewalPage() {
  redirect("/onboarding");
}
