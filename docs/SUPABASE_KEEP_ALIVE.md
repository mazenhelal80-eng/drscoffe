# Doctor's Coffee — Supabase Keep-Alive & Cron Monitoring Guide

This guide documents how to keep the Doctor's Coffee Supabase Free project active using **Vercel Hobby** and a free external scheduler (**cron-job.org**), without paid infrastructure or exposing privileged database keys.

> **Important Note:** This system executes lightweight read-only activity every 6 hours to reduce the likelihood of automatic inactivity pausing on Supabase Free. Supabase Free plan policies are controlled by Supabase and this setup cannot guarantee a project will never pause.

---

## 1. How It Works

- **Endpoint:** `GET /api/health/supabase`
- **Database Permissions:** Uses `NEXT_PUBLIC_SUPABASE_ANON_KEY` (read-only, respects RLS) — never uses `SUPABASE_SERVICE_ROLE_KEY`.
- **Query:** `SELECT id FROM public.products LIMIT 1` (zero data mutation, zero fake rows).
- **Security:** Protected via constant-time comparison against `KEEP_ALIVE_SECRET` (or `CRON_SECRET` for Vercel's daily fallback cron). Never exposes credentials, SQL errors, or PII.

---

## 2. Required Vercel Environment Variables

In **Vercel Dashboard → Project Settings → Environment Variables** (Production):

1. `KEEP_ALIVE_SECRET`
   - Generate a strong random secret locally:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - Add it to Vercel as `KEEP_ALIVE_SECRET` (do **not** prefix with `NEXT_PUBLIC_`).
2. `CRON_SECRET` *(recommended for the daily Vercel Hobby fallback in `vercel.json`)*
   - Generate another strong random hex string and add it as `CRON_SECRET` in Vercel.
   - Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` when invoking `vercel.json` crons.
3. Confirm existing variables remain set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

Redeploy after adding environment variables.

---

## 3. Configure cron-job.org (Every 6 Hours — Free)

1. Sign in to [cron-job.org](https://cron-job.org) and click **Create cronjob**.
2. **Title:** `Doctor's Coffee — Supabase Keep-Alive`
3. **URL:** `https://<your-production-domain>/api/health/supabase`
4. **Execution schedule:**
   - Choose **Custom** / **Every 6 hours** (`0 */6 * * *` — runs at 00:00, 06:00, 12:00, 18:00).
5. **Request method:** `GET` (no request body).
6. **Advanced → Headers:** Add one header:
   - **Key:** `Authorization`
   - **Value:** `Bearer <YOUR_KEEP_ALIVE_SECRET>`
   *(Alternative supported header: `x-keep-alive-secret: <YOUR_KEEP_ALIVE_SECRET>`)*
7. **Timeout:** `15 seconds`.
8. **Notifications:** Enable email alerts when the job fails (so you are notified immediately if Supabase pauses or becomes unreachable).
9. Save and click **Test run** to confirm `HTTP 200`.

---

## 4. Vercel Hobby Daily Fallback Cron

`vercel.json` includes a once-daily fallback cron (`0 3 * * *` — 03:00 UTC), which complies with Vercel Hobby's daily cron limit. It uses `CRON_SECRET` automatically.

---

## 5. Verifying Successful Runs

### Manual check (replace domain and secret):
```bash
curl -i -H "Authorization: Bearer <KEEP_ALIVE_SECRET>" \
  https://<your-production-domain>/api/health/supabase
```

Expected `HTTP 200` response:
```json
{
  "ok": true,
  "status": "healthy",
  "timestamp": "2026-12-09T03:00:00.000Z",
  "durationMs": 142
}
```

### Unauthorized check (must return `HTTP 401`):
```bash
curl -i https://<your-production-domain>/api/health/supabase
```

### Vercel Logs
In **Vercel → Logs**, filter by `supabase_keep_alive` to view structured JSON entries containing `timestamp`, `ok`, `durationMs`, `caller`, and `errorCategory` (never secrets or customer data).

---

## 6. Diagnosing Failures

| HTTP Status | `errorCategory` | Meaning & Action |
|---|---|---|
| `401` | `UNAUTHORIZED` | Missing or mismatched `Authorization` header. Verify `KEEP_ALIVE_SECRET` matches between Vercel and `cron-job.org`. |
| `503` | `MISCONFIGURED_SECRET` | Neither `KEEP_ALIVE_SECRET` nor `CRON_SECRET` is set in Vercel Production env vars. |
| `503` | `DATABASE_NOT_CONFIGURED` | `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` missing in Vercel. |
| `503` | `DATABASE_UNREACHABLE` / `DATABASE_QUERY_ERROR` | Supabase project may be paused, experiencing an outage, or RLS/table changed. Open Supabase Dashboard → check project status and restore if paused. |
| `504` | `DATABASE_TIMEOUT` | Database did not respond within 8 seconds (common during cold wake-up or network outage). Re-test after 1 minute; if persistent, check Supabase Dashboard. |
