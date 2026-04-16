"use client";

import { useActionState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  saveOnboardingWorkspaceName,
  type OnboardingActionResult,
} from "@/server/actions/onboarding";

export function WorkspaceNameForm({ defaultName }: { defaultName: string }) {
  const [state, action, pending] = useActionState(
    saveOnboardingWorkspaceName,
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
      <div className="space-y-2">
        <Label htmlFor="name">Organization name</Label>
        <Input
          id="name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={120}
          defaultValue={defaultName}
          autoComplete="organization"
          placeholder="Acme Properties"
          className="max-w-md"
        />
      </div>
      <Button type="submit" disabled={pending} className="min-w-[140px]">
        {pending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
