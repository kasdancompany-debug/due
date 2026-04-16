import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { CalendarRange } from "lucide-react";

export const metadata: Metadata = {
  title: "Calendar",
};

export default function CalendarPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Calendar"
        description="A calendar view of the same deadlines in your renewals list."
      />

      <EmptyState
        icon={CalendarRange}
        title="No dates on the calendar yet"
        description="Add items with renewal or expiry dates, or import from CSV. Calendar views populate automatically."
        action={{ label: "Add an item", href: "/renewals/new" }}
      />
    </div>
  );
}
