-- Due (renewal_vault_core) — core schema, RLS, helper views
-- Requires: pgcrypto (gen_random_uuid), auth schema (Supabase)

-- -----------------------------------------------------------------------------
-- Extensions
-- -----------------------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.org_role as enum ('owner', 'admin', 'member');

create type public.renewal_type as enum (
  'auto_renew',
  'manual_renew',
  'expiry_only'
);

create type public.renewal_status as enum (
  'active',
  'due_soon',
  'overdue',
  'completed',
  'archived'
);

create type public.reminder_channel as enum ('email');

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  stripe_customer_id text,
  subscription_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organizations_slug_key unique (slug),
  constraint organizations_name_not_empty check (length(trim(name)) > 0)
);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.org_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organization_members_user_org_key unique (user_id, organization_id)
);

create index organization_members_user_id_idx on public.organization_members (user_id);
create index organization_members_organization_id_idx on public.organization_members (organization_id);

create table public.renewal_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint renewal_categories_org_name_key unique (organization_id, name)
);

create index renewal_categories_organization_id_idx on public.renewal_categories (organization_id);

create table public.renewal_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  vendor_or_provider text,
  category_id uuid references public.renewal_categories (id) on delete set null,
  renewal_type public.renewal_type not null default 'manual_renew',
  start_date date,
  renewal_date date,
  expiry_date date,
  cost numeric(14, 2),
  currency char(3) not null default 'USD',
  status public.renewal_status not null default 'active',
  notes text,
  attachment_url text,
  owner_user_id uuid references auth.users (id) on delete set null,
  created_by_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint renewal_items_title_not_empty check (length(trim(title)) > 0)
);

create index renewal_items_organization_id_idx on public.renewal_items (organization_id);
create index renewal_items_org_status_idx on public.renewal_items (organization_id, status);
create index renewal_items_org_renewal_date_idx on public.renewal_items (organization_id, renewal_date);
create index renewal_items_org_expiry_date_idx on public.renewal_items (organization_id, expiry_date);
create index renewal_items_category_id_idx on public.renewal_items (category_id);
create index renewal_items_owner_user_id_idx on public.renewal_items (owner_user_id);

-- Composite uniqueness for FK from renewal_reminders (organization_id + renewal_item_id)
alter table public.renewal_items
  add constraint renewal_items_org_id_unique unique (organization_id, id);

create table public.renewal_reminders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  renewal_item_id uuid not null,
  offset_days integer not null,
  channel public.reminder_channel not null default 'email',
  is_active boolean not null default true,
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint renewal_reminders_offset_positive check (offset_days > 0),
  constraint renewal_reminders_org_item_fkey foreign key (organization_id, renewal_item_id)
    references public.renewal_items (organization_id, id)
    on delete cascade,
  constraint renewal_reminders_item_offset_unique unique (renewal_item_id, offset_days)
);

create index renewal_reminders_organization_id_idx on public.renewal_reminders (organization_id);
create index renewal_reminders_renewal_item_id_idx on public.renewal_reminders (renewal_item_id);
create index renewal_reminders_active_due_idx on public.renewal_reminders (organization_id, is_active)
  where is_active = true;

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  metadata jsonb,
  created_at timestamptz not null default now(),
  constraint activity_logs_entity_not_empty check (length(trim(entity_type)) > 0),
  constraint activity_logs_action_not_empty check (length(trim(action)) > 0)
);

create index activity_logs_organization_id_created_at_idx on public.activity_logs (organization_id, created_at desc);
create index activity_logs_entity_idx on public.activity_logs (entity_type, entity_id);

-- -----------------------------------------------------------------------------
-- updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

create trigger organization_members_set_updated_at
  before update on public.organization_members
  for each row execute function public.set_updated_at();

create trigger renewal_categories_set_updated_at
  before update on public.renewal_categories
  for each row execute function public.set_updated_at();

create trigger renewal_items_set_updated_at
  before update on public.renewal_items
  for each row execute function public.set_updated_at();

create trigger renewal_reminders_set_updated_at
  before update on public.renewal_reminders
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- RLS helper functions (SECURITY DEFINER — avoid recursive policy lookup)
-- -----------------------------------------------------------------------------
create or replace function public.user_organization_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id
  from public.organization_members
  where user_id = auth.uid();
$$;

create or replace function public.user_has_org_access(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members
    where organization_id = p_organization_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.user_org_role(p_organization_id uuid)
returns public.org_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.organization_members
  where organization_id = p_organization_id
    and user_id = auth.uid()
  limit 1;
$$;

create or replace function public.user_has_any_org_role(
  p_organization_id uuid,
  p_roles public.org_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members
    where organization_id = p_organization_id
      and user_id = auth.uid()
      and role = any(p_roles)
  );
$$;

grant execute on function public.user_organization_ids() to authenticated;
grant execute on function public.user_has_org_access(uuid) to authenticated;
grant execute on function public.user_org_role(uuid) to authenticated;
grant execute on function public.user_has_any_org_role(uuid, public.org_role[]) to authenticated;

-- -----------------------------------------------------------------------------
-- Row level security
-- -----------------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.renewal_categories enable row level security;
alter table public.renewal_items enable row level security;
alter table public.renewal_reminders enable row level security;
alter table public.activity_logs enable row level security;

-- organizations
create policy "organizations_select_member"
  on public.organizations for select
  to authenticated
  using (public.user_has_org_access(id));

create policy "organizations_insert_authenticated"
  on public.organizations for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "organizations_update_admin"
  on public.organizations for update
  to authenticated
  using (public.user_has_any_org_role(id, array['owner', 'admin']::public.org_role[]))
  with check (public.user_has_any_org_role(id, array['owner', 'admin']::public.org_role[]));

create policy "organizations_delete_owner"
  on public.organizations for delete
  to authenticated
  using (public.user_org_role(id) = 'owner');

-- organization_members
create policy "organization_members_select_member"
  on public.organization_members for select
  to authenticated
  using (public.user_has_org_access(organization_id));

create policy "organization_members_insert"
  on public.organization_members for insert
  to authenticated
  with check (
    public.user_has_org_access(organization_id)
    and (
      -- First member becoming owner (bootstrap after org create)
      (
        (select count(*)::integer from public.organization_members om where om.organization_id = organization_members.organization_id) = 0
        and user_id = auth.uid()
        and role = 'owner'
      )
      or public.user_has_any_org_role(organization_id, array['owner', 'admin']::public.org_role[])
    )
  );

create policy "organization_members_update"
  on public.organization_members for update
  to authenticated
  using (public.user_has_any_org_role(organization_id, array['owner', 'admin']::public.org_role[]))
  with check (public.user_has_any_org_role(organization_id, array['owner', 'admin']::public.org_role[]));

create policy "organization_members_delete"
  on public.organization_members for delete
  to authenticated
  using (
    user_id = auth.uid()
    or public.user_has_any_org_role(organization_id, array['owner', 'admin']::public.org_role[])
  );

-- renewal_categories
create policy "renewal_categories_all_member"
  on public.renewal_categories for all
  to authenticated
  using (public.user_has_org_access(organization_id))
  with check (public.user_has_org_access(organization_id));

-- renewal_items
create policy "renewal_items_all_member"
  on public.renewal_items for all
  to authenticated
  using (public.user_has_org_access(organization_id))
  with check (public.user_has_org_access(organization_id));

-- renewal_reminders
create policy "renewal_reminders_all_member"
  on public.renewal_reminders for all
  to authenticated
  using (public.user_has_org_access(organization_id))
  with check (public.user_has_org_access(organization_id));

-- activity_logs (append-only for members)
create policy "activity_logs_select_member"
  on public.activity_logs for select
  to authenticated
  using (public.user_has_org_access(organization_id));

create policy "activity_logs_insert_member"
  on public.activity_logs for insert
  to authenticated
  with check (public.user_has_org_access(organization_id));

-- -----------------------------------------------------------------------------
-- Helper: next deadline for filtering (same logic as views)
-- -----------------------------------------------------------------------------
create or replace function public.renewal_next_deadline(
  renewal_type public.renewal_type,
  renewal_date date,
  expiry_date date
)
returns date
language sql
immutable
as $$
  select case
    when renewal_type = 'expiry_only' then expiry_date
    else coalesce(renewal_date, expiry_date)
  end;
$$;

grant execute on function public.renewal_next_deadline(public.renewal_type, date, date) to authenticated;

-- -----------------------------------------------------------------------------
-- Views (security_invoker so RLS on renewal_items applies)
-- -----------------------------------------------------------------------------
create or replace view public.renewal_items_with_deadline
with (security_invoker = true) as
select
  ri.*,
  public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) as next_deadline
from public.renewal_items ri;

create or replace view public.v_renewals_upcoming_30d
with (security_invoker = true) as
select
  ri.*,
  public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) as next_deadline
from public.renewal_items ri
where ri.status not in ('completed', 'archived')
  and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) is not null
  and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) >= current_date
  and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date)
    <= (current_date + interval '30 days');

create or replace view public.v_renewals_overdue
with (security_invoker = true) as
select
  ri.*,
  public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) as next_deadline
from public.renewal_items ri
where ri.status not in ('completed', 'archived')
  and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) is not null
  and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) < current_date;

-- Per-organization dashboard counts (single row per org the user can see)
create or replace view public.v_org_dashboard_stats
with (security_invoker = true) as
select
  o.id as organization_id,
  (
    select count(*)::bigint
    from public.renewal_items ri
    where ri.organization_id = o.id
      and ri.status not in ('completed', 'archived')
      and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) is not null
      and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) >= current_date
      and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date)
        <= (current_date + interval '30 days')
  ) as renewals_upcoming_30d,
  (
    select count(*)::bigint
    from public.renewal_items ri
    where ri.organization_id = o.id
      and ri.status not in ('completed', 'archived')
      and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) is not null
      and public.renewal_next_deadline(ri.renewal_type, ri.renewal_date, ri.expiry_date) < current_date
  ) as renewals_overdue,
  (
    select count(*)::bigint
    from public.renewal_items ri
    where ri.organization_id = o.id
      and ri.status = 'completed'
      and ri.updated_at >= (now() - interval '30 days')
  ) as renewals_completed_last_30d
from public.organizations o;

-- Grant select on views to authenticated
grant select on public.renewal_items_with_deadline to authenticated;
grant select on public.v_renewals_upcoming_30d to authenticated;
grant select on public.v_renewals_overdue to authenticated;
grant select on public.v_org_dashboard_stats to authenticated;

grant select, insert, update, delete on table public.organizations to authenticated;
grant select, insert, update, delete on table public.organization_members to authenticated;
grant select, insert, update, delete on table public.renewal_categories to authenticated;
grant select, insert, update, delete on table public.renewal_items to authenticated;
grant select, insert, update, delete on table public.renewal_reminders to authenticated;
grant select, insert on table public.activity_logs to authenticated;

-- -----------------------------------------------------------------------------
-- Comments
-- -----------------------------------------------------------------------------
comment on table public.organizations is 'Tenant workspace.';
comment on table public.organization_members is 'Links auth users to orgs with a role.';
comment on table public.renewal_categories is 'Per-organization renewal groupings.';
comment on table public.renewal_items is 'Core renewal / expiry record.';
comment on table public.renewal_reminders is 'Scheduled offsets from deadline for notifications.';
comment on table public.activity_logs is 'Append-only audit trail; no updates/deletes via RLS.';
comment on view public.v_renewals_upcoming_30d is 'Open items with next_deadline in [today, today+30].';
comment on view public.v_renewals_overdue is 'Open items with next_deadline before today.';
comment on view public.v_org_dashboard_stats is 'Aggregated counts per organization for dashboard.';
