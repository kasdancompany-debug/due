import "server-only";

import { redirect } from "next/navigation";

import { AUTH_ROUTES } from "@/lib/auth/paths";
import { createClient } from "@/lib/supabase/server";

export async function getSessionUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    return null;
  }
  return user;
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;

export async function requireSessionUser() {
  const user = await getSessionUser();
  if (!user) {
    redirect(`${AUTH_ROUTES.login}?next=${encodeURIComponent("/dashboard")}`);
  }
  return user;
}
