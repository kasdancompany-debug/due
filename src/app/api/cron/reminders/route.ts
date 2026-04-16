import { NextResponse } from "next/server";

import { serverEnv } from "@/lib/env";
import { processDueReminders } from "@/server/reminders/process-due-reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Daily reminder processor — intended for Vercel Cron only.
 *
 * Security: `Authorization: Bearer <CRON_SECRET>` (or `CRON_SECRET` env match for local curl).
 * Runs in Node: uses Supabase service role + Resend.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET is not configured" },
      { status: 503 },
    );
  }

  const auth = request.headers.get("authorization");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  const headerSecret = request.headers.get("x-cron-secret");

  if (bearer !== secret && headerSecret !== secret) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await processDueReminders();
    return NextResponse.json({ ok: true, ...result, nodeEnv: serverEnv.NODE_ENV });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return POST(request);
}
