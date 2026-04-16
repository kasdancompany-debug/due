"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition, useState } from "react";

import { DeleteRenewalDialog } from "@/components/renewals/delete-renewal-dialog";
import { RecordRenewalDialog } from "@/components/renewals/record-renewal-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  archiveRenewal,
  completeRenewal,
  unarchiveRenewal,
} from "@/server/actions/renewals";
import type { RenewalStatus, RenewalType } from "@/types/database";
import { cn } from "@/lib/utils";

type Props = {
  renewalId: string;
  title: string;
  status: RenewalStatus;
  renewalType: RenewalType;
  renewalDate: string | null;
  expiryDate: string | null;
};

export function RenewalDetailActions({
  renewalId,
  title,
  status,
  renewalType,
  renewalDate,
  expiryDate,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isArchived = status === "archived";
  const isCompleted = status === "completed";
  const canEditFlow =
    !isArchived && !isCompleted;

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(() => {
      void (async () => {
        const r = await action();
        if (r.ok) {
          router.refresh();
        } else {
          setError(r.error ?? "Something went wrong.");
        }
      })();
    });
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Destructive actions require confirmation. Archived items remain in history.
      </p>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {canEditFlow ? (
          <>
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => run(() => completeRenewal(renewalId))}
            >
              Mark as renewed
            </Button>
            <RecordRenewalDialog
              renewalId={renewalId}
              renewalType={renewalType}
              defaultRenewalDate={renewalDate ?? ""}
              defaultExpiryDate={expiryDate ?? ""}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => run(() => archiveRenewal(renewalId))}
            >
              Archive
            </Button>
          </>
        ) : null}
        {isCompleted && !isArchived ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => run(() => archiveRenewal(renewalId))}
          >
            Archive
          </Button>
        ) : null}
        {isArchived ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => run(() => unarchiveRenewal(renewalId))}
          >
            Unarchive
          </Button>
        ) : null}
        {canEditFlow ? (
          <Link
            href={`/renewals/${renewalId}/edit`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Edit
          </Link>
        ) : null}
        <DeleteRenewalDialog renewalId={renewalId} title={title} />
      </div>
    </div>
  );
}
