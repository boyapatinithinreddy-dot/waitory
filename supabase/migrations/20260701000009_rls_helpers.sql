-- Helper functions used inside RLS policies. Kept in a `private` schema
-- (not exposed by PostgREST, unlike `public`) so they can't be called
-- directly as RPC endpoints -- they exist only to be referenced from policy
-- expressions. Each is SECURITY DEFINER so it can read staff_assignments
-- without triggering that table's own RLS recursively, and each pins
-- search_path to '' with fully-qualified identifiers to avoid search-path
-- hijacking, per Postgres's SECURITY DEFINER hardening guidance.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create or replace function private.is_org_member(target_org_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.staff_assignments
    where user_id = auth.uid()
      and organization_id = target_org_id
  );
$$;

create or replace function private.has_org_role(target_org_id uuid, allowed_roles public.staff_role[])
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.staff_assignments
    where user_id = auth.uid()
      and organization_id = target_org_id
      and location_id is null
      and role = any(allowed_roles)
  );
$$;

-- True if the caller has org-wide access OR is directly assigned to this
-- specific location. Used for read access, which any assigned role gets.
create or replace function private.has_location_access(target_location_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_assignments sa
    join public.locations l on l.id = target_location_id
    where sa.user_id = auth.uid()
      and sa.organization_id = l.organization_id
      and (sa.location_id is null or sa.location_id = target_location_id)
  );
$$;

create or replace function private.has_location_role(
  target_location_id uuid,
  allowed_roles public.staff_role[]
)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_assignments sa
    join public.locations l on l.id = target_location_id
    where sa.user_id = auth.uid()
      and sa.organization_id = l.organization_id
      and (sa.location_id is null or sa.location_id = target_location_id)
      and sa.role = any(allowed_roles)
  );
$$;

create or replace function private.shares_organization_with(target_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_assignments a
    join public.staff_assignments b on a.organization_id = b.organization_id
    where a.user_id = auth.uid()
      and b.user_id = target_user_id
  );
$$;

grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.has_org_role(uuid, public.staff_role[]) to authenticated;
grant execute on function private.has_location_access(uuid) to authenticated;
grant execute on function private.has_location_role(uuid, public.staff_role[]) to authenticated;
grant execute on function private.shares_organization_with(uuid) to authenticated;
