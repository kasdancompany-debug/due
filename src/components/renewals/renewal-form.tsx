"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FormField } from "@/components/forms/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CURRENCIES } from "@/lib/constants/currencies";
import { cn } from "@/lib/utils";
import type { RenewalActionState } from "@/server/actions/renewals";
import type { RenewalType } from "@/types/database";

import type { OrgMemberOption } from "@/server/queries/org-members";
import type { RenewalCategoryRow } from "@/types/database";

const selectClass =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30";

type Category = Pick<RenewalCategoryRow, "id" | "name">;

export type RenewalFormValues = {
  title: string;
  vendor_or_provider: string;
  category_id: string;
  renewal_type: RenewalType;
  start_date: string;
  renewal_date: string;
  expiry_date: string;
  cost: string;
  currency: string;
  owner_user_id: string;
  notes: string;
};

const defaultValues: RenewalFormValues = {
  title: "",
  vendor_or_provider: "",
  category_id: "",
  renewal_type: "manual_renew",
  start_date: "",
  renewal_date: "",
  expiry_date: "",
  cost: "",
  currency: "USD",
  owner_user_id: "",
  notes: "",
};

function memberLabel(m: OrgMemberOption): string {
  return `Member ${m.user_id.slice(0, 8)}…`;
}

type Props = {
  mode: "create" | "edit";
  renewalId?: string;
  action: (
    prev: RenewalActionState | undefined,
    formData: FormData,
  ) => Promise<RenewalActionState>;
  categories: Category[];
  members: OrgMemberOption[];
  initialValues?: Partial<RenewalFormValues>;
  cancelHref: string;
};

export function RenewalForm({
  mode,
  renewalId,
  action,
  categories,
  members,
  initialValues,
  cancelHref,
}: Props) {
  const merged: RenewalFormValues = { ...defaultValues, ...initialValues };
  const [state, formAction, pending] = useActionState(action, undefined);
  const fieldErrors = state?.ok === false ? state.fieldErrors : undefined;

  return (
    <Card className="max-w-3xl shadow-card border-border/60">
      <CardHeader className="space-y-1 border-b border-border/40 pb-6">
        <CardTitle className="text-lg font-semibold tracking-tight">
          {mode === "create" ? "Add item" : "Edit item"}
        </CardTitle>
        <CardDescription className="text-pretty leading-relaxed">
          Name, due date, and owner are enough to track it. Add category, cost,
          notes, or attachments anytime—nothing else is required up front.
        </CardDescription>
      </CardHeader>
      <form action={formAction} className="space-y-0">
        {mode === "edit" && renewalId ? (
          <input type="hidden" name="id" value={renewalId} />
        ) : null}
        <CardContent className="space-y-8 pt-6">
          {state?.ok === false ? (
            <div
              className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {state.error}
            </div>
          ) : null}
          {state?.ok === true ? (
            <p className="text-sm text-muted-foreground" role="status">
              Changes saved.
            </p>
          ) : null}

          <section className="space-y-4">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Essentials
            </h3>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                id="title"
                label="Name"
                hint="What you will recognize in lists and reminders."
                error={fieldErrors?.title}
                className="sm:col-span-2"
              >
                <Input
                  id="title"
                  name="title"
                  required
                  autoComplete="off"
                  defaultValue={merged.title}
                  placeholder="General liability insurance"
                  aria-invalid={!!fieldErrors?.title}
                  aria-describedby={
                    fieldErrors?.title ? "title-error" : undefined
                  }
                />
              </FormField>
              <FormField
                id="renewal_date"
                label="Due date"
                hint="Next action date for manual or auto renew. Expiry-only: leave blank and set type + expiry under More details."
                error={fieldErrors?.renewal_date}
              >
                <Input
                  id="renewal_date"
                  name="renewal_date"
                  type="date"
                  defaultValue={merged.renewal_date}
                  aria-invalid={!!fieldErrors?.renewal_date}
                />
              </FormField>
              <FormField
                id="owner_user_id"
                label="Owner"
                hint="Who is accountable before this date."
                error={fieldErrors?.owner_user_id}
              >
                <select
                  id="owner_user_id"
                  name="owner_user_id"
                  className={selectClass}
                  defaultValue={merged.owner_user_id}
                  required={mode === "create"}
                >
                  {mode === "edit" ? (
                    <option value="">Unassigned</option>
                  ) : null}
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {memberLabel(m)}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </section>

          <details className="group rounded-xl border border-border/60 bg-muted/10 px-4 py-3 sm:px-5 sm:py-4">
            <summary className="cursor-pointer text-sm font-medium text-foreground outline-none marker:text-muted-foreground">
              More details{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </summary>
            <div className="mt-5 space-y-6 border-t border-border/50 pt-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  id="vendor_or_provider"
                  label="Vendor / provider"
                  error={fieldErrors?.vendor_or_provider}
                >
                  <Input
                    id="vendor_or_provider"
                    name="vendor_or_provider"
                    autoComplete="organization"
                    defaultValue={merged.vendor_or_provider}
                    placeholder="Acme Insurance"
                    aria-invalid={!!fieldErrors?.vendor_or_provider}
                  />
                </FormField>
                <FormField id="category_id" label="Category" error={fieldErrors?.category_id}>
                  <select
                    id="category_id"
                    name="category_id"
                    className={selectClass}
                    defaultValue={merged.category_id}
                  >
                    <option value="">No category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
              <FormField
                id="renewal_type"
                label="Renewal type"
                hint="Change only if this item is auto-renew or expiry-only."
                error={fieldErrors?.renewal_type}
                className="max-w-md"
              >
                <select
                  id="renewal_type"
                  name="renewal_type"
                  className={selectClass}
                  defaultValue={merged.renewal_type}
                  required
                >
                  <option value="manual_renew">Manual renew</option>
                  <option value="auto_renew">Auto-renew</option>
                  <option value="expiry_only">Expiry only</option>
                </select>
              </FormField>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  id="start_date"
                  label="Start date"
                  error={fieldErrors?.start_date}
                >
                  <Input
                    id="start_date"
                    name="start_date"
                    type="date"
                    defaultValue={merged.start_date}
                    aria-invalid={!!fieldErrors?.start_date}
                  />
                </FormField>
                <FormField
                  id="expiry_date"
                  label="Expiry date"
                  hint="Required for expiry-only items; optional otherwise."
                  error={fieldErrors?.expiry_date}
                >
                  <Input
                    id="expiry_date"
                    name="expiry_date"
                    type="date"
                    defaultValue={merged.expiry_date}
                    aria-invalid={!!fieldErrors?.expiry_date}
                  />
                </FormField>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField id="cost" label="Cost" error={fieldErrors?.cost}>
                  <Input
                    id="cost"
                    name="cost"
                    inputMode="decimal"
                    autoComplete="off"
                    defaultValue={merged.cost}
                    placeholder="1200.00"
                    aria-invalid={!!fieldErrors?.cost}
                  />
                </FormField>
                <FormField id="currency" label="Currency" error={fieldErrors?.currency}>
                  <select
                    id="currency"
                    name="currency"
                    className={selectClass}
                    defaultValue={merged.currency}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
              <FormField id="notes" label="Notes" error={fieldErrors?.notes}>
                <Textarea
                  id="notes"
                  name="notes"
                  rows={4}
                  defaultValue={merged.notes}
                  placeholder="Optional…"
                  className="min-h-[100px] resize-y"
                  aria-invalid={!!fieldErrors?.notes}
                />
              </FormField>
            </div>
          </details>
        </CardContent>
        <CardFooter className="flex flex-col-reverse gap-2 border-t border-border/40 pt-6 sm:flex-row sm:justify-end">
          <Link
            href={cancelHref}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "inline-flex h-8 items-center justify-center px-2.5 text-center",
            )}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={pending}>
            {pending
              ? "Saving…"
              : mode === "create"
                ? "Create item"
                : "Save changes"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
