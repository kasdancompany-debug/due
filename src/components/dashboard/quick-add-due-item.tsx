"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { parseQuickAddInput } from "@/lib/renewals/quick-add-parse";
import type { RenewalActionState } from "@/server/actions/renewals";
import { quickAddRenewal } from "@/server/actions/renewals";
import type { OrgMemberOption } from "@/server/queries/org-members";

const selectClass =
  "h-9 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

function memberLabel(m: OrgMemberOption): string {
  return `Member ${m.user_id.slice(0, 8)}…`;
}

type Props = {
  members: OrgMemberOption[];
  defaultOwnerId: string;
};

export function QuickAddDueItem({ members, defaultOwnerId }: Props) {
  const [state, action, pending] = useActionState(
    quickAddRenewal,
    undefined as RenewalActionState | undefined,
  );
  const [naturalLine, setNaturalLine] = useState("");
  const preview = useMemo(() => {
    const raw = naturalLine.trim();
    if (!raw) return null;
    const p = parseQuickAddInput(raw);
    return p.ok ? `${p.title} · ${p.renewal_date}` : null;
  }, [naturalLine]);

  return (
    <div className="rounded-xl border border-border/60 bg-card/80 p-5 shadow-sm ring-1 ring-foreground/[0.02]">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Quick add
          </h2>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Add something quickly so it doesn&apos;t slip—name, date, owner. Attach
            files on the next screen.
          </p>
        </div>
        <Link
          href="/renewals/new"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "shrink-0 text-muted-foreground",
          )}
        >
          Full form
        </Link>
      </div>

      <form action={action} className="mt-4 space-y-4">
        {state?.ok === false ? (
          <p
            className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {state.error}
          </p>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="quick-natural">What&apos;s due</Label>
          <Textarea
            id="quick-natural"
            name="natural_language"
            rows={2}
            placeholder='e.g. Insurance renewal June 12'
            className="min-h-[72px] resize-y text-sm"
            autoComplete="off"
            value={naturalLine}
            onChange={(e) => setNaturalLine(e.target.value)}
          />
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Include a date in the line, or leave the text and set the date below.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="quick-fallback-date">Due date (if needed)</Label>
            <Input
              id="quick-fallback-date"
              name="due_date_fallback"
              type="date"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="quick-owner">Owner</Label>
            <select
              id="quick-owner"
              name="owner_user_id"
              className={selectClass}
              defaultValue={defaultOwnerId}
              required
            >
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {memberLabel(m)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add item"}
          </Button>
          {preview ? (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              → {preview}
            </span>
          ) : null}
        </div>
      </form>
    </div>
  );
}
