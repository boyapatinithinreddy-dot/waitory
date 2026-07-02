-- One-off demo-data seed for the Phase 3 sales dashboard -- NOT part of
-- the migration history (schema/functions belong there; fabricated
-- historical transactions do not, same reasoning as the menu catalog
-- living in seed.sql rather than a migration). Backfills ~45 days of
-- realistic completed takeout orders for the Ancaster location so the
-- dashboard has something to chart. Safe to re-run: it deletes any prior
-- run's rows first, identified by the reserved `+15550001###` guest-phone
-- range used only by this script.
--
-- Run with: supabase db query --linked --file supabase/seed-sales-demo.sql
-- (or via psql against the DATABASE_URL).

do $$
declare
  v_location_id uuid;
  v_tax_rate numeric;
  v_timezone text;
  v_item_ids uuid[];
  v_item_names text[];
  v_item_prices int[];
  v_first_names text[] := array['Alex','Jordan','Sam','Taylor','Morgan','Casey','Riley','Jamie','Avery','Quinn','Drew','Reese'];
  v_last_names text[] := array['Nguyen','Patel','Smith','Garcia','Chen','Kim','Brown','Singh','Lopez','Clark'];
  v_day date;
  v_orders_today int;
  v_order_idx int;
  v_num_items int;
  v_item_idx int;
  v_placed_at timestamptz;
  v_ready_at timestamptz;
  v_completed_at timestamptz;
  v_subtotal_cents int;
  v_tax_cents int;
  v_tip_cents int;
  v_total_cents int;
  v_order_id uuid;
  v_dow int;
  v_phone_seq int := 0;
begin
  select id, tax_rate_percent, timezone into v_location_id, v_tax_rate, v_timezone
  from locations where slug = 'restaurent-ancaster';

  if v_location_id is null then
    raise exception 'Ancaster location not found -- update the slug in this script';
  end if;

  -- Real, currently-active items only -- keeps the seeded "top items"
  -- clickable/consistent with today's live menu.
  select array_agg(mi.id), array_agg(mi.name), array_agg(mi.price_cents)
  into v_item_ids, v_item_names, v_item_prices
  from menu_items mi
  join menu_categories mc on mc.id = mi.category_id
  where mc.location_id = v_location_id and mi.is_active and mc.is_active;

  if v_item_ids is null or array_length(v_item_ids, 1) < 5 then
    raise exception 'Not enough active menu items to seed realistic orders';
  end if;

  -- Clear any prior run of this script.
  delete from takeout_orders
  where location_id = v_location_id and guest_phone like '+15550001%';

  for v_day in select generate_series(current_date - 45, current_date - 1, interval '1 day')::date loop
    v_dow := extract(dow from v_day);
    -- Busier Thu/Fri/Sat (4/5/6), quieter Mon-Wed, moderate Sunday.
    v_orders_today := case
      when v_dow in (5, 6) then 18 + floor(random() * 10)::int
      when v_dow = 4 then 14 + floor(random() * 8)::int
      when v_dow = 0 then 10 + floor(random() * 6)::int
      else 6 + floor(random() * 6)::int
    end;

    for v_order_idx in 1..v_orders_today loop
      v_phone_seq := v_phone_seq + 1;
      -- v_day + interval produces a naive timestamp representing local
      -- wall-clock time; `at time zone` interprets it as being in the
      -- location's own zone and returns the correctly-normalized
      -- timestamptz (without this, Postgres would treat "8am" as 8am UTC,
      -- landing seeded orders at roughly 4am-5pm Eastern instead of the
      -- intended business hours).
      v_placed_at := (v_day + make_interval(hours => 8 + floor(random() * 13)::int, mins => floor(random() * 60)::int))
        at time zone v_timezone;
      v_ready_at := v_placed_at + interval '20 minutes';
      v_completed_at := v_ready_at + make_interval(mins => 5 + floor(random() * 15)::int);

      v_num_items := 1 + floor(random() * 4)::int;
      v_subtotal_cents := 0;

      insert into takeout_orders (
        location_id, guest_name, guest_phone, status,
        subtotal_cents, tax_cents, tip_cents, total_cents,
        prep_minutes_quoted, sms_consent, placed_at, ready_at, completed_at
      ) values (
        v_location_id,
        (v_first_names[1 + floor(random() * array_length(v_first_names, 1))::int]
          || ' ' || v_last_names[1 + floor(random() * array_length(v_last_names, 1))::int]),
        '+15550001' || lpad(v_phone_seq::text, 3, '0'),
        'completed',
        0, 0, 0, 0,
        20, false, v_placed_at, v_ready_at, v_completed_at
      ) returning id into v_order_id;

      for v_item_idx in 1..v_num_items loop
        declare
          v_pick int := 1 + floor(random() * array_length(v_item_ids, 1))::int;
          v_qty int := 1 + floor(random() * 2)::int;
        begin
          insert into takeout_order_items (order_id, menu_item_id, item_name, unit_price_cents, quantity)
          values (v_order_id, v_item_ids[v_pick], v_item_names[v_pick], v_item_prices[v_pick], v_qty);

          v_subtotal_cents := v_subtotal_cents + v_item_prices[v_pick] * v_qty;
        end;
      end loop;

      v_tax_cents := round(v_subtotal_cents * v_tax_rate / 100);
      v_tip_cents := round(v_subtotal_cents * (floor(random() * 21)::int) / 100.0);
      v_total_cents := v_subtotal_cents + v_tax_cents + v_tip_cents;

      update takeout_orders
      set subtotal_cents = v_subtotal_cents,
          tax_cents = v_tax_cents,
          tip_cents = v_tip_cents,
          total_cents = v_total_cents
      where id = v_order_id;
    end loop;
  end loop;
end $$;
