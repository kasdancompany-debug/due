import Link from "next/link";
import type { ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { OrgBillingSnapshot } from "@/server/queries/billing";
import { PLANS } from "@/lib/billing/plans";
import { AlertTriangle, CreditCard } from "lucide-react";

type Props = {
  snapshot: OrgBillingSnapshot;
};

export function BillingBanner({ snapshot }: Props) {
  const alerts: ReactNode[] = [];

  if (snapshot.subscriptionStatus === "past_due") {
    alerts.push(
      <Alert key="past-due" variant="destructive">
        <CreditCard aria-hidden />
        <AlertTitle>Payment failed</AlertTitle>
        <AlertDescription>
          Update your payment method in the{" "}
          <Link href="/billing" className="font-medium underline underline-offset-2">
            billing portal
          </Link>{" "}
          to avoid interruption. You can still edit existing renewals; new items are
          paused until payment succeeds.
        </AlertDescription>
      </Alert>,
    );
  }

  if (
    snapshot.writeMode === "read_only" &&
    snapshot.subscriptionStatus &&
    snapshot.subscriptionStatus !== "past_due"
  ) {
    alerts.push(
      <Alert key="read-only" variant="destructive">
        <AlertTriangle aria-hidden />
        <AlertTitle>Subscription inactive</AlertTitle>
        <AlertDescription>
          Editing and new renewals are paused.{" "}
          <Link href="/billing" className="font-medium underline underline-offset-2">
            Open Billing
          </Link>{" "}
          to reactivate or choose a plan.
        </AlertDescription>
      </Alert>,
    );
  }

  if (snapshot.renewalWarning === "at") {
    const max = snapshot.limits.maxRenewals;
    alerts.push(
      <Alert key="limit-at">
        <AlertTriangle aria-hidden />
        <AlertTitle>Renewal limit reached</AlertTitle>
        <AlertDescription>
          {PLANS[snapshot.effectivePlan].name} includes {max ?? "a capped number of"}{" "}
          renewal items.{" "}
          <Link href="/billing" className="font-medium underline underline-offset-2">
            Upgrade your plan
          </Link>{" "}
          to add more.
        </AlertDescription>
      </Alert>,
    );
  } else if (snapshot.renewalWarning === "near") {
    const max = snapshot.limits.maxRenewals;
    alerts.push(
      <Alert key="limit-near">
        <AlertTriangle aria-hidden />
        <AlertTitle>Approaching renewal limit</AlertTitle>
        <AlertDescription>
          You are using most of your {max}-item allowance on{" "}
          {PLANS[snapshot.effectivePlan].name}. Consider{" "}
          <Link href="/billing" className="font-medium underline underline-offset-2">
            upgrading
          </Link>{" "}
          before you hit the cap.
        </AlertDescription>
      </Alert>,
    );
  }

  if (alerts.length === 0) return null;

  return <div className="mb-6 space-y-3">{alerts}</div>;
}
