import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { AUTH_ROUTES, isPublicPath, ONBOARDING_PREFIX } from "@/lib/auth/paths";
import { getSupabasePublicConfig } from "@/lib/env";
import { getOnboardingStatus } from "@/lib/supabase/onboarding-status";
import type { Database } from "@/types/database";

/**
 * Refreshes the auth session and applies route guards.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const { url, key } = getSupabasePublicConfig();

  if (!url || !key) {
    return response;
  }

  const pathname = request.nextUrl.pathname;

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Logged-in users visiting auth screens → app home
  if (
    user &&
    (pathname === AUTH_ROUTES.login ||
      pathname === AUTH_ROUTES.signup ||
      pathname === AUTH_ROUTES.forgotPassword)
  ) {
    const status = await getOnboardingStatus(supabase, user.id);
    const target = status.onboardingComplete ? "/dashboard" : ONBOARDING_PREFIX;
    return NextResponse.redirect(new URL(target, request.url));
  }

  // Public marketing & auth
  if (isPublicPath(pathname)) {
    return response;
  }

  // Everything below requires authentication
  if (!user) {
    const loginUrl = new URL(AUTH_ROUTES.login, request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const status = await getOnboardingStatus(supabase, user.id);

  // Onboarding wizard
  if (pathname.startsWith(ONBOARDING_PREFIX)) {
    if (status.onboardingComplete) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return response;
  }

  // App area: must finish onboarding (or at least have membership bootstrap run in onboarding layout)
  if (!status.onboardingComplete) {
    return NextResponse.redirect(new URL(ONBOARDING_PREFIX, request.url));
  }

  return response;
}
