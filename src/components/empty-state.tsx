"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useId } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
  action?: {
    label: string;
    href: string;
  };
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  className,
  action,
}: EmptyStateProps) {
  const titleId = useId();
  const descId = `${titleId}-desc`;

  return (
    <Card
      role="region"
      aria-labelledby={titleId}
      aria-describedby={descId}
      className={cn(
        "border-dashed shadow-card ring-1 ring-foreground/[0.04] bg-card/90",
        className,
      )}
    >
      <CardHeader className="items-center pb-2 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl border border-border/80 bg-muted/40 text-muted-foreground shadow-sm">
          <Icon className="size-6" aria-hidden />
        </div>
        <CardTitle
          id={titleId}
          className="text-lg font-semibold tracking-tight"
        >
          {title}
        </CardTitle>
        <CardDescription id={descId} className="max-w-sm text-pretty">
          {description}
        </CardDescription>
      </CardHeader>
      {action ? (
        <CardContent className="flex justify-center pb-8 pt-0">
          <Link href={action.href} className={cn(buttonVariants({ size: "default" }))}>
            {action.label}
          </Link>
        </CardContent>
      ) : null}
    </Card>
  );
}
