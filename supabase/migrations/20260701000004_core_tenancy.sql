-- Core tenancy: organizations (restaurant groups) and their locations.

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  timezone_default text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger organizations_set_updated_at
  before update on organizations
  for each row execute function set_updated_at();

create table locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  address text,
  phone text,
  timezone text not null,
  -- One Twilio number per location (A7): each location sends SMS under its own identity.
  twilio_from_number text check (twilio_from_number ~ '^\+[1-9][0-9]{1,14}$'),
  quoted_wait_settings jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index locations_organization_id_idx on locations (organization_id);

create trigger locations_set_updated_at
  before update on locations
  for each row execute function set_updated_at();
