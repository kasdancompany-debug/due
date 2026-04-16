import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { OrgRole } from "@/types/database";

export type PrimaryOrgRow = {
  organization_id: string;
  onboarding_completed_at: string | null;
  name: string;
  business_type: string | null;
  team_size: string | null;
  pm_portfolio_type: string | null;
  pm_obligations: unknown | null;
};

export async function getPrimaryOrganizationForUser(
  userId: string,
): Promise<PrimaryOrgRow | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("organization_members")
    .select(
      `
      organization_id,
      organizations (
        onboarding_completed_at,
        name,
        business_type,
        team_size,
        pm_portfolio_type,
        pm_obligations
      )
    `,
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data?.organization_id) {
    return null;
  }

  const org = data.organizations as {
    onboarding_completed_at: string | null;
    name: string;
    business_type: string | null;
    team_size: string | null;
    pm_portfolio_type: string | null;
    pm_obligations: unknown | null;
  } | null;

  if (!org) {
    return null;
  }

  return {
    organization_id: data.organization_id,
    onboarding_completed_at: org.onboarding_completed_at,
    name: org.name,
    business_type: org.business_type,
    team_size: org.team_size,
    pm_portfolio_type: org.pm_portfolio_type,
    pm_obligations: org.pm_obligations,
  };
}

export type OrgReminderSettingsRow = {
  organization_id: string;
  role: OrgRole;
  reminder_timezone: string;
  reminder_include_same_day: boolean;
  reminder_include_overdue: boolean;
  notification_email: string | null;
};

export async function getOrgReminderSettingsForUser(
  userId: string,
): Promise<OrgReminderSettingsRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select(
      `
      organization_id,
      role,
      organizations (
        reminder_timezone,
        reminder_include_same_day,
        reminder_include_overdue,
        notification_email
      )
    `,
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data?.organization_id) {
    return null;
  }

  const org = data.organizations as {
    reminder_timezone: string;
    reminder_include_same_day: boolean;
    reminder_include_overdue: boolean;
    notification_email: string | null;
  } | null;

  if (!org) {
    return null;
  }

  return {
    organization_id: data.organization_id,
    role: data.role as OrgRole,
    reminder_timezone: org.reminder_timezone,
    reminder_include_same_day: org.reminder_include_same_day,
    reminder_include_overdue: org.reminder_include_overdue,
    notification_email: org.notification_email,
  };
}
