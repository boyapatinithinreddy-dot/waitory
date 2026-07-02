-- Checkout completeness: tax rate + prep-time settings per location, and
-- the tax/tip/total/prep breakdown + SMS consent on each takeout order.
-- See /Users/nithinboyapati/.claude/plans/noble-seeking-steele.md for the
-- Phase 1 rationale.

alter table locations
  add column tax_rate_percent numeric(5, 2) not null default 13.00,
  add column prep_mode text not null default 'normal'
    check (prep_mode in ('normal', 'busy', 'very_busy')),
  add column default_prep_minutes int not null default 20 check (default_prep_minutes > 0),
  add column busy_prep_minutes int not null default 35 check (busy_prep_minutes > 0),
  add column very_busy_prep_minutes int not null default 50 check (very_busy_prep_minutes > 0);

alter table takeout_orders
  add column tax_cents int not null default 0 check (tax_cents >= 0),
  add column tip_cents int not null default 0 check (tip_cents >= 0),
  -- No default -- every insert must compute this explicitly (see
  -- lib/orders/actions.ts::placeTakeoutOrder), same discipline already
  -- applied to subtotal_cents.
  add column total_cents int check (total_cents >= 0),
  add column prep_minutes_quoted int check (prep_minutes_quoted > 0),
  add column sms_consent boolean not null default false,
  add column sms_consent_text text,
  add column sms_consent_at timestamptz,
  add constraint sms_consent_requires_record check (
    not sms_consent or (sms_consent_text is not null and sms_consent_at is not null)
  );

-- Backfill the existing test orders from earlier sessions so the new
-- columns can become not-null (subtotal-only orders, taken before
-- tax/tip/prep-time existed).
update takeout_orders set total_cents = subtotal_cents, prep_minutes_quoted = 20
where total_cents is null;

alter table takeout_orders
  alter column total_cents set not null,
  alter column prep_minutes_quoted set not null;

alter table sms_messages
  add column takeout_order_id uuid references takeout_orders(id) on delete cascade;

create index sms_messages_takeout_order_id_idx on sms_messages (takeout_order_id);

-- The return row shape is changing (new columns), and Postgres won't let
-- `create or replace` alter a function's OUT-parameter row type -- drop and
-- recreate instead.
drop function if exists public.get_takeout_order_status(uuid);

create function public.get_takeout_order_status(status_token uuid)
returns table (
  guest_name text,
  status public.takeout_order_status,
  subtotal_cents int,
  tax_cents int,
  tip_cents int,
  total_cents int,
  prep_minutes_quoted int,
  placed_at timestamptz,
  items jsonb
)
language sql
security definer
stable
set search_path = ''
as $$
  select
    o.guest_name,
    o.status,
    o.subtotal_cents,
    o.tax_cents,
    o.tip_cents,
    o.total_cents,
    o.prep_minutes_quoted,
    o.placed_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'itemName', oi.item_name,
            'quantity', oi.quantity,
            'unitPriceCents', oi.unit_price_cents
          )
          order by oi.id
        )
        from public.takeout_order_items oi
        where oi.order_id = o.id
      ),
      '[]'::jsonb
    ) as items
  from public.takeout_orders o
  where o.ticket_token = status_token;
$$;

grant execute on function public.get_takeout_order_status(uuid) to anon, authenticated;
