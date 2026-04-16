import type { AriaAttributes, ReactElement, ReactNode } from "react";
import * as React from "react";

type ControlProps = Pick<
  AriaAttributes,
  "aria-describedby" | "aria-invalid" | "aria-errormessage"
> & { id?: string };

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FormFieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

export function FormField({
  id,
  label,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const child = React.isValidElement(children)
    ? React.cloneElement(children as ReactElement<ControlProps>, {
        id,
        "aria-describedby": mergeDescribedBy(
          (children as ReactElement<ControlProps>).props?.["aria-describedby"],
          describedBy,
        ),
        "aria-invalid": error ? true : undefined,
        "aria-errormessage": errorId,
      })
    : children;

  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id} className="text-muted-foreground">
        {label}
      </Label>
      {child}
      {hint ? (
        <p
          id={hintId}
          className="text-xs text-muted-foreground leading-relaxed"
        >
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function mergeDescribedBy(
  existing: string | undefined,
  ours: string | undefined,
): string | undefined {
  if (!existing && !ours) return undefined;
  if (!existing) return ours;
  if (!ours) return existing;
  return `${existing} ${ours}`;
}
