import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

/**
 * Used from middleware (same Supabase client instance as session refresh).
 */
export async function getOnboardingStatus(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<{ hasMembership: boolean; onboardingComplete: boolean }> {
  const { data } = await supabase
    .from("organization_members")
    .select(
      `
      organization_id,
      organizations (
        onboarding_completed_at
      )
    `,
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!data?.organization_id) {
    return { hasMembership: false, onboardingComplete: false };
  }

  const org = data.organizations as {
    onboarding_completed_at: string | null;
  } | null;

  return {
    hasMembership: true,
    onboardingComplete: Boolean(org?.onboarding_completed_at),
  };
}
