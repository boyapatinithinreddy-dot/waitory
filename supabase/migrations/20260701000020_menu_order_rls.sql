-- RLS for the menu/ordering feature, plus realtime + the anon status RPC.
-- Shapes mirror the waitlist policies in 20260701000010_rls_policies.sql:
-- menu tables are readable by anon (like `plans`), order tables are not
-- (guests write orders through the service role, like waitlist_entries).

-- menu_categories / menu_items / menu_item_ingredients: public menu browse.
alter table menu_categories enable row level security;

create policy menu_categories_select on menu_categories
  for select to authenticated, anon
  using (is_active);

create policy menu_categories_insert on menu_categories
  for insert to authenticated
  with check (private.has_location_role(location_id, array['owner', 'manager']::staff_role[]));

create policy menu_categories_update on menu_categories
  for update to authenticated
  using (private.has_location_role(location_id, array['owner', 'manager']::staff_role[]))
  with check (private.has_location_role(location_id, array['owner', 'manager']::staff_role[]));

create policy menu_categories_delete on menu_categories
  for delete to authenticated
  using (private.has_location_role(location_id, array['owner', 'manager']::staff_role[]));

alter table menu_items enable row level security;

create policy menu_items_select on menu_items
  for select to authenticated, anon
  using (
    is_active
    and exists (select 1 from menu_categories c where c.id = category_id and c.is_active)
  );

create policy menu_items_insert on menu_items
  for insert to authenticated
  with check (
    exists (
      select 1 from menu_categories c
      where c.id = category_id
        and private.has_location_role(c.location_id, array['owner', 'manager']::staff_role[])
    )
  );

create policy menu_items_update on menu_items
  for update to authenticated
  using (
    exists (
      select 1 from menu_categories c
      where c.id = category_id
        and private.has_location_role(c.location_id, array['owner', 'manager']::staff_role[])
    )
  )
  with check (
    exists (
      select 1 from menu_categories c
      where c.id = category_id
        and private.has_location_role(c.location_id, array['owner', 'manager']::staff_role[])
    )
  );

create policy menu_items_delete on menu_items
  for delete to authenticated
  using (
    exists (
      select 1 from menu_categories c
      where c.id = category_id
        and private.has_location_role(c.location_id, array['owner', 'manager']::staff_role[])
    )
  );

alter table menu_item_ingredients enable row level security;

create policy menu_item_ingredients_select on menu_item_ingredients
  for select to authenticated, anon
  using (
    exists (
      select 1 from menu_items i
      join menu_categories c on c.id = i.category_id
      where i.id = menu_item_id and i.is_active and c.is_active
    )
  );

create policy menu_item_ingredients_write on menu_item_ingredients
  for all to authenticated
  using (
    exists (
      select 1 from menu_items i
      join menu_categories c on c.id = i.category_id
      where i.id = menu_item_id
        and private.has_location_role(c.location_id, array['owner', 'manager']::staff_role[])
    )
  )
  with check (
    exists (
      select 1 from menu_items i
      join menu_categories c on c.id = i.category_id
      where i.id = menu_item_id
        and private.has_location_role(c.location_id, array['owner', 'manager']::staff_role[])
    )
  );

-- takeout_orders / takeout_order_items: staff-only read/update. No
-- `authenticated` insert policy -- guest checkout writes through
-- createAdminClient() exactly like joinWaitlist, since guests never have a
-- session (see lib/orders/actions.ts::placeTakeoutOrder).
alter table takeout_orders enable row level security;

create policy takeout_orders_select on takeout_orders
  for select to authenticated
  using (private.has_location_access(location_id));

create policy takeout_orders_update on takeout_orders
  for update to authenticated
  using (private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[]))
  with check (private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[]));

alter table takeout_order_items enable row level security;

create policy takeout_order_items_select on takeout_order_items
  for select to authenticated
  using (
    exists (
      select 1 from takeout_orders o
      where o.id = order_id and private.has_location_access(o.location_id)
    )
  );

-- Realtime: host order queue subscribes to postgres_changes on this table.
-- Safe for the same reason waitlist_entries is (RLS is still enforced per
-- subscriber; anon has no select policy on takeout_orders at all).
alter publication supabase_realtime add table takeout_orders;

-- Public order status lookup for the guest pickup page -- the only anon
-- read path into takeout_orders, returning just what a guest should see.
create or replace function public.get_takeout_order_status(status_token uuid)
returns table (
  guest_name text,
  status public.takeout_order_status,
  subtotal_cents int,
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
