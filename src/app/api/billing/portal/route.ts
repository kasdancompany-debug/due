import { NextResponse } from "next/server";

import { getAppUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/server/billing/stripe-client";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export const runtime = "nodejs";

export async function POST() {
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      { error: "Stripe is not configured." },
      { status: 503 },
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

  if (orgErr || !orgRow?.stripe_customer_id) {
    return NextResponse.json(
      { error: "No billing account yet. Start a subscription from the Billing page." },
      { status: 400 },
    );
  }

  const base = getAppUrl().replace(/\/$/, "");
  const portal = await stripe.billingPortal.sessions.create({
    customer: orgRow.stripe_customer_id,
    return_url: `${base}/billing`,
  });

  return NextResponse.json({ url: portal.url });
}
