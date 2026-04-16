import type { Metadata } from "next";
import Link from "next/link";

import { BillingCheckoutButton, BillingPortalButton } from "@/components/billing/billing-actions";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PLANS, type PlanKey } from "@/lib/billing/plans";
import { serverEnv } from "@/lib/env";
import { getStripe } from "@/server/billing/stripe-client";
import { createClient } from "@/lib/supabase/server";
import { requireSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";
import {
  formatPlanSummary,
  getOrgBillingSnapshot,
} from "@/server/queries/billing";

export const metadata: Metadata = {
  title: "Billing",
};

function isPlanKey(v: string | null | undefined): v is PlanKey {
  return v === "starter" || v === "pro" || v === "scale";
}

type PageProps = {
  searchParams: Promise<{ checkout?: string; plan?: string }>;
};

export default async function BillingPage({ searchParams }: PageProps) {
  const user = await requireSessionUser();
  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    return (
      <div className="space-y-8">
        <PageHeader title="Billing" description="Due workspace subscription and payment method." />
        <p className="text-sm text-muted-foreground">Complete onboarding first.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("organization_members")
    .select("role")
    .eq("organization_id", org.organization_id)
    .eq("user_id", user.id)
    .maybeSingle();

  const canManageBilling =
    membership?.role === "owner" || membership?.role === "admin";

  const snapshot = await getOrgBillingSnapshot(org.organization_id);
  const sp = await searchParams;
  const highlightPlan = isPlanKey(sp.plan) ? sp.plan : null;

  const stripeReady = Boolean(getStripe());
  const showDevHint = !serverEnv.STRIPE_SECRET_KEY?.trim();

  return (
    <div className="space-y-10">
      <PageHeader
        title="Billing"
        description="Plan, limits, invoices, and payment method for your Due workspace."
      />

      {sp.checkout === "success" ? (
        <p className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-foreground">
          Subscription update received. Changes may take a few seconds to sync
          from Stripe.
        </p>
      ) : null}
      {sp.checkout === "canceled" ? (
        <p className="rounded-lg border border-border/80 bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
          Checkout canceled. No charges were made.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60 shadow-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Current subscription</CardTitle>
            <CardDescription>
              Status syncs from Stripe webhooks.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {snapshot ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-semibold">
                    {formatPlanSummary(snapshot)}
                  </span>
                  {snapshot.subscriptionStatus ? (
                    <Badge variant="secondary" className="font-normal capitalize">
                      {snapshot.subscriptionStatus.replace(/_/g, " ")}
                    </Badge>
                  ) : null}
                </div>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Tracked items</dt>
                    <dd className="font-medium tabular-nums">
                      {snapshot.renewalCount}
                      {snapshot.limits.maxRenewals !== null
                        ? ` / ${snapshot.limits.maxRenewals}`
                        : " (unlimited)"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Members</dt>
                    <dd className="font-medium tabular-nums">
                      {snapshot.memberCount}
                      {snapshot.limits.maxMembers !== null
                        ? ` / ${snapshot.limits.maxMembers}`
                        : " (unlimited)"}
                    </dd>
                  </div>
                  {snapshot.trialEndsAt ? (
                    <div>
                      <dt className="text-muted-foreground">Trial ends</dt>
                      <dd className="font-medium">
                        {new Date(snapshot.trialEndsAt).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </dd>
                    </div>
                  ) : null}
                  {snapshot.subscriptionCurrentPeriodEnd ? (
                    <div>
                      <dt className="text-muted-foreground">Current period ends</dt>
                      <dd className="font-medium">
                        {new Date(
                          snapshot.subscriptionCurrentPeriodEnd,
                        ).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <div className="flex flex-wrap gap-3 pt-2">
                  {stripeReady && snapshot.stripeCustomerId ? (
                    <BillingPortalButton
                      disabled={!canManageBilling}
                      label="Manage payment & invoices"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Subscribe to enable the customer portal.
                    </p>
                  )}
                </div>
                {!canManageBilling ? (
                  <p className="text-xs text-muted-foreground">
                    Only workspace owners and admins can change plans or open
                    the billing portal.
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Could not load billing data.</p>
            )}
            {showDevHint ? (
              <p className="rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                Set <code className="rounded bg-muted px-1">STRIPE_SECRET_KEY</code> and
                price env vars to enable Checkout in this environment.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Need help?</CardTitle>
            <CardDescription>
              For contract billing, contact your account lead.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <Link href="/pricing" className="font-medium text-foreground underline-offset-4 hover:underline">
              Compare plans
            </Link>{" "}
            on the marketing site.
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">Plans</h2>
          <p className="text-xs text-muted-foreground">
            Billed monthly through Stripe. Limits apply per workspace.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {(Object.keys(PLANS) as PlanKey[]).map((key) => {
            const p = PLANS[key];
            const isCurrent =
              snapshot?.planKey === key &&
              (snapshot.subscriptionStatus === "active" ||
                snapshot.subscriptionStatus === "trialing");
            const highlight = highlightPlan === key || p.highlight;
            return (
              <Card
                key={key}
                className={
                  highlight
                    ? "border-border shadow-card ring-1 ring-foreground/10"
                    : "border-border/60 shadow-card"
                }
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg">{p.name}</CardTitle>
                    {isCurrent ? (
                      <Badge variant="outline" className="text-[10px] uppercase">
                        Current
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-2xl font-semibold tracking-tight">
                    {p.priceLabel}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      / month
                    </span>
                  </p>
                  <CardDescription>{p.tagline}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {p.features.map((f) => (
                      <li key={f} className="leading-snug">
                        {f}
                      </li>
                    ))}
                  </ul>
                  {stripeReady ? (
                    <BillingCheckoutButton
                      planKey={key}
                      disabled={!canManageBilling || isCurrent}
                      label={isCurrent ? "Current plan" : `Subscribe — ${p.name}`}
                      variant={p.highlight ? "default" : "outline"}
                    />
                  ) : (
                    <Button type="button" variant="outline" disabled>
                      Configure Stripe to subscribe
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
