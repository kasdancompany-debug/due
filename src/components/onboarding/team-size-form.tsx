"use client";

import { useActionState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TEAM_SIZES } from "@/lib/onboarding/business-types";
import { cn } from "@/lib/utils";
import {
  saveOnboardingTeamSize,
  type OnboardingActionResult,
} from "@/server/actions/onboarding";

export function TeamSizeForm() {
  const [state, action, pending] = useActionState(
    saveOnboardingTeamSize,
    undefined as OnboardingActionResult | undefined,
  );

  return (
    <form action={action} className="space-y-6">
      {state && !state.ok ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Team size">
        {TEAM_SIZES.map((t, i) => (
          <label
            key={t.id}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-sm font-medium shadow-card transition-colors hover:bg-muted/40",
              "has-[:checked]:border-foreground/40 has-[:checked]:bg-muted/30",
            )}
          >
            <input
              type="radio"
              name="teamSize"
              value={t.id}
              required={i === 0}
              className="size-4 shrink-0 accent-foreground"
            />
            <span>{t.label}</span>
          </label>
        ))}
      </div>
      <Button type="submit" disabled={pending} className="min-w-[140px]">
        {pending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
