-- Renewal item file attachments (Supabase Storage + metadata table)

-- -----------------------------------------------------------------------------
-- Table
-- -----------------------------------------------------------------------------
create table public.renewal_attachments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  renewal_item_id uuid not null,
  storage_path text not null,
  file_name text not null,
  content_type text not null,
  file_size_bytes bigint not null,
  created_by_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint renewal_attachments_org_item_fkey
    foreign key (organization_id, renewal_item_id)
    references public.renewal_items (organization_id, id)
    on delete cascade,
  constraint renewal_attachments_path_unique unique (organization_id, storage_path),
  constraint renewal_attachments_name_not_empty check (length(trim(file_name)) > 0),
  constraint renewal_attachments_size_positive check (file_size_bytes > 0)
);

create index renewal_attachments_org_idx on public.renewal_attachments (organization_id);
create index renewal_attachments_renewal_idx on public.renewal_attachments (renewal_item_id);

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.renewal_attachments enable row level security;

create policy "renewal_attachments_select_member"
  on public.renewal_attachments for select
  to authenticated
  using (public.user_has_org_access(organization_id));

create policy "renewal_attachments_insert_member"
  on public.renewal_attachments for insert
  to authenticated
  with check (public.user_has_org_access(organization_id));

create policy "renewal_attachments_delete_member"
  on public.renewal_attachments for delete
  to authenticated
  using (public.user_has_org_access(organization_id));

grant select, insert, delete on table public.renewal_attachments to authenticated;

-- -----------------------------------------------------------------------------
-- Storage bucket (private)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('renewal-attachments', 'renewal-attachments', false, 10485760)
on conflict (id) do update set file_size_limit = excluded.file_size_limit;

-- Path: {organization_id}/{renewal_item_id}/{unique_filename}
create policy "renewal_attachments_storage_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'renewal-attachments'
    and public.user_has_org_access((split_part(name, '/', 1))::uuid)
    and exists (
      select 1
      from public.renewal_items ri
      where ri.organization_id = (split_part(name, '/', 1))::uuid
        and ri.id = (split_part(name, '/', 2))::uuid
    )
  );

create policy "renewal_attachments_storage_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'renewal-attachments'
    and public.user_has_org_access((split_part(name, '/', 1))::uuid)
    and exists (
      select 1
      from public.renewal_items ri
      where ri.organization_id = (split_part(name, '/', 1))::uuid
        and ri.id = (split_part(name, '/', 2))::uuid
    )
  );

create policy "renewal_attachments_storage_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'renewal-attachments'
    and public.user_has_org_access((split_part(name, '/', 1))::uuid)
    and exists (
      select 1
      from public.renewal_items ri
      where ri.organization_id = (split_part(name, '/', 1))::uuid
        and ri.id = (split_part(name, '/', 2))::uuid
    )
  );

comment on table public.renewal_attachments is 'Metadata for files stored in bucket renewal-attachments under {org_id}/{renewal_id}/';
