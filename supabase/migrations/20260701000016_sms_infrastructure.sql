-- SMS opt-out/opt-in tracking, scoped per location since each location has
-- its own Twilio sending identity (A7) -- a STOP reply to one location's
-- number should not silence messages from a different location's number.
create table sms_opt_outs (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  phone_number text not null check (phone_number ~ '^\+[1-9][0-9]{1,14}$'),
  opted_out_at timestamptz not null default now()
);

create unique index sms_opt_outs_location_phone_uidx on sms_opt_outs (location_id, phone_number);

alter table sms_opt_outs enable row level security;

create policy sms_opt_outs_select on sms_opt_outs
  for select to authenticated
  using (private.has_location_access(location_id));

-- Retry bookkeeping for outbound sends. A message becomes eligible for
-- retry when status is failed/undelivered, retry_count is below the cap,
-- and next_retry_at has passed (checked by the retry cron).
alter table sms_messages
  add column retry_count int not null default 0,
  add column next_retry_at timestamptz;

-- Enables Realtime so the host dashboard can show delivery status updates
-- (queued -> sent -> delivered/failed) live, the same way waitlist_entries
-- does. RLS (sms_messages_select) still governs who receives which rows.
alter publication supabase_realtime add table sms_messages;
