-- Test data: 4 booths, 2 tags each (1 spare), and 3 prizes. A booth's blurb is
-- its location in words; empty shows "Location to be confirmed".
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
      ('Studio Niat', null, 1),
      ('Dapur Niat',  null, 2),
      ('Warkop Niat', null, 3),
      ('Teras Niat',  'Near The Misoa Story', 4);

    -- Two tags per station: the one in use and a spare. Codes are random.
    insert into tags (booth_id, code, label)
    select b.id, substr(md5(gen_random_uuid()::text), 1, 16), b.name || ' · ' || t.l
    from booths b cross join (values ('tag A'), ('tag B (spare)')) as t (l);
  else
    -- Older databases have 5 booths: the rest are switched off, not deleted,
    -- so their tags and stamps survive.
    -- Clears the old HYROX blurbs once; keeps locations added since.
    update booths set blurb = null where name not like 'Booth %' and name not like '% Niat';
    update booths b set name = n.name, blurb = coalesce(b.blurb, n.place)
    from (values (1, 'Studio Niat', null), (2, 'Dapur Niat', null), (3, 'Warkop Niat', null),
                 (4, 'Teras Niat', 'Near The Misoa Story')) as n (sort, name, place)
    where b.sort = n.sort;
    update booths set counts = false, is_active = false where sort > 4;

    update tags t
    set label = b.name || case when t.label like '%spare%' then ' · tag B (spare)' else ' · tag A' end
    from booths b where b.id = t.booth_id;
  end if;

  -- Prizes -------------------------------------------------------------------
  if exists (select 1 from redemptions) then
    raise notice 'Prizes kept: some were already claimed. Run db:reset first to replace them.';
  else
    delete from promo_codes;
    delete from reward_tiers;
    -- Stock numbers are placeholders: set the real quota before the event.
    insert into reward_tiers (threshold, name, kind, stock, note) values
      (1, 'Gemini Prompt Collection',   'prompt_bank', null, null),
      (2, 'Free FnB',                   'physical',    300,  'FnB opens at 16.00 WIB.'),
      (4, 'Gemini Special Merchandise', 'physical',    150,  null);
  end if;
end;
$$;
