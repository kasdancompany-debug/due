# Stripe billing

## Environment variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `STRIPE_SECRET_KEY` | For live Checkout / webhooks | Server-side Stripe API (`sk_live_…` / `sk_test_…`) |
| `STRIPE_WEBHOOK_SECRET` | For webhooks | Verifies `POST /api/webhooks/stripe` (`whsec_…`) |
| `STRIPE_PRICE_STARTER` | For Checkout | Recurring **Price** id for Starter ($99/mo in product copy) |
| `STRIPE_PRICE_PRO` | For Checkout | Price id for Pro ($299/mo) |
| `STRIPE_PRICE_SCALE` | For Checkout | Price id for Scale ($499/mo) |
| `NEXT_PUBLIC_APP_URL` | Recommended | Canonical app URL for Checkout/Portal return URLs (e.g. `https://app.example.com`) |
| `STRIPE_TRIAL_DAYS` | Optional | If set (1–90), new Checkout subscriptions include a trial period |

Also set `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` if you add client-side Stripe.js later (not required for redirect Checkout).

## Stripe Dashboard setup

1. Create **Products** and **monthly recurring Prices** for Starter, Pro, and Scale.
2. Copy each **Price id** (`price_…`) into `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_SCALE`.
3. Enable the **Customer Portal** (Billing → Customer portal): allow customers to update payment method and cancel subscriptions.
4. Add webhook endpoint: `https://<your-domain>/api/webhooks/stripe`  
   Subscribe to at least: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.

## Local webhook testing

1. Install [Stripe CLI](https://stripe.com/docs/stripe-cli).
2. Login: `stripe login`
3. Forward events to your dev server:

   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

4. The CLI prints a **webhook signing secret** (`whsec_…`). Use it **only for local dev** as `STRIPE_WEBHOOK_SECRET` in `.env.local`.
5. Trigger test events: `stripe trigger customer.subscription.updated` (or complete a test Checkout in Stripe test mode).

Without `stripe listen`, local webhooks will not verify unless you use the Dashboard’s “Send test webhook” with the correct secret.

## Behavior

- **Checkout** (`/api/billing/checkout`): owners/admins start a subscription; `organization_id` is stored on the Stripe Customer and Subscription metadata for sync.
- **Webhooks** update `organizations` (`subscription_status`, `plan_key`, `stripe_subscription_id`, etc.).
- **Past due**: new renewal items are blocked; edits to existing items are still allowed until you tighten policy.
- **Canceled / unpaid (inactive)**: writes are restricted (read-only for renewals) per `billingWriteMode` in `src/lib/billing/access.ts`.
- **No `STRIPE_SECRET_KEY`**: plan limits are **not** enforced (comfortable local development).
