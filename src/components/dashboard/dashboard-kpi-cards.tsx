import type { ComponentType } from "react";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatMoney } from "@/lib/renewals/format";
import type { TrackedSpendSlice } from "@/server/queries/dashboard";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CalendarRange,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

type Kpi = {
  dueNext30Days: number;
  dueIn30To90Days: number;
  overdue: number;
  trackedSpend: TrackedSpendSlice[];
};

function SpendPrimary({ slices }: { slices: TrackedSpendSlice[] }) {
  if (slices.length === 0) {
    return (
      <span className="text-2xl font-semibold tabular-nums tracking-tight text-muted-foreground">
        —
      </span>
    );
  }
  const primary = slices[0]!;
  const rest = slices.length - 1;
  return (
    <div className="space-y-1">
      <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
        {formatMoney(String(primary.total), primary.currency)}
      </p>
      {rest > 0 ? (
        <p className="text-xs text-muted-foreground">
          +{rest} other currenc{rest === 1 ? "y" : "ies"}
        </p>
      ) : null}
    </div>
  );
}

function KpiLinkCard({
  href,
  label,
  hint,
  icon: Icon,
  emphasize,
  children,
}: {
  href: string;
  label: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  emphasize?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Card
        className={`h-full border-border/60 bg-card/80 shadow-sm transition-all duration-200 hover:border-border hover:shadow-md ${
          emphasize ? "border-amber-500/25 bg-amber-500/[0.03]" : ""
        }`}
      >
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-2">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            {children}
          </div>
          <div
            className={`flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground transition-colors group-hover:bg-muted/60 group-hover:text-foreground ${
              emphasize ? "border-amber-500/30 text-amber-700 dark:text-amber-400" : ""
            }`}
          >
            <Icon className="size-4" aria-hidden />
          </div>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-2 pt-0">
          <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
          <ArrowRight
            className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden
          />
        </CardContent>
      </Card>
    </Link>
  );
}

export function DashboardKpiCards({ kpis }: { kpis: Kpi }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiLinkCard
        href="/renewals?status=overdue"
        label="Overdue"
        hint={
          kpis.overdue === 0
            ? "Nothing overdue"
            : "Past deadline—review or update now"
        }
        icon={AlertTriangle}
        emphasize={kpis.overdue > 0}
      >
        <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
          {kpis.overdue}
        </p>
      </KpiLinkCard>
      <KpiLinkCard
        href="/renewals?sort=next_date"
        label="Due in next 30 days"
        hint="Due this month"
        icon={CalendarClock}
      >
        <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
          {kpis.dueNext30Days}
        </p>
      </KpiLinkCard>
      <KpiLinkCard
        href="/renewals?sort=next_date"
        label="Due in 30-90 days"
        hint="Forward visibility beyond immediate deadlines"
        icon={CalendarRange}
      >
        <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">
          {kpis.dueIn30To90Days}
        </p>
      </KpiLinkCard>
      <KpiLinkCard
        href="/renewals"
        label="Annual tracked spend"
        hint="Open items with recorded annual cost"
        icon={TrendingUp}
      >
        <SpendPrimary slices={kpis.trackedSpend} />
      </KpiLinkCard>
    </div>
  );
}
