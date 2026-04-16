import type { CategorySlice } from "@/server/queries/dashboard";

export function CategoryBreakdown({ slices }: { slices: CategorySlice[] }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 shadow-sm">
      <div className="border-b border-border/50 px-5 py-4">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          By category
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Where your open pipeline sits by category
        </p>
      </div>
      <div className="space-y-4 px-5 py-5">
        {slices.length === 0 ? (
          <p className="text-sm text-muted-foreground leading-relaxed">
            Assign categories when you add renewals—this chart shows how work is spread across
            them.
          </p>
        ) : (
          slices.map((s) => (
            <div key={s.categoryId ?? "uncat"} className="space-y-2">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-foreground">{s.name}</span>
                <span className="tabular-nums text-muted-foreground">
                  {s.count} · {s.pct}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted/80">
                <div
                  className="h-full rounded-full bg-foreground/20 transition-all duration-500"
                  style={{ width: `${Math.min(100, s.pct)}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
