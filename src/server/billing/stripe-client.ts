import "server-only";

import Stripe from "stripe";

import { serverEnv } from "@/lib/env";

let stripeSingleton: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = serverEnv.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  if (!stripeSingleton) {
    stripeSingleton = new Stripe(key);
  }
  return stripeSingleton;
}
