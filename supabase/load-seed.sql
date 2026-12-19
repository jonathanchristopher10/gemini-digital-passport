-- Load-test data: 30,000 guests with a realistic spread of stamps and prompt
-- events. Run on a TEST database only (npm run seed:load), never on the event
-- database. supabase/reset.sql removes it all.
--
-- Guests are named "load-test-N", phones are +99… (not a real country code)
-- and emails end in @load.test, so they can never reach a real person.
-- Tokens use the app's alphabet, so k6 can tap with them.

do $$
declare
  n_guests constant int := 30000;
begin
  if exists (select 1 from attendees where name like 'load-test-%') then
    raise notice 'load-test guests already exist; skipping';
    return;
  end if;

  insert into attendees (token, redeem_code, name, phone, email, lang, consent_version, consent_at)
  select
    (select string_agg(substr('23456789ABCDEFGHJKMNPQRSTUVWXYZ', 1 + floor(random() * 31)::int, 1), '')
       from generate_series(1, 16) where g > 0),
    (select string_agg(substr('23456789ABCDEFGHJKMNPQRSTUVWXYZ', 1 + floor(random() * 31)::int, 1), '')
       from generate_series(1, 6) where g > 0),
    'load-test-' || g,
    '+99' || lpad(g::text, 9, '0'),
    'guest' || g || '@load.test',
    case when g % 3 = 0 then 'en' else 'id' end,
    'load-test',
    now()
  from generate_series(1, n_guests) g
  on conflict do nothing;   -- a rare random token/code clash just skips that guest

  -- Stamps: each guest visits each booth with a 55% chance (about 2.75 each).
  insert into visits (attendee_id, booth_id, source, created_at)
  select a.id, b.id, 'nfc', now() - random() * interval '8 hours'
  from attendees a cross join booths b
  where a.name like 'load-test-%' and random() < 0.55;

  -- Prompt events: about 4 per guest.
  insert into prompt_events (attendee_id, prompt_id, kind, created_at)
  select a.id, p.id, (array['view', 'copy', 'open'])[1 + floor(random() * 3)::int],
         now() - random() * interval '8 hours'
  from attendees a cross join lateral (
    select id from prompts where a.id > 0 order by random() limit 4
  ) p
  where a.name like 'load-test-%';
end $$;

analyze attendees;
analyze visits;
analyze prompt_events;

select
  (select count(*) from attendees where name like 'load-test-%') as guests,
  (select count(*) from visits) as visits,
  (select count(*) from prompt_events) as prompt_events;
