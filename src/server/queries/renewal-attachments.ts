import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { RenewalAttachmentRow } from "@/types/database";

export async function listRenewalAttachments(
  organizationId: string,
  renewalItemId: string,
): Promise<RenewalAttachmentRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("renewal_attachments")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("renewal_item_id", renewalItemId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("listRenewalAttachments", error.message);
    return [];
  }
  return data ?? [];
}
