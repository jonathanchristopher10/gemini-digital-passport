-- Guests sign in with Google. We keep only Google's account ID ("sub"): it
-- never changes, and it is not an email address. One passport per account.
-- Email and name are no longer asked. The columns stay (nullable) for older rows.
--
-- Safe to run before deploying: the previous version of the app still works.
alter table attendees add column google_sub text unique;
alter table attendees alter column email drop not null;
alter table attendees alter column name drop not null;

-- Sign-in has no consent tick for now. These stay empty rather than claim a
-- consent nobody gave; fill them again when the tick comes back.
alter table attendees alter column consent_version drop not null;
alter table attendees alter column consent_at drop not null;
