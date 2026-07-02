-- The waitlist queue itself, plus an append-only audit trail used for
-- analytics and dispute resolution.

create table waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  guest_name text not null check (char_length(guest_name) between 1 and 120),
  guest_phone text not null check (guest_phone ~ '^\+[1-9][0-9]{1,14}$'),
  party_size int not null check (party_size > 0 and party_size <= 50),
  notes text,
  status waitlist_status not null default 'waiting',
  quoted_wait_minutes int check (quoted_wait_minutes is null or quoted_wait_minutes >= 0),
  -- Drives queue order. Defaults to join time (FIFO) but can be edited by a
  -- host for manual reordering without renumbering every other row.
  sort_order double precision not null default extract(epoch from now()),
  sms_consent boolean not null default false,
  sms_consent_text text,
  sms_consent_at timestamptz,
  ticket_token uuid not null default gen_random_uuid(),
  joined_at timestamptz not null default now(),
  notified_at timestamptz,
  seated_at timestamptz,
  cancelled_at timestamptz,
  -- Set when a host adds a walk-in manually; null when the guest self-joined via QR.
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sms_consent_requires_record check (
    not sms_consent or (sms_consent_text is not null and sms_consent_at is not null)
  )
);

create unique index waitlist_entries_ticket_token_uidx on waitlist_entries (ticket_token);
create index waitlist_entries_queue_idx on waitlist_entries (location_id, status, sort_order);

create trigger waitlist_entries_set_updated_at
  before update on waitlist_entries
  for each row execute function set_updated_at();

create table waitlist_events (
  id uuid primary key default gen_random_uuid(),
  waitlist_entry_id uuid not null references waitlist_entries(id) on delete cascade,
  event_type waitlist_event_type not null,
  -- Null when the event was guest- or system-triggered rather than staff-triggered.
  actor_id uuid references auth.users(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index waitlist_events_entry_id_idx on waitlist_events (waitlist_entry_id);
create index waitlist_events_created_at_idx on waitlist_events (created_at);
