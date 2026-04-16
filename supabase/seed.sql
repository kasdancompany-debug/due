-- Local seed: demo user + two orgs + sample renewals
-- Password: password123  |  Email: dev@renewalvault.local
-- Requires: migration applied (pgcrypto). Runs after migrations on `supabase db reset`.

do $$
declare
  v_user_id uuid := 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
  v_encrypted_pw text := extensions.crypt('password123', extensions.gen_salt('bf'));
begin
  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  values (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dev@renewalvault.local',
    v_encrypted_pw,
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now()
  )
  on conflict (id) do nothing;

  insert into auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  )
  values (
    v_user_id,
    v_user_id,
    format('{"sub":"%s","email":"dev@renewalvault.local"}', v_user_id)::jsonb,
    'email',
    v_user_id::text,
    now(),
    now(),
    now()
  )
  on conflict (id) do nothing;
end $$;

-- -----------------------------------------------------------------------------
-- Organizations & membership
-- -----------------------------------------------------------------------------
insert into public.organizations (id, name, slug)
values
  ('b1111111-1111-4111-8111-111111111111', 'Acme Properties', 'acme-properties'),
  ('b2222222-2222-4222-8222-222222222222', 'Demo Motors', 'demo-motors')
on conflict (slug) do nothing;

insert into public.organization_members (organization_id, user_id, role)
values
  ('b1111111-1111-4111-8111-111111111111', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'owner'),
  ('b2222222-2222-4222-8222-222222222222', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'admin')
on conflict (user_id, organization_id) do nothing;

-- -----------------------------------------------------------------------------
-- Categories
-- -----------------------------------------------------------------------------
insert into public.renewal_categories (id, organization_id, name)
values
  ('c1111111-1111-4111-8111-111111111111', 'b1111111-1111-4111-8111-111111111111', 'Insurance'),
  ('c1111111-1111-4111-8111-111111111112', 'b1111111-1111-4111-8111-111111111111', 'Licenses'),
  ('c2222222-2222-4222-8222-222222222221', 'b2222222-2222-4222-8222-222222222222', 'Subscriptions')
on conflict (organization_id, name) do nothing;

-- -----------------------------------------------------------------------------
-- Renewal items
-- -----------------------------------------------------------------------------
insert into public.renewal_items (
  id,
  organization_id,
  title,
  vendor_or_provider,
  category_id,
  renewal_type,
  start_date,
  renewal_date,
  expiry_date,
  cost,
  currency,
  status,
  notes,
  owner_user_id,
  created_by_user_id
) values
  (
    'd1111111-1111-4111-8111-111111111111',
    'b1111111-1111-4111-8111-111111111111',
    'General liability insurance',
    'Northbridge Mutual',
    'c1111111-1111-4111-8111-111111111111',
    'manual_renew',
    '2024-01-15',
    (current_date + 14),
    (current_date + 14),
    4200.00,
    'USD',
    'active',
    'Broker contact: J. Smith',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
  ),
  (
    'd1111111-1111-4111-8111-111111111112',
    'b1111111-1111-4111-8111-111111111111',
    'Business license — City',
    'City Clerk',
    'c1111111-1111-4111-8111-111111111112',
    'expiry_only',
    null,
    null,
    (current_date - 5),
    250.00,
    'USD',
    'overdue',
    'Renew annually',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
  ),
  (
    'd1111111-1111-4111-8111-111111111113',
    'b1111111-1111-4111-8111-111111111111',
    'Fleet management SaaS',
    'FleetOps Inc.',
    null,
    'auto_renew',
    '2023-06-01',
    (current_date + 45),
    (current_date + 45),
    899.00,
    'USD',
    'due_soon',
    null,
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
  ),
  (
    'd2222222-2222-4222-8222-222222222221',
    'b2222222-2222-4222-8222-222222222222',
    'Dealer floor plan',
    'Regional Credit',
    null,
    'manual_renew',
    null,
    (current_date + 10),
    (current_date + 10),
    125000.00,
    'USD',
    'active',
    null,
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
  ),
  (
    'd2222222-2222-4222-8222-222222222222',
    'b2222222-2222-4222-8222-222222222222',
    'Previous year compliance pack',
    '—',
    null,
    'expiry_only',
    null,
    null,
    (current_date - 120),
    null,
    'USD',
    'completed',
    'Archived reference',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
  )
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- Reminders & activity
-- -----------------------------------------------------------------------------
insert into public.renewal_reminders (
  id,
  organization_id,
  renewal_item_id,
  offset_days,
  channel,
  is_active
) values
  (
    'e1111111-1111-4111-8111-111111111111',
    'b1111111-1111-4111-8111-111111111111',
    'd1111111-1111-4111-8111-111111111111',
    30,
    'email',
    true
  ),
  (
    'e1111111-1111-4111-8111-111111111112',
    'b1111111-1111-4111-8111-111111111111',
    'd1111111-1111-4111-8111-111111111111',
    7,
    'email',
    true
  )
on conflict (id) do nothing;

insert into public.activity_logs (
  id,
  organization_id,
  actor_user_id,
  entity_type,
  entity_id,
  action,
  metadata
) values
  (
    'f1111111-1111-4111-8111-111111111111',
    'b1111111-1111-4111-8111-111111111111',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'renewal_item',
    'd1111111-1111-4111-8111-111111111111',
    'created',
    '{"source": "seed"}'
  ),
  (
    'f1111111-1111-4111-8111-111111111112',
    'b1111111-1111-4111-8111-111111111111',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'renewal_item',
    'd1111111-1111-4111-8111-111111111112',
    'updated',
    '{"field": "status"}'
  )
on conflict (id) do nothing;
