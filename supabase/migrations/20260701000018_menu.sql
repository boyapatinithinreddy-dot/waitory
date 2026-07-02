-- Takeout menu catalog: categories, items, and per-item removable
-- ingredient chips shown in the guest ordering UI. Read publicly (like
-- `plans`) since guests browse the menu with no session; writes are
-- staff-only. See 20260701000020_menu_order_rls.sql for policies.

create table menu_categories (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  hero_image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (location_id, slug)
);

create index menu_categories_location_id_idx on menu_categories (location_id, sort_order);

create trigger menu_categories_set_updated_at
  before update on menu_categories
  for each row execute function set_updated_at();

create table menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references menu_categories(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  price_cents int not null check (price_cents >= 0),
  calorie_min int check (calorie_min is null or calorie_min >= 0),
  calorie_max int check (calorie_max is null or calorie_max >= 0),
  is_vegetarian boolean not null default false,
  is_gluten_friendly boolean not null default false,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calorie_range_order check (
    calorie_min is null or calorie_max is null or calorie_min <= calorie_max
  )
);

create index menu_items_category_id_idx on menu_items (category_id, sort_order);

create trigger menu_items_set_updated_at
  before update on menu_items
  for each row execute function set_updated_at();

-- Removable-ingredient chips shown in the guest customize dialog (e.g.
-- "Ham or sausage", "Homefries"). Curated per item at seed/menu-edit time
-- rather than parsed from the prose description, which is far more
-- reliable than string-matching free text.
create table menu_item_ingredients (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references menu_items(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 120),
  sort_order int not null default 0
);

create index menu_item_ingredients_menu_item_id_idx on menu_item_ingredients (menu_item_id, sort_order);
