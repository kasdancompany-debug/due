"use client";

import { useActionState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { BUSINESS_TYPES } from "@/lib/onboarding/business-types";
import { cn } from "@/lib/utils";
import {
  saveOnboardingBusinessType,
  type OnboardingActionResult,
} from "@/server/actions/onboarding";

export function BusinessTypeForm() {
  const [state, action, pending] = useActionState(
    saveOnboardingBusinessType,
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
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Business type">
        {BUSINESS_TYPES.map((b, i) => (
          <label
            key={b.id}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-sm font-medium shadow-card transition-colors hover:bg-muted/40",
              "has-[:checked]:border-foreground/40 has-[:checked]:bg-muted/30",
            )}
          >
            <input
              type="radio"
              name="businessType"
              value={b.id}
              required={i === 0}
              className="size-4 shrink-0 accent-foreground"
            />
            <span>{b.label}</span>
          </label>
        ))}
      </div>
      <Button type="submit" disabled={pending} className="min-w-[140px]">
        {pending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
