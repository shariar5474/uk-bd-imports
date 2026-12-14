# UK-BD IMPORTS — Deployment & Setup Guide

## 1. Local Installation
```bash
npm install
cp .env.example .env.local
npm run dev
```
If Supabase environment variables in `.env.local` are left empty, the application automatically runs in **Preview Datastore Mode** so you can explore and test all retail, wholesale, bilingual, and admin workflows immediately.

---

## 2. Supabase Database & Storage Setup
1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Run the SQL migrations in order in the Supabase SQL Editor (or via Supabase CLI `supabase db push`):
   - `supabase/migrations/202612130001_initial_schema.sql` (30 tables, indexes, RLS policies, `handle_new_user` trigger, and atomic `create_retail_order` RPC)
   - `supabase/migrations/202612130002_storage_buckets.sql` (6 storage buckets + strict RLS policies including private `payment-proofs`)
3. Optionally seed initial development catalog data:
   - Run `supabase/seed.sql` in the SQL Editor. All demo records carry `is_demo = TRUE`.
4. Copy your Project URL, Publishable (anon) Key, and Service Role Key into `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

---

## 3. Admin Bootstrap Instructions (Production)
1. Register your administrator email through `/signup` (or invite the user in Supabase Auth Dashboard).
2. In the Supabase SQL Editor, promote that verified user ID to `admin` inside `public.user_roles`:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin'
   FROM public.profiles
   WHERE email = 'your-admin@yourdomain.com'
   ON CONFLICT (user_id, role) DO NOTHING;
   ```
3. Sign in at `/admin/login`. Users can never assign themselves admin roles via client requests.

---

## 4. Vercel Production Deployment
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project into [Vercel](https://vercel.com).
3. Add all 4 required environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`) under **Project Settings → Environment Variables**.
4. Configure **Authentication → URL Configuration** in Supabase to include your Vercel production URL (`https://your-domain.vercel.app/auth/callback`).
5. Deploy!

---

## 5. Payment Gateway Integration Guide
Manual verification is built in for **Cash on Delivery**, **bKash**, **Nagad**, and **Rocket** via `src/lib/payments/provider.ts`:
- Mobile wallet payments remain in `pending_verification` until an administrator verifies the TrxID and optional receipt upload inside **Admin → Payments**.
- To integrate official live merchant APIs (bKash Tokenized Checkout, Nagad Merchant API, or SSLCommerz), implement a new `PaymentGatewayAdapter` class inside `src/lib/payments/provider.ts` and add webhook signature verification in `src/app/api/payments/webhook/route.ts`.
