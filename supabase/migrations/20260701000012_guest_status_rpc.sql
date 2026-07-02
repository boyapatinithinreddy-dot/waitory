-- Public guest status lookup. Lives in `public` (unlike the private.*
-- helpers) specifically so PostgREST exposes it as an RPC endpoint that an
-- unauthenticated guest can call with only their ticket token -- this is
-- the sole read path into waitlist_entries for anon, and it returns only
-- the fields a guest should see.

create or replace function public.get_waitlist_status(status_token uuid)
returns table (
  guest_name text,
  party_size int,
  status public.waitlist_status,
  quoted_wait_minutes int,
  joined_at timestamptz,
  queue_position bigint
)
language sql
security definer
stable
set search_path = ''
as $$
  select
    e.guest_name,
    e.party_size,
    e.status,
    e.quoted_wait_minutes,
    e.joined_at,
    (
      select count(*) + 1
      from public.waitlist_entries e2
      where e2.location_id = e.location_id
        and e2.status = 'waiting'
        and e2.sort_order < e.sort_order
    ) as queue_position
  from public.waitlist_entries e
  where e.ticket_token = status_token;
$$;

-- anon access here is intentional and required (this is the guest read
-- path); stated explicitly rather than relying on Supabase's default
-- privilege grant so intent doesn't depend on platform defaults.
grant execute on function public.get_waitlist_status(uuid) to anon, authenticated;
