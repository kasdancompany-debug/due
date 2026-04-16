import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-10">
      <PageHeader title="Dashboard" description="Loading your workspace…" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-border/40 bg-card/50 p-5 shadow-sm"
          >
            <Skeleton className="mb-3 h-3 w-24" />
            <Skeleton className="mb-4 h-8 w-16" />
            <Skeleton className="h-3 w-full max-w-[180px]" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-border/40 bg-card/50">
            <div className="border-b border-border/40 px-5 py-4">
              <Skeleton className="h-4 w-40" />
            </div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="border-b border-border/30 px-5 py-4 last:border-0">
                <Skeleton className="h-4 w-3/4 max-w-xs" />
                <Skeleton className="mt-2 h-3 w-48" />
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-border/40 bg-card/50 p-5">
            <Skeleton className="mb-4 h-4 w-36" />
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 14 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-12 shrink-0 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-xl border border-border/40 bg-card/50 p-5">
            <Skeleton className="mb-4 h-4 w-28" />
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border/40 bg-card/50 p-5">
            <Skeleton className="mb-3 h-4 w-32" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="mb-3 last:mb-0">
                <Skeleton className="mb-2 h-3 w-full" />
                <Skeleton className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
