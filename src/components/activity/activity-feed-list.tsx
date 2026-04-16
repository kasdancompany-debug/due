import Link from "next/link";

import { ENTITY } from "@/lib/activity/entity-types";
import {
  formatActivitySummary,
  formatActorLabel,
  formatActivityTimestamp,
} from "@/lib/activity/format-event";
import type { ActivityLogRow } from "@/types/database";
import { cn } from "@/lib/utils";

type Props = {
  rows: ActivityLogRow[];
  /** When true, omit top border on first row (stack under a section header) */
  className?: string;
  compact?: boolean;
};

function entityLink(row: ActivityLogRow): string | null {
  if (row.entity_type === ENTITY.renewalItem) {
    return `/renewals/${row.entity_id}`;
  }
  return null;
}

export function ActivityFeedList({ rows, className, compact }: Props) {
  if (rows.length === 0) {
    return (
      <p
        className={cn(
          "rounded-lg border border-dashed border-border/80 bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground",
          className,
        )}
      >
        No activity yet. Changes to items, files, and reminders appear here with
        timestamps.
      </p>
    );
  }

  return (
    <ul
      className={cn(
        "divide-y divide-border/60 rounded-lg border border-border/80 bg-card",
        className,
      )}
    >
      {rows.map((row) => {
        const summary = formatActivitySummary(row.action, row.metadata);
        const actor = formatActorLabel(row);
        const when = formatActivityTimestamp(row.created_at);
        const href = entityLink(row);
        const title = (
          <span className="font-medium text-foreground">{summary}</span>
        );

        return (
          <li
            key={row.id}
            className={cn(
              "flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4",
              compact && "py-2.5",
            )}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              {href ? (
                <Link
                  href={href}
                  className="block text-left transition-colors hover:text-primary"
                >
                  {title}
                </Link>
              ) : (
                title
              )}
              <p className="text-xs text-muted-foreground">{actor}</p>
            </div>
            <time
              dateTime={row.created_at}
              className="shrink-0 text-xs tabular-nums text-muted-foreground sm:text-right"
              title={row.created_at}
            >
              {when}
            </time>
          </li>
        );
      })}
    </ul>
  );
}
