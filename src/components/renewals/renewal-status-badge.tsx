import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RenewalStatus } from "@/types/database";

const LABELS: Record<RenewalStatus, string> = {
  active: "Active",
  due_soon: "Due soon",
  overdue: "Overdue",
  completed: "Completed",
  archived: "Archived",
};

export function renewalStatusBadgeVariant(
  status: RenewalStatus,
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "overdue":
      return "destructive";
    case "due_soon":
      return "outline";
    case "completed":
    case "archived":
      return "secondary";
    default:
      return "default";
  }
}

export function RenewalStatusBadge({ status }: { status: RenewalStatus }) {
  const isUrgent = status === "overdue" || status === "due_soon";
  return (
    <Badge
      variant={renewalStatusBadgeVariant(status)}
      className={cn(
        "capitalize",
        status === "overdue" &&
          "border-red-600/30 bg-red-600 text-white shadow-sm dark:bg-red-700",
        status === "due_soon" &&
          "border-amber-500/40 bg-amber-500/15 text-amber-900 dark:text-amber-200",
        isUrgent && "font-semibold",
      )}
    >
      {LABELS[status]}
    </Badge>
  );
}
