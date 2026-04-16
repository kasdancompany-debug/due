-- Property manager onboarding + risk grouping for Due

alter table public.organizations
  add column if not exists pm_portfolio_type text
    constraint organizations_pm_portfolio_type_check
      check (
        pm_portfolio_type is null
        or pm_portfolio_type in ('residential', 'commercial', 'mixed')
      );

alter table public.organizations
  add column if not exists pm_obligations jsonb;

comment on column public.organizations.pm_portfolio_type is 'Property manager portfolio: residential, commercial, or mixed.';
comment on column public.organizations.pm_obligations is 'Selected onboarding obligation keys (JSON array of strings).';

alter table public.renewal_items
  add column if not exists pm_risk_bucket text
    constraint renewal_items_pm_risk_bucket_check
      check (
        pm_risk_bucket is null
        or pm_risk_bucket in ('revenue', 'compliance', 'operational')
      );

comment on column public.renewal_items.pm_risk_bucket is 'Portfolio risk lens: revenue, compliance, or operational.';

create index if not exists renewal_items_org_pm_risk_bucket_idx
  on public.renewal_items (organization_id, pm_risk_bucket);
