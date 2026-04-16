import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  page: number;
  pageCount: number;
  action: string;
};

function hrefFor(page: number, action: string) {
  const params = new URLSearchParams();
  if (action && action !== "all") params.set("action", action);
  if (page > 1) params.set("page", String(page));
  const q = params.toString();
  return q ? `/activity?${q}` : "/activity";
}

export function ActivityPagination({ page, pageCount, action }: Props) {
  if (pageCount <= 1) {
    return null;
  }

  return (
    <nav
      className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between"
      aria-label="Activity pagination"
    >
      <p className="text-xs text-muted-foreground">
        Page {page} of {pageCount}
      </p>
      <div className="flex flex-wrap gap-2">
        {page > 1 ? (
          <Link
            href={hrefFor(page - 1, action)}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Previous
          </Link>
        ) : (
          <span
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "pointer-events-none opacity-40",
            )}
          >
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link
            href={hrefFor(page + 1, action)}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Next
          </Link>
        ) : (
          <span
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "pointer-events-none opacity-40",
            )}
          >
            Next
          </span>
        )}
      </div>
    </nav>
  );
}
