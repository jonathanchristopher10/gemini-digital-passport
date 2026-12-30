-- Guests sign in with Google. We keep only Google's account ID ("sub"): it
-- never changes, and it is not an email address. One passport per account.
-- Email is no longer asked. The column stays (nullable) for older rows.
--
-- Safe to run before deploying: the previous version of the app still works.
alter table attendees add column google_sub text unique;
alter table attendees alter column email drop not null;
