import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RenewalCategoryRow } from "@/types/database";
import Link from "next/link";

const selectClass =
  "h-8 min-w-[10rem] rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

type Props = {
  q: string;
  status: string;
  categoryId: string;
  sort: string;
  categories: Pick<RenewalCategoryRow, "id" | "name">[];
};

export function RenewalsToolbar({
  q,
  status,
  categoryId,
  sort,
  categories,
}: Props) {
  return (
    <form
      method="get"
      action="/renewals"
      className="flex flex-col gap-3 rounded-xl border border-border/60 bg-card/50 p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-end"
    >
      <fieldset className="contents">
        <legend className="sr-only">Search and filter renewals</legend>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:max-w-xs">
          <label htmlFor="renewals-q" className="text-xs font-medium text-muted-foreground">
            Search
          </label>
          <input
            id="renewals-q"
            name="q"
            type="search"
            placeholder="Title or vendor"
            defaultValue={q}
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="renewals-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <select
            id="renewals-status"
            name="status"
            className={selectClass}
            defaultValue={status}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="due_soon">Due soon</option>
            <option value="overdue">Overdue</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="renewals-cat" className="text-xs font-medium text-muted-foreground">
            Category
          </label>
          <select
            id="renewals-cat"
            name="category"
            className={selectClass}
            defaultValue={categoryId}
          >
            <option value="all">All categories</option>
            <option value="none">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="renewals-sort" className="text-xs font-medium text-muted-foreground">
            Sort
          </label>
          <select
            id="renewals-sort"
            name="sort"
            className={selectClass}
            defaultValue={sort}
          >
            <option value="next_date">Nearest deadline first</option>
            <option value="next_date_desc">Farthest deadline first</option>
            <option value="created">Recently added</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2 pt-1 sm:pb-0.5">
          <Button type="submit" size="sm">
            Apply
          </Button>
          <Link
            href="/renewals"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Reset
          </Link>
        </div>
      </fieldset>
    </form>
  );
}
