-- Supabase only broadcasts postgres_changes for tables explicitly added to
-- the supabase_realtime publication. This is safe to enable broadly here
-- because Realtime still enforces the table's RLS policies per subscriber
-- -- a host only receives change events for rows they could already SELECT
-- (their own location(s)), and anon receives none (no anon select policy
-- exists on waitlist_entries).
alter publication supabase_realtime add table waitlist_entries;
