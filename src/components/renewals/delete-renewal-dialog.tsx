"use client";

import { useState } from "react";

import { deleteRenewal } from "@/server/actions/renewals";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Props = {
  renewalId: string;
  title: string;
};

export function DeleteRenewalDialog({ renewalId, title }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={() => setOpen(true)}
      >
        Delete
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete this renewal?</DialogTitle>
          <DialogDescription>
            <span className="block text-pretty">
              <span className="font-medium text-foreground">{title}</span> will be
              removed permanently. This cannot be undone.
            </span>
          </DialogDescription>
        </DialogHeader>
        <form action={deleteRenewal}>
          <input type="hidden" name="id" value={renewalId} />
          <DialogFooter className="gap-2 sm:justify-end">
            <button
              type="button"
              className={cn(buttonVariants({ variant: "outline" }))}
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <Button type="submit" variant="destructive">
              Delete renewal
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
}
