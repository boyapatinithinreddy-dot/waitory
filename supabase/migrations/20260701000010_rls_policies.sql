-- Row Level Security: default-deny on every table, then narrow grants.
--
-- Two tables intentionally have no INSERT policy for `authenticated`:
--   * organizations  - created by the service role during the signup flow,
--                       before the new user has any staff_assignments row
--                       to satisfy an RLS check (chicken-and-egg).
--   * staff_assignments - a brand-new org's first ("owner") row has the same
--                       problem, so it's also written by the service role
--                       as part of that same signup transaction. Every
--                       subsequent assignment is created by an existing
--                       owner through the authenticated insert policy below.
--
-- Guests never hold a Supabase session, so no table grants anon direct
-- access. The public join/status flows go through the service role
-- (server-side) or the get_waitlist_status() SECURITY DEFINER function.

-- organizations
alter table organizations enable row level security;

create policy organizations_select on organizations
  for select to authenticated
  using (private.is_org_member(id));

create policy organizations_update on organizations
  for update to authenticated
  using (private.has_org_role(id, array['owner']::staff_role[]))
  with check (private.has_org_role(id, array['owner']::staff_role[]));

-- locations
alter table locations enable row level security;

create policy locations_select on locations
  for select to authenticated
  using (private.has_location_access(id));

create policy locations_insert on locations
  for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner']::staff_role[]));

create policy locations_update on locations
  for update to authenticated
  using (private.has_location_role(id, array['owner', 'manager']::staff_role[]))
  with check (private.has_location_role(id, array['owner', 'manager']::staff_role[]));

-- staff_profiles
alter table staff_profiles enable row level security;

create policy staff_profiles_select on staff_profiles
  for select to authenticated
  using (id = auth.uid() or private.shares_organization_with(id));

create policy staff_profiles_update_self on staff_profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- staff_assignments
alter table staff_assignments enable row level security;

create policy staff_assignments_select on staff_assignments
  for select to authenticated
  using (
    user_id = auth.uid()
    or private.has_org_role(organization_id, array['owner', 'manager']::staff_role[])
  );

create policy staff_assignments_insert on staff_assignments
  for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner']::staff_role[]));

create policy staff_assignments_update on staff_assignments
  for update to authenticated
  using (private.has_org_role(organization_id, array['owner']::staff_role[]))
  with check (private.has_org_role(organization_id, array['owner']::staff_role[]));

create policy staff_assignments_delete on staff_assignments
  for delete to authenticated
  using (private.has_org_role(organization_id, array['owner']::staff_role[]));

-- waitlist_entries
alter table waitlist_entries enable row level security;

create policy waitlist_entries_select on waitlist_entries
  for select to authenticated
  using (private.has_location_access(location_id));

create policy waitlist_entries_insert on waitlist_entries
  for insert to authenticated
  with check (
    private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[])
  );

create policy waitlist_entries_update on waitlist_entries
  for update to authenticated
  using (
    private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[])
  )
  with check (
    private.has_location_role(location_id, array['owner', 'manager', 'host']::staff_role[])
  );

create policy waitlist_entries_delete on waitlist_entries
  for delete to authenticated
  using (private.has_location_role(location_id, array['owner', 'manager']::staff_role[]));

-- waitlist_events: immutable audit log, populated only by the
-- log_waitlist_event() SECURITY DEFINER trigger. No insert/update/delete
-- policy is granted to `authenticated` on purpose.
alter table waitlist_events enable row level security;

create policy waitlist_events_select on waitlist_events
  for select to authenticated
  using (
    exists (
      select 1 from waitlist_entries e
      where e.id = waitlist_entry_id
        and private.has_location_access(e.location_id)
    )
  );

-- sms_messages: read-only for staff; all writes happen server-side with the
-- service role (outbound sends, Twilio webhook status updates).
alter table sms_messages enable row level security;

create policy sms_messages_select on sms_messages
  for select to authenticated
  using (private.has_location_access(location_id));

-- plans: public pricing information.
alter table plans enable row level security;

create policy plans_select on plans
  for select to authenticated, anon
  using (is_active);

-- subscriptions: financial data, visible only to org owners; all writes
-- happen server-side via the Stripe webhook handler with the service role.
alter table subscriptions enable row level security;

create policy subscriptions_select on subscriptions
  for select to authenticated
  using (private.has_org_role(organization_id, array['owner']::staff_role[]));
