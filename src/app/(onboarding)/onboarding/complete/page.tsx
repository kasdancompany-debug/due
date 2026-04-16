import { redirect } from "next/navigation";

/** Legacy URL — onboarding is now portfolio → obligations → starter. */
export default function OnboardingCompletePage() {
  redirect("/onboarding");
}
