/**
 * Central route lists for middleware and redirects.
 * Keep in sync with app router folders.
 */

export const AUTH_ROUTES = {
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  callback: "/auth/callback",
  updatePassword: "/auth/update-password",
} as const;

export const ONBOARDING_PREFIX = "/onboarding";

/** Paths that never require authentication */
export function isPublicPath(pathname: string): boolean {
  if (
    pathname === "/" ||
    pathname === "/pricing" ||
    pathname === AUTH_ROUTES.login ||
    pathname === AUTH_ROUTES.signup ||
    pathname === AUTH_ROUTES.forgotPassword
  ) {
    return true;
  }
  if (pathname.startsWith("/auth/")) {
    return true;
  }
  return false;
}

/**
 * Only allow same-origin relative paths for open redirects.
 */
export function safeRedirectPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return fallback;
  }
  return next;
}
