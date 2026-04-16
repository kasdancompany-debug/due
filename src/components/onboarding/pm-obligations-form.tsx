"use client";

import { useActionState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PM_OBLIGATION_OPTIONS } from "@/lib/property-manager/starter-portfolio";
import { cn } from "@/lib/utils";
import {
  savePmObligations,
  type OnboardingActionResult,
} from "@/server/actions/onboarding";

export function PmObligationsForm({ defaultSelected }: { defaultSelected: string[] }) {
  const selected = new Set(defaultSelected);
  const [state, action, pending] = useActionState(
    savePmObligations,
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
      <div className="space-y-3" role="group" aria-label="Obligations you track">
        {PM_OBLIGATION_OPTIONS.map((opt) => (
          <label
            key={opt.id}
            className={cn(
              "flex cursor-pointer gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-sm shadow-card transition-colors hover:bg-muted/40",
              "has-[:checked]:border-foreground/40 has-[:checked]:bg-muted/30",
            )}
          >
            <input
              type="checkbox"
              name="obligation"
              value={opt.id}
              defaultChecked={selected.has(opt.id)}
              className="mt-0.5 size-4 shrink-0 accent-foreground"
            />
            <span>
              <span className="font-medium text-foreground">{opt.label}</span>
              <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                {opt.hint}
              </span>
            </span>
          </label>
        ))}
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Pick what actually keeps you up at night—Due will draft realistic deadlines and reminders
        you can refine in one click from the dashboard.
      </p>
      <Button type="submit" disabled={pending} className="min-w-[160px]">
        {pending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
