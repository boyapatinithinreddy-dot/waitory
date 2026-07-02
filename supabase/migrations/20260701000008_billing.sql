-- Billing (A6): Stripe is the source of truth for pricing and payment state;
-- these tables are a local mirror kept in sync via the Stripe webhook so the
-- app can gate features without calling Stripe on every request.

create table plans (
  -- Internal slug, e.g. 'starter' | 'growth' | 'unlimited'. Stable even if
  -- the Stripe price backing a plan changes.
  id text primary key,
  name text not null,
  stripe_product_id text not null,
  stripe_price_id text not null unique,
  -- Null means unlimited locations on this plan.
  max_locations int check (max_locations is null or max_locations > 0),
  price_monthly_cents int not null check (price_monthly_cents >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One subscription per organization; it covers every location the
-- organization owns rather than billing per-location.
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references organizations(id) on delete cascade,
  plan_id text references plans(id),
  stripe_customer_id text not null unique,
  stripe_subscription_id text unique,
  status subscription_status not null default 'trialing',
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  trial_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_status_idx on subscriptions (status);

create trigger subscriptions_set_updated_at
  before update on subscriptions
  for each row execute function set_updated_at();
