import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function RenewalsLoading() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Renewals"
        description="Loading contracts and subscriptions…"
      >
        <Skeleton className="h-9 w-32 rounded-lg" />
      </PageHeader>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-10 w-full max-w-md rounded-lg" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
      </div>
      <div className="rounded-xl border border-border/40 bg-card/50">
        <div className="border-b border-border/40 px-4 py-3 sm:px-5">
          <Skeleton className="h-4 w-48" />
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col gap-2 border-b border-border/30 px-4 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-full max-w-xs" />
              <Skeleton className="h-3 w-40" />
            </div>
            <Skeleton className="h-8 w-24 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
