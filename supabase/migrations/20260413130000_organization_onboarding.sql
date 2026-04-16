-- Onboarding metadata on organizations

alter table public.organizations
  add column if not exists business_type text,
  add column if not exists team_size text,
  add column if not exists onboarding_completed_at timestamptz;

alter table public.organizations
  add constraint organizations_business_type_allowed check (
    business_type is null
    or business_type in (
      'general_business',
      'property_management',
      'dealership',
      'construction',
      'healthcare',
      'other'
    )
  );

alter table public.organizations
  add constraint organizations_team_size_allowed check (
    team_size is null
    or team_size in ('just_me', '2-10', '11-50', '51-200', '201+')
  );

comment on column public.organizations.business_type is 'Set during onboarding; drives default categories.';
comment on column public.organizations.team_size is 'Rough team size bucket from onboarding.';
comment on column public.organizations.onboarding_completed_at is 'Null until user finishes onboarding wizard.';
