-- Customer CRM: a lightweight per-location profile (notes, VIP flag) keyed
-- by phone number, the identity key every guest-facing flow already uses
-- (waitlist_entries.guest_phone, takeout_orders.guest_phone). Visit counts
-- and spend are NOT duplicated here -- they're aggregated live from those
-- two tables by the functions below, same "aggregate in Postgres, don't
-- maintain redundant running totals" approach as the Phase 3 sales
-- functions.

create table customers (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  phone text not null check (phone ~ '^\+[1-9][0-9]{1,14}$'),
  notes text,
  is_vip boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (location_id, phone)
);

create index customers_location_id_idx on customers (location_id);

create trigger customers_set_updated_at
  before update on customers
  for each row execute function set_updated_at();

alter table customers enable row level security;

-- Notes/VIP-marking is a front-of-house task (same operational reality
-- that already lets hosts manage the waitlist and takeout queue), so all
-- three staff roles can read and write -- no delete policy needed for v1.
create policy customers_select on customers
  for select to authenticated
  using (private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[]));

create policy customers_insert on customers
  for insert to authenticated
  with check (private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[]));

create policy customers_update on customers
  for update to authenticated
  using (private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[]))
  with check (private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[]));

-- One row per distinct phone that has ever joined the waitlist or placed a
-- takeout order at this location. `security invoker` (the default, stated
-- explicitly) means this runs under the caller's own RLS on
-- waitlist_entries/takeout_orders/customers, same safety property as the
-- sales functions.
create or replace function public.get_customer_directory(p_location_id uuid)
returns table (
  phone text,
  name text,
  visit_count bigint,
  order_count bigint,
  total_spent_cents bigint,
  last_seen_at timestamptz,
  notes text,
  is_vip boolean
)
language sql
security invoker
stable
set search_path = ''
as $$
  with waitlist_agg as (
    select
      w.guest_phone as phone,
      (array_agg(w.guest_name order by w.joined_at desc))[1] as name,
      count(*) filter (where w.status = 'seated') as visit_count,
      max(w.joined_at) as last_seen_at
    from public.waitlist_entries w
    where w.location_id = p_location_id
    group by w.guest_phone
  ),
  order_agg as (
    select
      o.guest_phone as phone,
      (array_agg(o.guest_name order by o.placed_at desc))[1] as name,
      count(*) filter (where o.status = 'completed') as order_count,
      coalesce(sum(o.total_cents) filter (where o.status = 'completed'), 0) as total_spent_cents,
      max(o.placed_at) as last_seen_at
    from public.takeout_orders o
    where o.location_id = p_location_id
    group by o.guest_phone
  ),
  combined as (
    select coalesce(w.phone, o.phone) as phone,
      w.name as waitlist_name,
      o.name as order_name,
      coalesce(w.visit_count, 0) as visit_count,
      coalesce(o.order_count, 0) as order_count,
      coalesce(o.total_spent_cents, 0) as total_spent_cents,
      greatest(w.last_seen_at, o.last_seen_at) as last_seen_at,
      w.last_seen_at as waitlist_last_seen_at,
      o.last_seen_at as order_last_seen_at
    from waitlist_agg w
    full outer join order_agg o on o.phone = w.phone
  )
  select
    c.phone,
    -- Whichever source saw this guest more recently wins the display name.
    case
      when c.order_last_seen_at is null then c.waitlist_name
      when c.waitlist_last_seen_at is null then c.order_name
      when c.order_last_seen_at > c.waitlist_last_seen_at then c.order_name
      else c.waitlist_name
    end as name,
    c.visit_count,
    c.order_count,
    c.total_spent_cents,
    c.last_seen_at,
    cust.notes,
    coalesce(cust.is_vip, false) as is_vip
  from combined c
  left join public.customers cust on cust.location_id = p_location_id and cust.phone = c.phone
  order by c.last_seen_at desc;
$$;

grant execute on function public.get_customer_directory(uuid) to authenticated;

-- Unified, time-ordered history feed for one guest's detail view.
create or replace function public.get_customer_history(p_location_id uuid, p_phone text)
returns table (
  kind text,
  occurred_at timestamptz,
  summary text,
  detail_id uuid
)
language sql
security invoker
stable
set search_path = ''
as $$
  select 'waitlist' as kind,
    w.joined_at as occurred_at,
    'Party of ' || w.party_size || ' -- ' || w.status as summary,
    w.id as detail_id
  from public.waitlist_entries w
  where w.location_id = p_location_id and w.guest_phone = p_phone
  union all
  select 'order' as kind,
    o.placed_at as occurred_at,
    (
      select count(*)::text from public.takeout_order_items oi where oi.order_id = o.id
    ) || ' items -- $' || to_char(o.total_cents / 100.0, 'FM999999990.00') || ' -- ' || o.status as summary,
    o.id as detail_id
  from public.takeout_orders o
  where o.location_id = p_location_id and o.guest_phone = p_phone
  order by occurred_at desc;
$$;

grant execute on function public.get_customer_history(uuid, text) to authenticated;
