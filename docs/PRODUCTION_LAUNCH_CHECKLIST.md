# DR's Coffee — Production Launch Checklist

**Project:** DR's Coffee (Next.js 16 + Supabase PostgreSQL Storefront & Branch Operations)  
**Location:** Sadat City, Menofia, Egypt  
**Status:** Ready for Business Owner Review & Production Deployment  
**Date:** November 2026  

---

## 1. Verified Completed Items

### Catalog & Front-of-House
- [x] **10 Verified Bean Products:** Launched exclusively with the 10 verified coffee bean products and 30 weight variants (250g, 500g, 1000g). Drinks are intentionally excluded until physical recipes/pricing are supplied.
- [x] **Verified Pricing & Data Integrity:** All prices (160 to 760 EGP) match the approved legacy catalog; prices are enforced server-side.
- [x] **Arabic-First RTL Design System:** Flawless RTL rendering and typography across desktop (1440px), tablet (768px), and mobile (390px, 360px).
- [x] **Cart & Drawer Operations:** LocalStorage-backed cart with optimistic updates, weight variant selection, steppers, and boundary checks.
- [x] **SEO & Metadata:** Implemented OpenGraph, Twitter card, canonical tags, automated XML sitemap (`/sitemap.xml`), and robots exclusion (`/robots.txt`).

### Security & Privacy
- [x] **Row-Level Security (RLS):** Enabled on all 9 tables (`categories`, `products`, `product_variants`, `customers`, `orders`, `order_items`, `order_status_history`, `admin_roles`, `contact_messages`).
- [x] **Execution Rights Lockdown:** `create_order_v1` and `generate_order_number` revoked from `PUBLIC` and `anon`; accessible only via privileged server `service_role`.
- [x] **Search Path Hijacking Protection:** All stored procedures use `SECURITY DEFINER SET search_path = public, pg_temp`.
- [x] **Cryptographic Order Tracking:** 32-byte URL-safe base64url tracking tokens hashed with SHA-256 before database insertion; constant-time verification (`crypto.timingSafeEqual`) prevents timing leaks.
- [x] **Zero PII Exposure:** Customer phone numbers are masked (`010****5678`) and delivery addresses are shielded on tracking endpoints.
- [x] **Sliding-Window Rate Limiting:** Enforces max 5 orders / 10 min and max 20 tracking queries / min per IP.
- [x] **Zero Client Secret Leaks:** Service-role keys are guarded by `'server-only'` and absent from client bundles.

### Operations & Order Lifecycle
- [x] **Cash on Delivery (COD) Only:** Payment method strictly restricted to COD; no online payment gateways or unapproved fees.
- [x] **Manual Phone-Call Delivery Fee:** Delivery fee remains `NULL` until branch phone confirmation with the customer; total calculated as `subtotal + delivery_fee`.
- [x] **Branch Tablet Interface:** Touch-friendly `/admin/orders` dashboard tailored for 768px branch tablets with quick filters, phone calling shortcuts, and operational modals.
- [x] **Restricted Branch Role:** Branch account can update status, confirm delivery fees, and collect cash, but cannot delete records or alter catalog prices.
- [x] **Complete Audit History:** Every status transition automatically logs previous state, target state, actor ID, and change reason into `order_status_history`.

---

## 2. Items Requiring Business Owner Input

Before promoting to public traffic, the business owner must provide/confirm:

1. **Custom Domain Access:**
   - Target domain (e.g., `drscoffee.eg` or `drscoffee.com`).
   - DNS access to configure `A` / `CNAME` records pointing to the hosting provider (e.g. Vercel).
2. **Branch Tablet Credentials:**
   - Chosen email and strong password for the physical branch tablet account in Sadat City (e.g. `branch-sadat@drscoffee.com`).
3. **Store Manager Account:**
   - Administrator email for store management and pricing updates.
4. **Standard Delivery Fees within Sadat City:**
   - Confirm standard delivery tariff for zones (e.g., 15 EGP for central residential zones, 20 EGP for industrial zone).
5. **Customer Service Phone Numbers:**
   - Confirm the primary WhatsApp / phone number displayed across the header and footer (`01038314642`).

---

## 3. Required Secrets & Configuration

The application requires the following environment variables in `.env.local` (or your host's secure environment settings):

```bash
# Public Variables (Safe for client browsers)
NEXT_PUBLIC_SITE_URL=https://drscoffee.eg
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Server-Only Secrets (NEVER expose to client bundles)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_PROJECT_ID=<your-project-ref>
```

---

## 4. Production Deployment Instructions

### Option A: Vercel (Recommended for Next.js)
1. Push the `drs-coffee-next` repository to GitHub / GitLab.
2. In Vercel, import the project and set root directory to `drs-coffee-next`.
3. Configure Environment Variables in Project Settings (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`).
4. Trigger production deployment.
5. In Domains settings, add your custom domain and configure DNS records.

### Option B: Node.js / Docker Server
1. Build the production bundle:
   ```bash
   pnpm install --frozen-lockfile
   pnpm run build
   ```
2. Start the production server behind a reverse proxy (e.g., Nginx with SSL):
   ```bash
   pnpm run start -- -p 3000
   ```

---

## 5. Database Backup & Disaster Recovery

1. **Automated Daily Backups:**
   - Supabase Pro/Team tiers provide automated daily physical and WAL-level point-in-time recovery (PITR).
2. **Manual Schema & Data Dumps:**
   - Export schema:
     ```powershell
     pnpm supabase db dump --schema public -f backup_schema.sql
     ```
   - Export data:
     ```powershell
     pnpm supabase db dump --data-only -f backup_data.sql
     ```
3. **Recovery Procedure:**
   - In case of catastrophic failure, create a fresh Supabase project and reapply migrations in sequence:
     ```powershell
     pnpm supabase link --project-ref <new-project-ref>
     pnpm supabase db push
     ```

---

## 6. Rollback Procedure

If a critical issue occurs post-launch:
1. **Frontend / Application Rollback:**
   - In Vercel: navigate to **Deployments** -> select the previous stable build -> click **Promote to Production** (instant zero-downtime rollback).
   - In Node.js: redeploy previous release Git commit tag.
2. **Database Rollback:**
   - Since migrations are strictly additive (no destructive drops), database changes remain backward-compatible with earlier application versions.

---

## 7. Final Go / No-Go Recommendation

### Recommendation: **CONDITIONAL GO**

- **Readiness Rating:** **100% Code & Architecture Ready**
- **Condition:** Populate the live Supabase credentials (`.env.local`) and execute `pnpm supabase db push` to the remote project.
- **Publication Gate:** As instructed, public deployment will only occur upon explicit business owner approval.
