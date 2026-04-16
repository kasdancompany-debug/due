"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { recordRenewalAction } from "@/server/actions/renewals";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { RenewalType } from "@/types/database";

type Props = {
  renewalId: string;
  renewalType: RenewalType;
  defaultRenewalDate: string;
  defaultExpiryDate: string;
};

export function RecordRenewalDialog({
  renewalId,
  renewalType,
  defaultRenewalDate,
  defaultExpiryDate,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(recordRenewalAction, undefined);

  useEffect(() => {
    if (state?.ok === true) {
      setOpen(false);
      router.refresh();
    }
  }, [state, router]);

  const expiryPrimary = renewalType === "expiry_only";
  const fieldErrors = state?.ok === false ? state.fieldErrors : undefined;

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Record renewal
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record a renewal</DialogTitle>
            <DialogDescription>
              {expiryPrimary
                ? "Set the next expiry date. Add a renewal date only if you track one separately."
                : "Set the next renewal date. You can also update the expiry if it changed."}
            </DialogDescription>
          </DialogHeader>
          <form action={formAction} className="space-y-4">
            <input type="hidden" name="id" value={renewalId} />
            {state?.ok === false ? (
              <p className="text-sm text-destructive" role="alert">
                {state.error}
              </p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="record-renewal-date">
                {expiryPrimary ? "Next renewal date (optional)" : "Next renewal date"}
              </Label>
              <Input
                id="record-renewal-date"
                name="renewal_date"
                type="date"
                defaultValue={defaultRenewalDate || ""}
                required={!expiryPrimary}
                aria-invalid={!!fieldErrors?.renewal_date}
              />
              {fieldErrors?.renewal_date ? (
                <p className="text-xs text-destructive">{fieldErrors.renewal_date}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="record-expiry-date">
                {expiryPrimary ? "Next expiry date" : "Next expiry date (optional)"}
              </Label>
              <Input
                id="record-expiry-date"
                name="expiry_date"
                type="date"
                defaultValue={defaultExpiryDate || ""}
                required={expiryPrimary}
                aria-invalid={!!fieldErrors?.expiry_date}
              />
              {fieldErrors?.expiry_date ? (
                <p className="text-xs text-destructive">{fieldErrors.expiry_date}</p>
              ) : null}
            </div>
            <DialogFooter className="gap-2 sm:justify-end">
              <button
                type="button"
                className={cn(buttonVariants({ variant: "outline" }))}
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save dates"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
