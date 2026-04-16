import { headers } from "next/headers";

import { clientEnv, getAppUrl } from "@/lib/env";

/**
 * Site origin for Supabase `emailRedirectTo` / `redirectTo` links.
 * Uses the incoming request host when possible so localhost port (3000 vs 3002)
 * matches the link the user opens; falls back to `NEXT_PUBLIC_APP_URL` / default.
 */
export async function getAuthSiteOrigin(): Promise<string> {
  const h = await headers();
  const hostRaw =
    h.get("x-forwarded-host")?.split(",")[0]?.trim() ?? h.get("host")?.trim();

  if (hostRaw && !hostRaw.includes("..") && !hostRaw.includes("/")) {
    const forwardedProto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const proto =
      forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : hostRaw.startsWith("localhost") || hostRaw.startsWith("127.")
          ? "http"
          : "https";
    const fromRequest = `${proto}://${hostRaw}`;
    if (hostRaw.startsWith("localhost") || hostRaw.startsWith("127.")) {
      return fromRequest;
    }
  }

  const envUrl = clientEnv.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (envUrl) {
    return envUrl;
  }

  return getAppUrl().replace(/\/$/, "");
}
