"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ACTIVITY_FILTER_OPTIONS } from "@/lib/activity/actions";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Props = {
  currentAction: string;
};

export function ActivityFeedFilters({ currentAction }: Props) {
  const router = useRouter();

  function applyAction(action: string) {
    const p = new URLSearchParams();
    if (action && action !== "all") p.set("action", action);
    const q = p.toString();
    router.push(q ? `/activity?${q}` : "/activity");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={currentAction || "all"}
        onValueChange={(value) => {
          applyAction(value ?? "all");
        }}
      >
        <SelectTrigger className="h-9 w-[200px] text-left text-sm">
          <SelectValue placeholder="Event type" />
        </SelectTrigger>
        <SelectContent>
          {ACTIVITY_FILTER_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {currentAction !== "all" && currentAction ? (
        <Link
          href="/activity"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-9")}
        >
          Clear filter
        </Link>
      ) : null}
    </div>
  );
}
