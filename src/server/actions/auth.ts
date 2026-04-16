"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { AUTH_ROUTES, ONBOARDING_PREFIX, safeRedirectPath } from "@/lib/auth/paths";
import { getAuthSiteOrigin } from "@/lib/auth/site-origin";
import { createClient } from "@/lib/supabase/server";
import { firstZodMessage } from "@/lib/validation-errors";
import {
  forgotPasswordSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from "@/lib/validations/auth";
import type { AuthActionResult } from "@/lib/auth/result";
import { ensureUserOrganization } from "@/server/organization/bootstrap";
import { getPrimaryOrganizationForUser } from "@/server/organization/queries";

export type { AuthActionResult };

export async function signUpAction(
  _prev: AuthActionResult | undefined,
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const supabase = await createClient();
  const siteOrigin = await getAuthSiteOrigin();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteOrigin}${AUTH_ROUTES.callback}?next=${encodeURIComponent(ONBOARDING_PREFIX)}`,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (data.user && data.session) {
    const boot = await ensureUserOrganization(data.user.id);
    if (!boot.ok) {
      return { ok: false, error: boot.error };
    }
    revalidatePath("/", "layout");
    redirect(ONBOARDING_PREFIX);
  }

  return { ok: true, needsEmailConfirmation: true };
}

export async function signInAction(
  _prev: AuthActionResult | undefined,
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Could not establish a session. Try again." };
  }

  const boot = await ensureUserOrganization(user.id);
  if (!boot.ok) {
    return { ok: false, error: boot.error };
  }

  const org = await getPrimaryOrganizationForUser(user.id);
  const next = safeRedirectPath(
    formData.get("next")?.toString(),
    "/dashboard",
  );

  revalidatePath("/", "layout");

  if (!org?.onboarding_completed_at) {
    redirect(ONBOARDING_PREFIX);
  }

  redirect(next);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function forgotPasswordAction(
  _prev: AuthActionResult | undefined,
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const supabase = await createClient();
  const siteOrigin = await getAuthSiteOrigin();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteOrigin}${AUTH_ROUTES.callback}?next=${encodeURIComponent(AUTH_ROUTES.updatePassword)}`,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function updatePasswordAction(
  _prev: AuthActionResult | undefined,
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: firstZodMessage(parsed.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
