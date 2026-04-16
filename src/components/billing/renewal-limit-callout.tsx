import Link from "next/link";

import { PLANS } from "@/lib/billing/plans";
import type { OrgBillingSnapshot } from "@/server/queries/billing";

type Props = {
  snapshot: OrgBillingSnapshot;
};

export function RenewalLimitCallout({ snapshot }: Props) {
  if (snapshot.renewalWarning !== "near" && snapshot.renewalWarning !== "at") {
    return null;
  }
  const max = snapshot.limits.maxRenewals;
  if (max === null) return null;

  return (
    <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-sm">
      <p className="font-medium text-foreground">
        {snapshot.renewalWarning === "at"
          ? "You’ve reached your plan’s renewal limit."
          : "You’re close to your plan’s renewal limit."}
      </p>
      <p className="mt-1 text-muted-foreground">
        {PLANS[snapshot.effectivePlan].name} includes up to {max} items.{" "}
        <Link
          href="/billing"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Upgrade in Billing
        </Link>{" "}
        for more capacity.
      </p>
    </div>
  );
}
