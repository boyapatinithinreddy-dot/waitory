-- Guest takeout orders, placed anonymously (like waitlist_entries) and
-- tracked by staff through pickup.

create type takeout_order_status as enum (
  'pending',
  'preparing',
  'ready',
  'completed',
  'cancelled'
);

create table takeout_orders (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  guest_name text not null check (char_length(guest_name) between 1 and 120),
  guest_phone text not null check (guest_phone ~ '^\+[1-9][0-9]{1,14}$'),
  status takeout_order_status not null default 'pending',
  -- Snapshot total, computed server-side from menu_items.price_cents at
  -- order time -- never trust a client-submitted price. See
  -- lib/orders/actions.ts::placeTakeoutOrder.
  subtotal_cents int not null check (subtotal_cents >= 0),
  notes text,
  ticket_token uuid not null default gen_random_uuid(),
  placed_at timestamptz not null default now(),
  ready_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index takeout_orders_ticket_token_uidx on takeout_orders (ticket_token);
create index takeout_orders_queue_idx on takeout_orders (location_id, status, placed_at);

create trigger takeout_orders_set_updated_at
  before update on takeout_orders
  for each row execute function set_updated_at();

create table takeout_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references takeout_orders(id) on delete cascade,
  -- Kept for analytics/reference; set null (not cascaded) if the menu item
  -- is later removed so historical orders stay intact.
  menu_item_id uuid references menu_items(id) on delete set null,
  -- Name/price are snapshotted at order time so a later menu price change
  -- never rewrites the price a guest actually paid.
  item_name text not null,
  unit_price_cents int not null check (unit_price_cents >= 0),
  quantity int not null check (quantity > 0 and quantity <= 20),
  removed_ingredient_labels text[] not null default '{}',
  special_note text
);

create index takeout_order_items_order_id_idx on takeout_order_items (order_id);
