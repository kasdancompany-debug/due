import Link from "next/link";

import { RenewalStatusBadge } from "@/components/renewals/renewal-status-badge";
import { formatMoney, formatShortDate } from "@/lib/renewals/format";
import { getRenewalDisplayStatus } from "@/lib/renewals/display-status";
import { cn } from "@/lib/utils";
import type { RenewalListItem } from "@/server/queries/renewals";
import { ChevronRight } from "lucide-react";

type Props = {
  title: string;
  description?: string;
  items: RenewalListItem[];
  emptyTitle: string;
  emptyDescription: string;
  deadlineLabel?: string;
};

export function RenewalMiniList({
  title,
  description,
  items,
  emptyTitle,
  emptyDescription,
  deadlineLabel = "Next",
}: Props) {
  const ownerLabel = (ownerUserId: string | null): string =>
    ownerUserId ? "Owner assigned" : "No owner";

  return (
    <div className="flex flex-col rounded-xl border border-border/60 bg-card/60 shadow-sm">
      <div className="border-b border-border/50 px-5 py-4">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="divide-y divide-border/40">
        {items.length === 0 ? (
          <div className="mx-4 mb-4 mt-2 rounded-lg border border-dashed border-border/60 bg-muted/20 px-5 py-10 text-center">
            <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {emptyDescription}
            </p>
          </div>
        ) : (
          items.map((item) => {
            const display = getRenewalDisplayStatus(item);
            const isOverdue = display === "overdue";
            const isDueSoon = display === "due_soon";
            return (
              <Link
                key={item.id}
                href={`/renewals/${item.id}`}
                className={cn(
                  "group flex items-start gap-3 border-l-2 px-5 py-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                  isOverdue &&
                    "border-l-red-600 bg-red-600/[0.04] hover:bg-red-600/[0.08]",
                  isDueSoon &&
                    "border-l-amber-500 bg-amber-500/[0.05] hover:bg-amber-500/[0.09]",
                  !isOverdue &&
                    !isDueSoon &&
                    "border-l-transparent hover:bg-muted/40",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium leading-snug text-foreground group-hover:underline">
                      {item.title}
                    </span>
                    <RenewalStatusBadge status={display} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {item.vendor_or_provider ?? "No vendor"}
                    {item.category?.name ? ` · ${item.category.name}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ownerLabel(item.owner_user_id)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className={cn(
                      "text-xs font-medium tabular-nums",
                      isOverdue
                        ? "text-red-700 dark:text-red-300"
                        : isDueSoon
                          ? "text-amber-700 dark:text-amber-300"
                          : "text-foreground",
                    )}
                  >
                    {deadlineLabel}: {formatShortDate(item.next_deadline)}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatMoney(item.cost, item.currency)}
                  </p>
                </div>
                <ChevronRight
                  className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-70"
                  aria-hidden
                />
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
