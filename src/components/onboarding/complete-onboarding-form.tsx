"use client";

import { Button } from "@/components/ui/button";
import { completeOnboarding } from "@/server/actions/onboarding";

export function CompleteOnboardingForm() {
  return (
    <form action={completeOnboarding}>
      <Button type="submit" size="lg" className="min-w-[200px]">
        Open dashboard
      </Button>
    </form>
  );
}
