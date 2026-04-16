import { NextResponse } from "next/server";

import type { PlanKey } from "@/lib/billing/plans";
import { stripePriceIdForPlan, trialDaysForCheckout } from "@/lib/billing/stripe-config";
import { getAppUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { getStripe } from "@/server/billing/stripe-client";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export const runtime = "nodejs";

type Body = { planKey?: PlanKey };

function isPlanKey(v: string | undefined): v is PlanKey {
  return v === "starter" || v === "pro" || v === "scale";
}

export async function POST(request: Request) {
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      { error: "Stripe is not configured (STRIPE_SECRET_KEY)." },
      { status: 503 },
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!isPlanKey(body.planKey)) {
    return NextResponse.json({ error: "Invalid planKey" }, { status: 400 });
  }

  const priceId = stripePriceIdForPlan(body.planKey);
  if (!priceId) {
    return NextResponse.json(
      {
        error:
          "Missing Stripe price id for this plan. Set STRIPE_PRICE_STARTER, STRIPE_PRICE_PRO, or STRIPE_PRICE_SCALE.",
      },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    return NextResponse.json({ error: "No workspace" }, { status: 400 });
  }

  const { data: membership, error: memErr } = await supabase
    .from("organization_members")
    .select("role")
    .eq("organization_id", org.organization_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (memErr || !membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (membership.role !== "owner" && membership.role !== "admin") {
    return NextResponse.json(
      { error: "Only owners and admins can manage billing." },
      { status: 403 },
    );
  }

  const { data: orgRow, error: orgErr } = await supabase
    .from("organizations")
    .select("stripe_customer_id")
    .eq("id", org.organization_id)
    .maybeSingle();

  if (orgErr || !orgRow) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const admin = createServiceRoleClient();
  let customerId = orgRow.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      metadata: { organization_id: org.organization_id },
    });
    customerId = customer.id;
    const { error: upErr } = await admin
      .from("organizations")
      .update({
        stripe_customer_id: customerId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", org.organization_id);
    if (upErr) {
      console.error("[checkout] save customer", upErr.message);
      return NextResponse.json(
        { error: "Could not save Stripe customer." },
        { status: 500 },
      );
    }
  }

  const base = getAppUrl().replace(/\/$/, "");
  const trialDays = trialDaysForCheckout();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${base}/billing?checkout=success`,
    cancel_url: `${base}/billing?checkout=canceled`,
    client_reference_id: org.organization_id,
    metadata: { organization_id: org.organization_id },
    subscription_data: {
      metadata: { organization_id: org.organization_id },
      ...(trialDays ? { trial_period_days: trialDays } : {}),
    },
    allow_promotion_codes: true,
  });

  if (!session.url) {
    return NextResponse.json(
      { error: "Checkout session missing URL" },
      { status: 500 },
    );
  }

  return NextResponse.json({ url: session.url });
}
