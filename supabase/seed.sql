-- Test data: 4 booths, 2 tags each (1 spare), 3 prize tiers and 200 fake
-- promo codes. A booth's blurb is its location in words; empty shows "coming
-- soon" on the stamp card.
--
-- Safe to run again. On a database that already has booths it renames them
-- in place (by sort order), so tag codes and written NFC tags stay valid.
-- Prizes and cards are only replaced while no guest has used them: run
-- `npm run db:reset` first to clear guests.

do $$
begin
  -- Stations -----------------------------------------------------------------
  if not exists (select 1 from booths) then
    insert into booths (name, blurb, sort) values
      ('Booth 1', null, 1),
      ('Booth 2', null, 2),
      ('Booth 3', null, 3),
      ('Booth 4', null, 4);

    -- Two tags per station: the one in use and a spare. Codes are random.
    insert into tags (booth_id, code, label)
    select b.id, substr(md5(gen_random_uuid()::text), 1, 16), b.name || ' · ' || t.l
    from booths b cross join (values ('tag A'), ('tag B (spare)')) as t (l);
  else
    -- Older databases have 5 booths: the rest are switched off, not deleted,
    -- so their tags and stamps survive.
    -- Clears the old HYROX blurbs once; keeps locations added since.
    update booths set blurb = null where name not like 'Booth %';
    update booths set name = 'Booth ' || sort where sort <= 4;
    update booths set counts = false, is_active = false where sort > 4;

    update tags t
    set label = b.name || case when t.label like '%spare%' then ' · tag B (spare)' else ' · tag A' end
    from booths b where b.id = t.booth_id;
  end if;

  -- Prizes -------------------------------------------------------------------
  if exists (select 1 from redemptions) then
    raise notice 'Prizes kept: some were already given. Run db:reset first to replace them.';
  else
    delete from promo_codes;
    delete from reward_tiers;
    insert into reward_tiers (threshold, name, kind, stock) values
      (2, 'HYROX sweatband',              'physical',   300),
      (3, 'HYROX gym towel',              'physical',   150),
      (4, '10% off your next HYROX race', 'promo_code', null);

    -- Fake codes for testing. Replace with real codes before the event.
    insert into promo_codes (tier_id, code)
    select (select id from reward_tiers where kind = 'promo_code'),
           'TEST-RACE-' || lpad(g::text, 4, '0')
    from generate_series(1, 200) g;
  end if;
end;
$$;
