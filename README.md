# Waitory

**One platform. Every guest. Every table. Every order.**

A multi-tenant restaurant customer-experience SaaS platform — waitlists, takeout ordering, a public restaurant landing page, a sales dashboard, a customer CRM, and staff-editable settings, all built on Next.js and Supabase.

## Features

- **Customer waitlist** — guests join via QR code, hosts manage the live queue, guests get SMS updates via Twilio when their table is ready
- **Takeout ordering** — full guest checkout (menu browsing, cart, tax/tip breakdown, prep-time quoting) with order-status SMS
- **Menu management** — staff create/edit categories and items, upload photos, mark items sold out, and schedule category availability by day/time
- **Sales dashboard** — revenue trends with day-level drill-down, top items, peak-hours breakdown, and an org-wide rollup
- **Customer CRM** — a searchable guest directory aggregating waitlist and order history, with staff notes and VIP flags
- **Landing-page CMS + settings** — staff edit business info, tax/prep-time defaults, and public-page branding (hero image, logo, tagline, hours, social links, accent color) without touching code
- **Billing** — Stripe subscriptions with plan tiers per organization
- **Multi-tenancy & RLS** — every table is scoped by organization/location with Postgres Row Level Security; roles are `owner` / `manager` / `host`

## Stack

Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS v4 · shadcn/ui (Base UI) · Supabase (Postgres, Auth, Realtime, Storage, RLS) · Stripe · Twilio · react-hook-form + zod · Recharts · pnpm

## Getting started

```bash
pnpm install
cp .env.example .env.local   # fill in your Supabase/Twilio/Stripe credentials
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Apply the database schema by running the SQL files under `supabase/migrations/` (in order) against your Supabase project, then optionally seed demo data with `supabase/seed.sql` and `supabase/seed-sales-demo.sql`.

## Scripts

- `pnpm dev` — start the dev server
- `pnpm build` / `pnpm start` — production build and start
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm lint` — ESLint
- `pnpm format` — Prettier

## Project structure

- `app/` — routes: public landing/join/order pages, guest status pages, the staff dashboard (`(dashboard)/locations/[locationId]/...`), auth, billing, and API routes (webhooks, cron)
- `components/` — feature components grouped by domain (waitlist, order, menu, sales, customers, settings) plus shared `ui/` primitives
- `lib/` — server actions and business logic per domain, Supabase clients, validation schemas, utilities
- `supabase/migrations/` — the full database schema history (tables, RLS policies, Postgres functions), applied in filename order
- `types/database.types.ts` — hand-maintained types mirroring the schema
