import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CalendarDays,
  FileStack,
  ListPlus,
  Settings,
  Sparkles,
  Upload,
} from "lucide-react";

const actions = [
  {
    href: "/renewals/new",
    label: "Add item",
    description: "Capture owner, due date, and key details",
    icon: ListPlus,
    variant: "default" as const,
  },
  {
    href: "/renewals",
    label: "View all items",
    description: "Search, filter, and update records",
    icon: FileStack,
    variant: "outline" as const,
  },
  {
    href: "/renewals/import",
    label: "Import CSV",
    description: "Load spreadsheet rows into Due",
    icon: Upload,
    variant: "outline" as const,
  },
  {
    href: "/calendar",
    label: "Calendar",
    description: "Review what is due over time",
    icon: CalendarDays,
    variant: "outline" as const,
  },
  {
    href: "/settings",
    label: "Workspace settings",
    description: "Reminder rules and workspace defaults",
    icon: Settings,
    variant: "outline" as const,
  },
];

export function QuickActions() {
  return (
    <div className="rounded-xl border border-border/60 bg-gradient-to-br from-card/90 to-muted/30 p-5 shadow-sm ring-1 ring-foreground/[0.02]">
      <div className="mb-4 flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-muted-foreground" aria-hidden />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">Quick actions</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          High-frequency actions for daily operations
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {actions.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className={cn(
              buttonVariants({
                variant: a.variant,
                size: "default",
              }),
              "h-auto min-h-14 flex-col items-start gap-1 whitespace-normal px-4 py-3 text-left shadow-none transition-transform active:scale-[0.99]",
              a.variant === "outline" &&
                "border-border/60 bg-background/60 hover:bg-background",
            )}
          >
            <span className="flex w-full items-center gap-2">
              <a.icon className="size-4 shrink-0 opacity-70" aria-hidden />
              <span className="font-medium">{a.label}</span>
            </span>
            <span className="w-full pl-6 text-xs font-normal text-muted-foreground">
              {a.description}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
