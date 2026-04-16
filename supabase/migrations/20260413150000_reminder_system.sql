-- Reminder system: org prefs, flexible offsets, delivery log, triggers

-- -----------------------------------------------------------------------------
-- Organization reminder settings
-- -----------------------------------------------------------------------------
alter table public.organizations
  add column if not exists reminder_timezone text not null default 'UTC',
  add column if not exists reminder_include_same_day boolean not null default false,
  add column if not exists reminder_include_overdue boolean not null default false,
  add column if not exists notification_email text;

comment on column public.organizations.reminder_timezone is 'IANA zone for calendar-day reminder evaluation (e.g. America/New_York).';
comment on column public.organizations.reminder_include_same_day is 'When true, new renewals get offset_days=0 reminder rows.';
comment on column public.organizations.reminder_include_overdue is 'When true, new renewals get offset_days=-1 (one calendar day after deadline).';
comment on column public.organizations.notification_email is 'Fallback inbox if renewal owner email cannot be resolved.';

-- -----------------------------------------------------------------------------
-- renewal_reminders: allow same-day (0) and overdue (negative) offsets
-- -----------------------------------------------------------------------------
alter table public.renewal_reminders drop constraint if exists renewal_reminders_offset_positive;

alter table public.renewal_reminders
  add constraint renewal_reminders_offset_range check (offset_days >= -90 and offset_days <= 365);

alter table public.renewal_reminders
  add column if not exists last_sent_for_deadline date;

comment on column public.renewal_reminders.last_sent_for_deadline is 'Anchor deadline date (next_deadline) for which this offset was last emailed; prevents duplicates until dates change.';

-- -----------------------------------------------------------------------------
-- Delivery audit + idempotent dedupe
-- -----------------------------------------------------------------------------
create table public.reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  renewal_item_id uuid not null,
  renewal_reminder_id uuid not null references public.renewal_reminders (id) on delete cascade,
  anchor_deadline_date date not null,
  recipient_email text not null,
  resend_message_id text,
  status text not null default 'sent',
  error_message text,
  created_at timestamptz not null default now(),
  constraint reminder_deliveries_status_allowed check (status in ('sent', 'failed')),
  constraint reminder_deliveries_unique_send unique (renewal_reminder_id, anchor_deadline_date)
);

create index reminder_deliveries_organization_id_created_at_idx
  on public.reminder_deliveries (organization_id, created_at desc);
create index reminder_deliveries_renewal_item_id_idx
  on public.reminder_deliveries (renewal_item_id);

alter table public.reminder_deliveries enable row level security;

create policy "reminder_deliveries_select_member"
  on public.reminder_deliveries for select
  to authenticated
  using (public.user_has_org_access(organization_id));

-- Inserts happen via service role (cron); members do not insert directly
create policy "reminder_deliveries_no_insert_authenticated"
  on public.reminder_deliveries for insert
  to authenticated
  with check (false);

grant select on public.reminder_deliveries to authenticated;
grant select, insert, update, delete on public.reminder_deliveries to service_role;

-- -----------------------------------------------------------------------------
-- Seed default reminder rows for a renewal item
-- -----------------------------------------------------------------------------
create or replace function public.seed_renewal_reminders_for_item(p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_same boolean;
  v_overdue boolean;
begin
  select organization_id into v_org from public.renewal_items where id = p_item_id;
  if v_org is null then
    return;
  end if;

  select reminder_include_same_day, reminder_include_overdue
  into v_same, v_overdue
  from public.organizations
  where id = v_org;

  insert into public.renewal_reminders (organization_id, renewal_item_id, offset_days, channel)
  values
    (v_org, p_item_id, 30, 'email'),
    (v_org, p_item_id, 14, 'email'),
    (v_org, p_item_id, 7, 'email'),
    (v_org, p_item_id, 1, 'email')
  on conflict (renewal_item_id, offset_days) do nothing;

  if coalesce(v_same, false) then
    insert into public.renewal_reminders (organization_id, renewal_item_id, offset_days, channel)
    values (v_org, p_item_id, 0, 'email')
    on conflict (renewal_item_id, offset_days) do nothing;
  end if;

  if coalesce(v_overdue, false) then
    insert into public.renewal_reminders (organization_id, renewal_item_id, offset_days, channel)
    values (v_org, p_item_id, -1, 'email')
    on conflict (renewal_item_id, offset_days) do nothing;
  end if;
end;
$$;

create or replace function public.trg_renewal_items_seed_reminders()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_renewal_reminders_for_item(new.id);
  return new;
end;
$$;

drop trigger if exists renewal_items_after_insert_seed_reminders on public.renewal_items;
create trigger renewal_items_after_insert_seed_reminders
  after insert on public.renewal_items
  for each row execute function public.trg_renewal_items_seed_reminders();

-- Reset dedupe anchor when dates or type change (new cycle)
create or replace function public.trg_renewal_items_clear_reminder_anchors()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.renewal_date is distinct from old.renewal_date
     or new.expiry_date is distinct from old.expiry_date
     or new.renewal_type is distinct from old.renewal_type
  then
    update public.renewal_reminders
    set last_sent_for_deadline = null, last_sent_at = null
    where renewal_item_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists renewal_items_after_update_reminder_anchors on public.renewal_items;
create trigger renewal_items_after_update_reminder_anchors
  after update on public.renewal_items
  for each row execute function public.trg_renewal_items_clear_reminder_anchors();

-- Deactivate reminders when item completed/archived
create or replace function public.trg_renewal_items_reminder_active()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('completed', 'archived')
     and old.status is distinct from new.status
  then
    update public.renewal_reminders
    set is_active = false
    where renewal_item_id = new.id;
  elsif new.status not in ('completed', 'archived')
     and old.status in ('completed', 'archived')
  then
    update public.renewal_reminders
    set is_active = true
    where renewal_item_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists renewal_items_status_reminder_active on public.renewal_items;
create trigger renewal_items_status_reminder_active
  after update on public.renewal_items
  for each row execute function public.trg_renewal_items_reminder_active();

-- Backfill reminders for existing open renewals
insert into public.renewal_reminders (organization_id, renewal_item_id, offset_days, channel)
select ri.organization_id, ri.id, x.d, 'email'::public.reminder_channel
from public.renewal_items ri
cross join (values (30::integer), (14), (7), (1)) as x(d)
where ri.status not in ('completed', 'archived')
on conflict (renewal_item_id, offset_days) do nothing;
