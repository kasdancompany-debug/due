import "server-only";

import { slugify } from "@/lib/slug";
import { createServiceRoleClient } from "@/lib/supabase/admin";

/**
 * Org bootstrap uses the service role so RLS does not block inserts when the JWT
 * is not visible to PostgREST (common with SSR), and so slug checks see all rows.
 * Requires `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (never expose to the client).
 */
function dbForOrgBootstrap() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) {
    throw new Error(
      "Add SUPABASE_SERVICE_ROLE_KEY to .env.local from Supabase → Settings → API → service_role (secret). Restart npm run dev.",
    );
  }
  return createServiceRoleClient();
}

export async function reserveUniqueOrganizationSlug(base: string): Promise<string> {
  const supabase = dbForOrgBootstrap();
  let candidate = base.slice(0, 80);
  for (let n = 0; n < 25; n += 1) {
    const { data } = await supabase
      .from("organizations")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (!data) {
      return candidate;
    }
    const suffix = `${Math.random().toString(36).slice(2, 8)}`;
    candidate = `${base.slice(0, 60)}-${suffix}`;
  }
  return `${base.slice(0, 40)}-${Date.now().toString(36)}`;
}

/**
 * Ensures the user has at least one organization and owner membership.
 * Safe to call on every onboarding layout load; cheap when already bootstrapped.
 */
export async function ensureUserOrganization(userId: string): Promise<
  | { ok: true; organizationId: string }
  | { ok: false; error: string }
> {
  let supabase;
  try {
    supabase = dbForOrgBootstrap();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server configuration error.";
    return { ok: false, error: msg };
  }

  const { data: existing } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing?.organization_id) {
    return { ok: true, organizationId: existing.organization_id };
  }

  const baseSlug = slugify(`workspace-${userId.slice(0, 8)}`);
  const slug = await reserveUniqueOrganizationSlug(baseSlug);

  const { data: org, error: orgError } = await supabase
    .from("organizations")
    .insert({
      name: "My workspace",
      slug,
    })
    .select("id")
    .single();

  if (orgError || !org) {
    return {
      ok: false,
      error: orgError?.message ?? "Could not create your workspace.",
    };
  }

  const { error: memError } = await supabase.from("organization_members").insert({
    organization_id: org.id,
    user_id: userId,
    role: "owner",
  });

  if (memError) {
    return {
      ok: false,
      error: memError.message ?? "Could not attach you to the workspace.",
    };
  }

  return { ok: true, organizationId: org.id };
}
