-- Inbound STOP/START/HELP replies are tied to a phone number and a
-- location (via the Twilio number they replied to), not necessarily to one
-- specific waitlist_entries row -- a guest might reply days after being
-- seated, or with no waitlist history at all. The insert path still
-- attempts a best-effort match to the guest's most recent entry, but the
-- column can no longer require one.
alter table sms_messages alter column waitlist_entry_id drop not null;
