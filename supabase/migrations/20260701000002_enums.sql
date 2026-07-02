-- Enumerated types shared across the schema.

create type staff_role as enum ('owner', 'manager', 'host');

create type waitlist_status as enum (
  'waiting',
  'notified',
  'seated',
  'cancelled',
  'no_show'
);

create type waitlist_event_type as enum (
  'created',
  'notified',
  'seated',
  'cancelled',
  'no_show',
  'updated'
);

create type sms_direction as enum ('outbound', 'inbound');

create type sms_status as enum ('queued', 'sent', 'delivered', 'failed', 'undelivered');

create type subscription_status as enum (
  'trialing',
  'active',
  'past_due',
  'canceled',
  'unpaid',
  'incomplete'
);
