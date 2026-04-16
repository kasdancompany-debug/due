import { NextResponse } from "next/server";

import { RENEWAL_ATTACHMENTS_BUCKET } from "@/lib/attachments/constants";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/server/auth/session";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

type RouteParams = { params: Promise<{ renewalId: string; attachmentId: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const org = await getPrimaryOrganizationForUser(user.id);
  if (!org) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { renewalId, attachmentId } = await params;

  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("renewal_attachments")
    .select("storage_path")
    .eq("id", attachmentId)
    .eq("renewal_item_id", renewalId)
    .eq("organization_id", org.organization_id)
    .maybeSingle();

  if (error || !row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: signed, error: signErr } = await supabase.storage
    .from(RENEWAL_ATTACHMENTS_BUCKET)
    .createSignedUrl(row.storage_path, 120);

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Could not prepare download." },
      { status: 500 },
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
