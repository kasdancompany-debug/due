"use client";

import { useActionState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/renewals/format";
import {
  seedPmStarterPortfolioAndComplete,
  type OnboardingActionResult,
} from "@/server/actions/onboarding";

type PreviewRow = {
  title: string;
  renewal_date: string;
  bucketLabel: string;
};

export function PmStarterConfirmForm({ preview }: { preview: PreviewRow[] }) {
  const [state, action, pending] = useActionState(
    seedPmStarterPortfolioAndComplete,
    undefined as OnboardingActionResult | undefined,
  );

  return (
    <div className="space-y-6">
      {state && !state.ok ? (
        <Alert variant="destructive">
          <AlertTitle>Could not finish setup</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
      <ul className="divide-y divide-border/50 rounded-xl border border-border bg-card text-sm shadow-card">
        {preview.map((row) => (
          <li key={`${row.title}-${row.renewal_date}`} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-foreground">{row.title}</p>
              <p className="text-xs text-muted-foreground">{row.bucketLabel}</p>
            </div>
            <p className="text-xs font-medium tabular-nums text-foreground sm:text-sm">
              First deadline {formatShortDate(row.renewal_date)}
            </p>
          </li>
        ))}
      </ul>
      <form action={action}>
        <Button type="submit" disabled={pending} className="min-w-[220px]">
          {pending ? "Creating…" : "Add starter items & open dashboard"}
        </Button>
      </form>
    </div>
  );
}
