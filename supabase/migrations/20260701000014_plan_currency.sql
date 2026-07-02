-- Plans were originally assumed USD-only; the real Stripe products turned
-- out to be priced in CAD. Store currency explicitly rather than assuming,
-- using Stripe's lowercase ISO 4217 convention (e.g. 'usd', 'cad').

alter table plans
  add column currency text not null default 'usd' check (currency = lower(currency));
