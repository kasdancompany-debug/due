import Link from "next/link";

import type { TimelineDay } from "@/server/queries/dashboard";
import { cn } from "@/lib/utils";

export function TimelinePreview({ days }: { days: TimelineDay[] }) {
  const hasAny = days.some((d) => d.items.length > 0);

  return (
    <div className="rounded-xl border border-border/60 bg-card/60 shadow-sm">
      <div className="flex flex-col gap-1 border-b border-border/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Next two weeks
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            What lands on your calendar in the next fourteen days
          </p>
        </div>
        <Link
          href="/calendar"
          className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Open calendar
        </Link>
      </div>
      <div className="overflow-x-auto px-2 py-4">
        <div className="flex min-w-min gap-2 px-2 pb-1">
          {days.map((d) => {
            const busy = d.items.length > 0;
            return (
              <div
                key={d.date}
                className={cn(
                  "flex w-[4.5rem] shrink-0 flex-col rounded-lg border px-2 py-2.5 text-center transition-colors",
                  busy
                    ? "border-foreground/15 bg-muted/50"
                    : "border-transparent bg-muted/20 opacity-70",
                )}
              >
                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {d.weekday}
                </span>
                <span className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                  {d.date.slice(8, 10)}
                </span>
                <span
                  className={cn(
                    "mt-1 mx-auto size-1.5 rounded-full",
                    busy ? "bg-foreground/50" : "bg-muted-foreground/25",
                  )}
                  title={busy ? `${d.items.length} renewal(s)` : "No deadlines"}
                />
              </div>
            );
          })}
        </div>
      </div>
      {hasAny ? (
        <div className="border-t border-border/40 px-5 py-4">
          <ul className="space-y-2.5 text-sm">
            {days
              .filter((d) => d.items.length > 0)
              .slice(0, 5)
              .map((d) => (
                <li key={d.date}>
                  <p className="text-xs font-medium text-muted-foreground">
                    {new Date(`${d.date}T12:00:00.000Z`).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <ul className="mt-1 space-y-1">
                    {d.items.map((it) => (
                      <li key={it.id}>
                        <Link
                          href={`/renewals/${it.id}`}
                          className="font-medium text-foreground underline-offset-4 hover:underline"
                        >
                          {it.title}
                        </Link>
                        {it.vendor ? (
                          <span className="text-muted-foreground"> · {it.vendor}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
          </ul>
        </div>
      ) : (
        <div className="border-t border-border/40 px-5 py-6 text-center">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Nothing due in the next two weeks. You’re clear—or add deadlines to your renewals to
            see them here.
          </p>
        </div>
      )}
    </div>
  );
}
