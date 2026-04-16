import { RenewalMiniList } from "@/components/dashboard/renewal-mini-list";
import type { RiskLensBuckets } from "@/server/queries/dashboard";

type Props = {
  riskLens: RiskLensBuckets;
};

export function WhatsAtRiskSection({ riskLens }: Props) {
  const hasAny =
    riskLens.revenue.length > 0 ||
    riskLens.compliance.length > 0 ||
    riskLens.operational.length > 0;

  return (
    <section className="space-y-4 rounded-xl border border-border/60 bg-card/60 p-5 shadow-sm">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          What&apos;s at risk
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Open items grouped by how they hurt if they slip: rent and renewals, regulatory
          and coverage deadlines, and vendors that keep the asset running. Deadlines are
          overdue or within the next 60 days.
        </p>
      </div>
      {!hasAny ? (
        <p className="rounded-lg border border-dashed border-border/70 bg-muted/15 px-4 py-8 text-center text-sm text-muted-foreground leading-relaxed">
          Nothing in the near window yet. Add leases, inspections, insurance, or vendor
          contracts—or finish onboarding—to populate this view.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <RenewalMiniList
            title="Revenue risk"
            description="Leases, renewals, rent actions, and recoveries"
            items={riskLens.revenue}
            emptyTitle="No revenue deadlines in window"
            emptyDescription="Lease-driven dates you add will land here automatically."
            deadlineLabel="Next"
          />
          <RenewalMiniList
            title="Compliance risk"
            description="Permits, inspections, certificates, and coverage"
            items={riskLens.compliance}
            emptyTitle="No compliance deadlines in window"
            emptyDescription="Fire, life-safety, and insurance dates surface here."
            deadlineLabel="Next"
          />
          <RenewalMiniList
            title="Operational risk"
            description="Contracts, vendors, and services that keep buildings online"
            items={riskLens.operational}
            emptyTitle="No operational deadlines in window"
            emptyDescription="Critical vendor and service renewals show up here."
            deadlineLabel="Next"
          />
        </div>
      )}
    </section>
  );
}
