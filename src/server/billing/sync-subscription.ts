import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";

import { planKeyFromStripePriceId } from "@/lib/billing/stripe-config";
import type { Database } from "@/types/database";

function customerId(sub: Stripe.Subscription): string | null {
  const c = sub.customer;
  if (typeof c === "string") return c;
  return c?.id ?? null;
}

/**
 * Persist Stripe subscription fields to `organizations` (service-role client).
 */
export async function upsertSubscriptionState(
  admin: SupabaseClient<Database>,
  subscription: Stripe.Subscription,
): Promise<{ organizationId: string } | null> {
  const orgIdMeta = subscription.metadata?.organization_id?.trim();
  const priceId = subscription.items.data[0]?.price?.id ?? null;
  const planKey = planKeyFromStripePriceId(priceId);
  const periodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000).toISOString()
    : null;
  const trialEnd = subscription.trial_end
    ? new Date(subscription.trial_end * 1000).toISOString()
    : null;
  const cust = customerId(subscription);

  const patch = {
    stripe_subscription_id: subscription.id,
    stripe_price_id: priceId,
    plan_key: planKey,
    subscription_status: subscription.status,
    subscription_current_period_end: periodEnd,
    trial_ends_at: trialEnd,
    updated_at: new Date().toISOString(),
    ...(cust ? { stripe_customer_id: cust } : {}),
  };

  if (orgIdMeta) {
    const { error } = await admin
      .from("organizations")
      .update(patch)
      .eq("id", orgIdMeta);
    if (error) {
      console.error("[billing] upsert by org id", error.message);
      return null;
    }
    return { organizationId: orgIdMeta };
  }

  if (cust) {
    const { data, error } = await admin
      .from("organizations")
      .update(patch)
      .eq("stripe_customer_id", cust)
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("[billing] upsert by customer", error.message);
      return null;
    }
    if (data?.id) return { organizationId: data.id };
  }

  const { data: bySub, error: subErr } = await admin
    .from("organizations")
    .update(patch)
    .eq("stripe_subscription_id", subscription.id)
    .select("id")
    .maybeSingle();

  if (subErr) {
    console.error("[billing] upsert by subscription id", subErr.message);
    return null;
  }
  if (bySub?.id) return { organizationId: bySub.id };

  return null;
}

export async function clearSubscriptionState(
  admin: SupabaseClient<Database>,
  subscription: Stripe.Subscription,
): Promise<void> {
  const orgIdMeta = subscription.metadata?.organization_id?.trim();
  const clear = {
    stripe_subscription_id: null,
    stripe_price_id: null,
    plan_key: null,
    subscription_status: "canceled",
    subscription_current_period_end: null,
    trial_ends_at: null,
    updated_at: new Date().toISOString(),
  };

  if (orgIdMeta) {
    await admin.from("organizations").update(clear).eq("id", orgIdMeta);
    return;
  }

  await admin
    .from("organizations")
    .update(clear)
    .eq("stripe_subscription_id", subscription.id);
}
