-- Stripe subscription fields (synced via webhooks + Checkout)

alter table public.organizations
  add column if not exists stripe_subscription_id text,
  add column if not exists stripe_price_id text,
  add column if not exists plan_key text,
  add column if not exists subscription_current_period_end timestamptz,
  add column if not exists trial_ends_at timestamptz;

alter table public.organizations
  drop constraint if exists organizations_plan_key_allowed;

alter table public.organizations
  add constraint organizations_plan_key_allowed check (
    plan_key is null or plan_key in ('starter', 'pro', 'scale')
  );

create unique index if not exists organizations_stripe_subscription_id_uidx
  on public.organizations (stripe_subscription_id)
  where stripe_subscription_id is not null;

comment on column public.organizations.stripe_subscription_id is 'Stripe Subscription id; cleared when subscription ends.';
comment on column public.organizations.stripe_price_id is 'Active recurring price id from Stripe.';
comment on column public.organizations.plan_key is 'Product tier mapped from price id (starter, pro, scale).';
comment on column public.organizations.subscription_current_period_end is 'End of current billing period (UTC).';
comment on column public.organizations.trial_ends_at is 'When Stripe trial ends, if applicable.';
