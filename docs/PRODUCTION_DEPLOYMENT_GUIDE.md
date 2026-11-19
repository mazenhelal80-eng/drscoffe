# DR's Coffee — Production Deployment & Live Verification Guide

**Stack:** Next.js 16 (App Router + Turbopack) + Supabase PostgreSQL  
**Target Environment:** Vercel (Edge CDN + Serverless SSR) + Supabase Managed PostgreSQL  
**Status:** Pre-Deployment Audit Complete — Awaiting Authentication Prerequisite  

---

## 1. Current System Readiness & Audit Status

The DR's Coffee application is fully prepped and verified locally:
- **Build:** Next.js Turbopack production build compiles with 0 errors across all 30 routes.
- **Type Safety:** Full TypeScript database schema types with 0 errors (`pnpm tsc --noEmit`).
- **Linter:** ESLint clean with 0 errors and 0 warnings (`pnpm run lint`).
- **Database Migrations:** 3 verified migrations and seed data in `supabase/migrations/` and `supabase/seed.sql`.
- **Security:** RLS enabled on all 9 tables, execution revoked on stored procedures from anon/public, SHA-256 hashed tracking tokens, and sliding-window rate limiters.
- **Responsive:** Verified across 1440px (Desktop), 768px (Tablet), 390px (Mobile), and 360px (Compact) with 0 horizontal overflow.

---

## 2. Immediate Blockers to Public Live Deployment

Because no remote cloud accounts are currently authenticated on this machine, automated CLI deployment cannot proceed past the authentication boundary:

1. **Vercel CLI Authentication (`Logged out`):**
   - Vercel CLI is installed (`v66.2.0`), but not logged in.
2. **Supabase Remote Project Access (`AccessTokenRequiredError`):**
   - No active session token is present to link a remote Supabase project.
3. **Missing Environment Keys (`.env.local`):**
   - The production Supabase database URL, Anon key, and Service Role key have not yet been populated.

---

## 3. Step-by-Step Resolution Instructions

To complete the real production deployment in minutes:

### Step 1: Set Up / Verify Supabase Production Project
1. Log in to [Supabase Dashboard](https://supabase.com/dashboard) and select (or create) the production project for DR's Coffee.
2. In your local PowerShell terminal inside `c:\Users\mazen\Desktop\drs\drs-coffee-next`:
   ```powershell
   # Authenticate Supabase CLI (opens browser to grant access token)
   pnpm supabase login

   # Link your local migrations to your project (replace <project-ref> with your Project ID)
   pnpm supabase link --project-ref <project-ref>

   # Push the audited migrations
   pnpm supabase db push

   # Seed the 10 verified bean products and 30 variants
   pnpm supabase db execute --file supabase/seed.sql
   ```
3. Copy your project keys from Supabase Dashboard (**Settings -> API**):
   - `Project URL`
   - `anon public` key
   - `service_role secret` key
4. Create `drs-coffee-next/.env.local` (or paste into your production environment):
   ```bash
   NEXT_PUBLIC_SITE_URL=https://drscoffee.eg
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   ```

### Step 2: Deploy to Vercel
In PowerShell inside `c:\Users\mazen\Desktop\drs\drs-coffee-next`:
```powershell
# 1. Log in to Vercel CLI (opens browser to confirm login)
pnpm dlx vercel login

# 2. Link and deploy the project to production
pnpm dlx vercel --prod
```
During the prompt:
- Select your Vercel scope/account.
- Link to existing project or create new (`drs-coffee`).
- Under Project Settings in the Vercel Web Dashboard (or via `vercel env add`), add the 4 environment variables:
  - `NEXT_PUBLIC_SITE_URL`
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`

---

## 4. Live Production Smoke Testing Protocol

Once deployed to the live URL:
1. **Catalog Test:** Navigate to `/shop` and `/shop/caffeine-blend`; confirm all 10 verified bean products and prices render from the live database.
2. **Order Placement Test:**
   - Add a 250g bean item to cart.
   - Go to `/checkout`, enter test details (`01012345678`, test address in Sadat City).
   - Submit order; confirm reception of a genuine `DRS-YYYYMM-XXXX` order number and tracking code.
3. **Live Tracking Test:** Click the tracking link to confirm `/track` loads the order in `pending_review` status.
4. **Branch Admin Operations Test:**
   - Open `/admin/orders`.
   - Confirm delivery fee (e.g. 15 EGP); verify status transitions to `confirmed`.
   - Advance to `preparing` -> `out_for_delivery` -> `delivered` (and collect cash).
5. **Data Cleanup:** In the Supabase Table Editor, delete the test order and its order items safely.
