import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { safeRedirectPath } from "@/lib/auth/paths";
import { getSupabasePublicConfig } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * PKCE / email-confirm exchange must set session cookies on the **redirect** response.
 * Using `cookies()` from `createClient()` in a Route Handler often does not attach
 * them to `NextResponse.redirect`, which breaks the session (user lands on login).
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeRedirectPath(
    request.nextUrl.searchParams.get("next"),
    "/dashboard",
  );
  const { url, key } = getSupabasePublicConfig();

  if (!url || !key) {
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(
          "App configuration is incomplete. Add NEXT_PUBLIC_SUPABASE_URL and a public Supabase key to .env.local, then restart the dev server.",
        )}`,
        request.url,
      ),
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(
          "Missing confirmation link. Use the latest link from your email, or sign in with email and password.",
        )}`,
        request.url,
      ),
    );
  }

  const redirectTarget = new URL(next, request.url);
  const redirectResponse = NextResponse.redirect(redirectTarget);

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          redirectResponse.cookies.set(name, value, {
            path: "/",
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            ...options,
          });
        }
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(
          error.message ||
            "Could not verify your session. Try signing in again.",
        )}`,
        request.url,
      ),
    );
  }

  return redirectResponse;
}
