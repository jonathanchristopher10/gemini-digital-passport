-- Phone is no longer asked at sign-up: email alone identifies a guest and is
-- how they get back in. The column stays (nullable, still unique when set)
-- in case the client wants it back, e.g. for WhatsApp reminders.
alter table attendees alter column phone drop not null;
