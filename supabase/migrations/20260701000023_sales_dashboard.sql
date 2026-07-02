-- Sales dashboard aggregation functions. All are `security invoker` (the
-- default, stated explicitly) so they run under the *caller's* RLS, not a
-- superuser's -- a staff member can never pull another location's numbers
-- through these even if a page-level role check were bypassed. Revenue
-- figures only ever count `status = 'completed'` orders; cancelled orders
-- are reported as a separate count so the UI can show a cancellation rate
-- without conflating it with revenue.

create or replace function public.get_sales_daily_summary(
  p_location_id uuid,
  p_start_date date,
  p_end_date date,
  p_timezone text
)
returns table (
  day date,
  order_count bigint,
  cancelled_count bigint,
  gross_revenue_cents bigint,
  tax_cents bigint,
  tip_cents bigint
)
language sql
security invoker
stable
set search_path = ''
as $$
  select
    (o.placed_at at time zone p_timezone)::date as day,
    count(*) filter (where o.status = 'completed') as order_count,
    count(*) filter (where o.status = 'cancelled') as cancelled_count,
    coalesce(sum(o.total_cents) filter (where o.status = 'completed'), 0) as gross_revenue_cents,
    coalesce(sum(o.tax_cents) filter (where o.status = 'completed'), 0) as tax_cents,
    coalesce(sum(o.tip_cents) filter (where o.status = 'completed'), 0) as tip_cents
  from public.takeout_orders o
  where o.location_id = p_location_id
    and (o.placed_at at time zone p_timezone)::date between p_start_date and p_end_date
    and o.status in ('completed', 'cancelled')
  group by 1
  order by 1;
$$;

grant execute on function public.get_sales_daily_summary(uuid, date, date, text) to authenticated;

create or replace function public.get_sales_top_items(
  p_location_id uuid,
  p_start_date date,
  p_end_date date,
  p_timezone text,
  p_limit int default 10
)
returns table (
  item_name text,
  quantity_sold bigint,
  revenue_cents bigint
)
language sql
security invoker
stable
set search_path = ''
as $$
  select
    oi.item_name,
    sum(oi.quantity) as quantity_sold,
    sum(oi.quantity * oi.unit_price_cents) as revenue_cents
  from public.takeout_order_items oi
  join public.takeout_orders o on o.id = oi.order_id
  where o.location_id = p_location_id
    and o.status = 'completed'
    and (o.placed_at at time zone p_timezone)::date between p_start_date and p_end_date
  group by oi.item_name
  order by revenue_cents desc
  limit p_limit;
$$;

grant execute on function public.get_sales_top_items(uuid, date, date, text, int) to authenticated;

create or replace function public.get_sales_hourly_breakdown(
  p_location_id uuid,
  p_start_date date,
  p_end_date date,
  p_timezone text
)
returns table (
  hour_of_day int,
  order_count bigint,
  revenue_cents bigint
)
language sql
security invoker
stable
set search_path = ''
as $$
  select
    extract(hour from o.placed_at at time zone p_timezone)::int as hour_of_day,
    count(*) as order_count,
    sum(o.total_cents) as revenue_cents
  from public.takeout_orders o
  where o.location_id = p_location_id
    and o.status = 'completed'
    and (o.placed_at at time zone p_timezone)::date between p_start_date and p_end_date
  group by 1
  order by 1;
$$;

grant execute on function public.get_sales_hourly_breakdown(uuid, date, date, text) to authenticated;

-- Org-wide rollup for the dashboard home KPI strip. Joins through
-- `locations` rather than taking a location list from the caller, so RLS
-- on `locations`/`takeout_orders` (both scoped via
-- `private.has_location_access`) naturally limits this to locations the
-- caller can actually see -- no separate authorization check needed here.
create or replace function public.get_org_sales_summary(
  p_organization_id uuid,
  p_start_date date,
  p_end_date date,
  p_timezone text
)
returns table (
  gross_revenue_cents bigint,
  order_count bigint
)
language sql
security invoker
stable
set search_path = ''
as $$
  select
    coalesce(sum(o.total_cents), 0) as gross_revenue_cents,
    count(*) as order_count
  from public.takeout_orders o
  join public.locations l on l.id = o.location_id
  where l.organization_id = p_organization_id
    and o.status = 'completed'
    and (o.placed_at at time zone p_timezone)::date between p_start_date and p_end_date;
$$;

grant execute on function public.get_org_sales_summary(uuid, date, date, text) to authenticated;
