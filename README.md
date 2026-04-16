# Due

Browser-based B2B SaaS for tracking renewals, expiries, contracts, licenses, permits, insurance certificates, warranties, subscriptions, and other operational deadlines.

Stack: **Next.js 15** (App Router), **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, **Supabase** (auth + Postgres), **Stripe**, **Resend**.

## Prerequisites

- Node.js 20+
- npm (lockfile is npm)

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Environment**

   Copy `.env.example` to `.env.local` and fill in values as you connect services:

   ```bash
   copy .env.example .env.local
   ```

   Set `NEXT_PUBLIC_SUPABASE_URL` and a public client key: either `NEXT_PUBLIC_SUPABASE_ANON_KEY` (JWT `eyJ...` from API settings) or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (newer `sb_publishable_...` key). Set `NEXT_PUBLIC_APP_URL` to your site origin (e.g. `http://localhost:3000`) so auth links and redirects resolve correctly.

   In Supabase → Authentication → URL configuration, add redirects such as `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/update-password` (plus production URLs when deployed).

3. **Development**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

4. **Production build**

   ```bash
   npm run build
   npm start
   ```

5. **Lint**

   ```bash
   npm run lint
   ```

## Documentation

- `docs/billing.md` — Stripe env vars and webhooks
- `docs/reminders.md` — email reminder delivery

## Local seed (optional)

**Seed login (local only):** `dev@renewalvault.local` / `password123`.

The mailbox domain is legacy from the repo; the product name is **Due**.
