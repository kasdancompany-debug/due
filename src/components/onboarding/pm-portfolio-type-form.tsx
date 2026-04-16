"use client";

import { useActionState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  PM_PORTFOLIO_TYPES,
  type PmPortfolioType,
} from "@/lib/property-manager/starter-portfolio";
import { cn } from "@/lib/utils";
import {
  savePmPortfolioType,
  type OnboardingActionResult,
} from "@/server/actions/onboarding";

const LABELS: Record<
  PmPortfolioType,
  { title: string; body: string }
> = {
  residential: {
    title: "Residential",
    body: "Multifamily, single-family rentals, and build-to-rent where lease timing drives revenue.",
  },
  commercial: {
    title: "Commercial",
    body: "Office, retail, and industrial where tenant notices and expense true-ups carry real exposure.",
  },
  mixed: {
    title: "Mixed portfolio",
    body: "Both residential and commercial assets under one operating model.",
  },
};

type Props = {
  defaultType: PmPortfolioType | null;
  /** From `?error=` after a failed progressive submit (kept for deep links). */
  urlError?: string;
};

export function PmPortfolioTypeForm({ defaultType, urlError }: Props) {
  const [state, action, pending] = useActionState(
    savePmPortfolioType,
    undefined as OnboardingActionResult | undefined,
  );

  const formError = state && !state.ok ? state.error : null;
  const showAlert = Boolean(formError || urlError);

  return (
    <form action={action} className="space-y-6">
      {showAlert ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>{formError ?? urlError}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-1" role="radiogroup" aria-label="Portfolio type">
        {PM_PORTFOLIO_TYPES.map((id) => (
          <label
            key={id}
            className={cn(
              "flex cursor-pointer flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3.5 text-left text-sm shadow-card transition-colors hover:bg-muted/40",
              "has-[:checked]:border-foreground/40 has-[:checked]:bg-muted/30",
            )}
          >
            <div className="flex items-center gap-3">
              <input
                type="radio"
                name="portfolioType"
                value={id}
                defaultChecked={defaultType ? defaultType === id : id === "residential"}
                required
                className="size-4 shrink-0 accent-foreground"
              />
              <span className="font-medium text-foreground">{LABELS[id].title}</span>
            </div>
            <p className="pl-7 text-xs leading-relaxed text-muted-foreground">
              {LABELS[id].body}
            </p>
          </label>
        ))}
      </div>
      <Button type="submit" disabled={pending} className="min-w-[160px]">
        {pending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
