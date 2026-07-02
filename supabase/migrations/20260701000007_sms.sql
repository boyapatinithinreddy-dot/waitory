-- SMS delivery log: both the compliance record (consent, STOP/HELP replies)
-- and the operational record (delivery status, Twilio errors).

create table sms_messages (
  id uuid primary key default gen_random_uuid(),
  waitlist_entry_id uuid not null references waitlist_entries(id) on delete cascade,
  -- Denormalized so the location's own Twilio number (A7: one number per
  -- location) can be resolved without joining back through waitlist_entries.
  location_id uuid not null references locations(id) on delete cascade,
  direction sms_direction not null,
  twilio_sid text,
  to_number text not null check (to_number ~ '^\+[1-9][0-9]{1,14}$'),
  from_number text not null check (from_number ~ '^\+[1-9][0-9]{1,14}$'),
  body text not null,
  status sms_status not null default 'queued',
  error text,
  created_at timestamptz not null default now()
);

create unique index sms_messages_twilio_sid_uidx on sms_messages (twilio_sid) where twilio_sid is not null;
create index sms_messages_entry_id_idx on sms_messages (waitlist_entry_id);
create index sms_messages_location_id_idx on sms_messages (location_id);
