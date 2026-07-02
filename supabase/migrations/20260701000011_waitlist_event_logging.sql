-- Every insert/update on waitlist_entries writes its own audit row. This
-- runs as SECURITY DEFINER so it succeeds regardless of the caller's RLS
-- grants on waitlist_events (which denies direct writes to everyone) -- the
-- audit log is populated exclusively through this trigger, never by app code.

create or replace function log_waitlist_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_type public.waitlist_event_type;
begin
  if tg_op = 'INSERT' then
    v_event_type := 'created';
  elsif new.status is distinct from old.status then
    v_event_type := case new.status
      when 'notified' then 'notified'
      when 'seated' then 'seated'
      when 'cancelled' then 'cancelled'
      when 'no_show' then 'no_show'
      else 'updated'
    end;
  else
    v_event_type := 'updated';
  end if;

  insert into public.waitlist_events (waitlist_entry_id, event_type, actor_id, metadata)
  values (
    new.id,
    v_event_type,
    auth.uid(),
    jsonb_build_object(
      'old_status', case when tg_op = 'UPDATE' then old.status else null end,
      'new_status', new.status
    )
  );

  return new;
end;
$$;

create trigger waitlist_entries_log_event
  after insert or update on waitlist_entries
  for each row execute function log_waitlist_event();
