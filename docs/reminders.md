# Due — email reminders

## What runs where

| Piece | Where | Role |
|--------|--------|------|
| `renewal_reminders` rows | Supabase Postgres | One row per offset (30, 14, 7, 1, optional 0 / -1); dedupe via `last_sent_for_deadline` + `reminder_deliveries` |
| Daily processor | `POST/GET /api/cron/reminders` (Node on Vercel) | Loads due sends via **service role** + sends with **Resend** |
| Vercel Cron | Vercel platform | Calls the route on a schedule (`vercel.json`) |
| Org settings | `organizations` columns | IANA `reminder_timezone`, optional same-day / overdue flags, `notification_email` fallback |
| UI preview | Next.js Server Components | Read-only schedule + delivery history (RLS) |

## Environment variables

Set in Vercel (and `.env.local` for local cron tests):

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Browser / Server Component client |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes for cron | **Server-only**. Used by the cron route to read all orgs and write deliveries/logs. Never expose to the client. |
| `RESEND_API_KEY` | Yes for sending | Resend API key |
| `RESEND_FROM_EMAIL` | Recommended | Verified sender, e.g. `notifications@yourdomain.com`. Defaults to `onboarding@resend.dev` in code if unset (Resend dev only). |
| `CRON_SECRET` | Yes in production | Shared secret; request must send `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret: <CRON_SECRET>` |
| `NEXT_PUBLIC_APP_URL` | Recommended | Used in email links back to Due (e.g. “Open in Due”) |

## Local testing

1. Apply migrations: `supabase db push` or run SQL from `supabase/migrations/`.
2. Add secrets to `.env.local`:
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`
   - `CRON_SECRET=dev-secret`
   - `RESEND_FROM_EMAIL` (optional for Resend sandbox)
3. Start the app: `npm run dev`
4. Trigger the processor manually:

```bash
curl -s -X POST http://localhost:3000/api/cron/reminders \
  -H "Authorization: Bearer dev-secret"
```

5. Inspect JSON response: `scanned`, `sent`, `skipped`, `failed`, `errors`.

**Note:** Without `RESEND_API_KEY`, the route returns early and records `RESEND_API_KEY is not set` in `errors`.

## Dedupe and safety

- **Unique constraint:** `(renewal_reminder_id, anchor_deadline_date)` on `reminder_deliveries` prevents duplicate sends for the same renewal cycle.
- **Row state:** `renewal_reminders.last_sent_for_deadline` matches the `next_deadline` date after a successful send.
- **Date resets:** Updating `renewal_date`, `expiry_date`, or `renewal_type` clears anchors so a new cycle can notify.
- **Throughput:** Processor caps sends per run (`MAX_SENDS_PER_RUN`) with a short delay between messages to reduce burst risk.

## Time zones

“Today” for matching offsets uses the organization’s **IANA** `reminder_timezone` (see Settings). Deadlines are **date-only** (`YYYY-MM-DD`); comparison uses calendar-day difference in that zone.

## Vercel Cron

`vercel.json` schedules `GET /api/cron/reminders` daily at 09:00 UTC. Set `CRON_SECRET` in the Vercel project; Vercel injects it when invoking cron (configure the Authorization header in the dashboard if your plan requires it).

If your host does not attach `Authorization`, use `x-cron-secret` in the cron job configuration or switch to a manual ping from an external scheduler.
