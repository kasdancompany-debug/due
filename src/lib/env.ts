import { z } from "zod";

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  /** Recurring price ids from Stripe Dashboard (price_...) */
  STRIPE_PRICE_STARTER: z.string().optional(),
  STRIPE_PRICE_PRO: z.string().optional(),
  STRIPE_PRICE_SCALE: z.string().optional(),
  /** Optional trial on Checkout Session (days). Omit or 0 to disable. */
  STRIPE_TRIAL_DAYS: z.coerce.number().int().min(0).max(90).optional(),
  RESEND_API_KEY: z.string().optional(),
  /** Default: Resend onboarding sender; set to your verified domain in production */
  RESEND_FROM_EMAIL: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.string().email().optional(),
  ),
  /** Protect /api/cron/reminders — Vercel Cron or manual curl */
  CRON_SECRET: z.string().optional(),
});

function emptyToUndefined(v: unknown): unknown {
  return v === "" || v === undefined ? undefined : v;
}

const clientSchema = z.object({
  /** Invalid or empty values must not fail the whole parse (would drop Supabase vars). */
  NEXT_PUBLIC_APP_URL: z.preprocess(
    emptyToUndefined,
    z.string().url().optional(),
  ),
  /** Set when Supabase project exists; optional for local UI-only dev */
  NEXT_PUBLIC_SUPABASE_URL: z.preprocess(
    emptyToUndefined,
    z.string().min(1).optional(),
  ),
  /** Legacy JWT anon key (`eyJ...`) or newer publishable key (`sb_publishable_...`) */
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.preprocess(
    emptyToUndefined,
    z.string().min(1).optional(),
  ),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.preprocess(
    emptyToUndefined,
    z.string().optional(),
  ),
});

export type ServerEnv = z.infer<typeof serverSchema>;
export type ClientEnv = z.infer<typeof clientSchema>;

function parseServerEnv(): ServerEnv {
  const result = serverSchema.safeParse(process.env);
  if (!result.success) {
    console.warn("[env] Server env validation:", result.error.flatten().fieldErrors);
    return {};
  }
  return result.data;
}

function parseClientEnv(): ClientEnv {
  const supabasePublicKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const result = clientSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabasePublicKey,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  });
  if (!result.success) {
    console.warn("[env] Client env validation:", result.error.flatten().fieldErrors);
    /** Last-resort: still expose Supabase if the rest of the schema failed */
    const url = emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL);
    const key = emptyToUndefined(
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    );
    if (typeof url === "string" && typeof key === "string") {
      return {
        NEXT_PUBLIC_SUPABASE_URL: url,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: key,
      };
    }
    return {};
  }
  return result.data;
}

/** Safe on server and in Server Components */
export const serverEnv = parseServerEnv();

/** NEXT_PUBLIC_* — only use in client components or for building public URLs */
export const clientEnv = parseClientEnv();

/**
 * Supabase URL + browser-safe key. Reads `process.env` again so a valid `.env.local`
 * still works if `clientEnv` parsing failed earlier (e.g. bad optional vars) or after
 * adding env files without restarting during dev.
 */
export function getSupabasePublicConfig():
  | { url: string; key: string }
  | { url: null; key: null } {
  const urlRaw =
    clientEnv.NEXT_PUBLIC_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const keyRaw =
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const url = typeof urlRaw === "string" ? urlRaw.trim() : "";
  const key = typeof keyRaw === "string" ? keyRaw.trim() : "";
  if (!url || !key) {
    return { url: null, key: null };
  }
  return { url, key };
}

export function getAppUrl(): string {
  return (
    clientEnv.NEXT_PUBLIC_APP_URL ??
    (typeof process !== "undefined" && process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000")
  );
}
