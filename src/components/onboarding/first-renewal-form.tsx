"use client";

import { useActionState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  saveOnboardingFirstRenewal,
  type OnboardingActionResult,
} from "@/server/actions/onboarding";

export function FirstRenewalForm() {
  const [state, action, pending] = useActionState(
    saveOnboardingFirstRenewal,
    undefined as OnboardingActionResult | undefined,
  );

  return (
    <div className="space-y-8">
      {state && !state.ok ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      <form action={action} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="title">What needs a due date?</Label>
            <Input
              id="title"
              name="title"
              placeholder="e.g. General liability insurance policy"
              maxLength={200}
              className="max-w-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vendorOrProvider">Vendor / provider (optional)</Label>
            <Input
              id="vendorOrProvider"
              name="vendorOrProvider"
              placeholder="Carrier or vendor name"
              maxLength={200}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="renewalDate">Next due date (optional)</Label>
            <Input id="renewalDate" name="renewalDate" type="date" />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save and continue"}
          </Button>
        </div>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden>
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase tracking-wide">
          <span className="bg-background px-2 text-muted-foreground">or</span>
        </div>
      </div>

      <form action={action}>
        <input type="hidden" name="skip" value="1" />
        <Button type="submit" variant="outline" disabled={pending}>
          Skip this step
        </Button>
      </form>
    </div>
  );
}
