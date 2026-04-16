export const APP_NAME = "Due";

export const APP_TAGLINE =
  "Track operational deadlines—renewals, contracts, licenses, and what’s due next—in one authoritative place.";

export const appNav = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/renewals", label: "Renewals" },
  { href: "/calendar", label: "Calendar" },
  { href: "/activity", label: "Activity" },
  { href: "/settings", label: "Settings" },
  { href: "/billing", label: "Billing" },
] as const;

export type AppNavItem = (typeof appNav)[number];
