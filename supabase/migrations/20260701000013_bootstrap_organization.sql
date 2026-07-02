-- Atomically creates a brand-new organization, its first location, and the
-- owner's staff_assignments row. Needed because a new user has no
-- staff_assignments yet, so the normal RLS insert policies on
-- organizations/locations/staff_assignments can't be satisfied by the user
-- themselves (see the note at the top of 20260701000010_rls_policies.sql).
--
-- Callable two ways:
--   1. By the service role during the signup server action, passing the
--      newly created auth user's id as p_owner_id.
--   2. By an authenticated user creating an additional organization of
--      their own later, in which case p_owner_id must equal auth.uid().
-- Either way, nobody can bootstrap an org on someone else's behalf.

create or replace function public.bootstrap_organization(
  p_owner_id uuid,
  p_org_name text,
  p_org_slug text,
  p_location_name text,
  p_location_slug text,
  p_location_timezone text
)
returns table (organization_id uuid, location_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org_id uuid;
  v_location_id uuid;
begin
  if auth.role() is distinct from 'service_role' and p_owner_id is distinct from auth.uid() then
    raise exception 'not authorized to bootstrap an organization for another user';
  end if;

  insert into public.organizations (name, slug, timezone_default)
  values (p_org_name, p_org_slug, p_location_timezone)
  returning id into v_org_id;

  insert into public.locations (organization_id, name, slug, timezone)
  values (v_org_id, p_location_name, p_location_slug, p_location_timezone)
  returning id into v_location_id;

  insert into public.staff_assignments (user_id, organization_id, role)
  values (p_owner_id, v_org_id, 'owner');

  return query select v_org_id, v_location_id;
end;
$$;

-- Two separate default grants exist and both must be revoked, or anon can
-- still call this despite the auth.uid() check above being the only
-- remaining barrier:
--   1. Postgres itself grants EXECUTE on every new function to the PUBLIC
--      pseudo-role by default (unlike tables, which have no such default).
--   2. Supabase's platform additionally grants EXECUTE directly to the
--      anon role via ALTER DEFAULT PRIVILEGES on the public schema.
revoke all on function public.bootstrap_organization(uuid, text, text, text, text, text)
  from public;
revoke all on function public.bootstrap_organization(uuid, text, text, text, text, text)
  from anon;
grant execute on function public.bootstrap_organization(uuid, text, text, text, text, text)
  to authenticated, service_role;
