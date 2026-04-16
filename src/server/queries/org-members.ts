import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { OrgRole } from "@/types/database";

export type OrgMemberOption = {
  user_id: string;
  role: OrgRole;
};

export async function listOrganizationMembers(
  organizationId: string,
): Promise<OrgMemberOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("user_id, role")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("listOrganizationMembers", error.message);
    return [];
  }
  return (data ?? []) as OrgMemberOption[];
}
