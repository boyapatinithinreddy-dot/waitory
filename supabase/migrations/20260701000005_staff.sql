-- Staff identity and role-based access assignments.

create table staff_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

-- Auto-create a staff_profiles row whenever a new Supabase Auth user is created.
create or replace function handle_new_staff_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.staff_profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_staff_user();

-- staff_assignments grants a user a role within an organization, optionally
-- scoped to a single location. location_id = null means the grant applies
-- org-wide (used for owners, and for managers who oversee every location).
create table staff_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  location_id uuid references locations(id) on delete cascade,
  role staff_role not null,
  created_at timestamptz not null default now(),
  constraint owner_is_org_wide check (role <> 'owner' or location_id is null),
  constraint host_is_location_scoped check (role <> 'host' or location_id is not null)
);

-- A user can only hold one role per (organization, location) scope.
create unique index staff_assignments_org_wide_uidx
  on staff_assignments (user_id, organization_id)
  where location_id is null;

create unique index staff_assignments_location_uidx
  on staff_assignments (user_id, organization_id, location_id)
  where location_id is not null;

create index staff_assignments_location_id_idx on staff_assignments (location_id);
