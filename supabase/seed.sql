-- HYROX test data: 5 stations, 2 tags each (1 spare), 3 prize tiers,
-- 200 fake promo codes, and a coach's card per station in EN and ID.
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
      ('SkiErg',        '1,000 m',  1),
      ('Sled Push',     '50 m',     2),
      ('Rowing',        '1,000 m',  3),
      ('Farmers Carry', '200 m',    4),
      ('Wall Balls',    '100 reps', 5);

    -- Two tags per station: the one in use and a spare. Codes are random.
    insert into tags (booth_id, code, label)
    select b.id, substr(md5(gen_random_uuid()::text), 1, 16), b.name || ' · ' || t.l
    from booths b cross join (values ('tag A'), ('tag B (spare)')) as t (l);
  else
    update booths b set name = v.name, blurb = v.blurb
    from (values
      (1, 'SkiErg',        '1,000 m'),
      (2, 'Sled Push',     '50 m'),
      (3, 'Rowing',        '1,000 m'),
      (4, 'Farmers Carry', '200 m'),
      (5, 'Wall Balls',    '100 reps')
    ) as v (sort, name, blurb)
    where b.sort = v.sort;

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
      (4, 'HYROX gym towel',              'physical',   150),
      (5, '10% off your next HYROX race', 'promo_code', null);

    -- Fake codes for testing. Replace with real codes before the event.
    insert into promo_codes (tier_id, code)
    select (select id from reward_tiers where kind = 'promo_code'),
           'TEST-RACE-' || lpad(g::text, 4, '0')
    from generate_series(1, 200) g;
  end if;

  -- Coach's cards ------------------------------------------------------------
  -- Each stamp unlocks its station's card: technique, a target, a drill.
  -- The race-day plan (booth_id null) unlocks on a full card.
  -- Placeholders until a coach checks them.
  if exists (select 1 from prompt_events) then
    raise notice 'Cards kept: guests already opened some. Run db:reset first to replace them.';
  else
    delete from prompts;

    insert into prompts (booth_id, lang, title, body, sort)
    select b.id, p.lang, p.title, p.body, p.sort
    from (values
      (1, 'en', 'Technique', 'Drive with your legs and hips first, then pull with your arms. Hinge at the hips, keep your arms long at the top, and finish with your hands by your thighs. Set the damper around 5–7.', 1),
      (1, 'en', 'Your target', 'A solid first-race target is 4:30–5:30 for 1,000 m. Start at a pace you could hold for 10 minutes, not your sprint pace: the run after it hurts more than you think.', 2),
      (1, 'en', 'Train it', '5 × 250 m hard, 1 min rest. Hold the same split every round. Do it once a week for 4 weeks and watch the split drop.', 3),
      (1, 'id', 'Teknik', 'Dorong dulu dengan kaki dan pinggul, baru tarik dengan lengan. Tekuk di pinggul, luruskan lengan di atas, dan akhiri dengan tangan di samping paha. Atur damper sekitar 5–7.', 1),
      (1, 'id', 'Target kamu', 'Target yang bagus untuk race pertama: 4:30–5:30 untuk 1.000 m. Mulai dengan pace yang bisa kamu tahan 10 menit, bukan pace sprint: lari setelahnya lebih berat dari yang kamu kira.', 2),
      (1, 'id', 'Latihan', '5 × 250 m kencang, istirahat 1 menit. Jaga split yang sama di setiap ronde. Lakukan seminggu sekali selama 4 minggu dan lihat split-mu turun.', 3),

      (2, 'en', 'Technique', 'Stay low, arms locked or bent with your hands high on the poles. Take short, fast steps on the balls of your feet. Keep it moving: restarting a stopped sled costs the most energy. Open division: 152 kg men, 102 kg women, sled included.', 1),
      (2, 'en', 'Your target', 'Finish all 4 × 12.5 m lengths without stopping. A steady 2:30–4:00 is a good first-race goal. Slow and never stopping beats sprints with long breaks.', 2),
      (2, 'en', 'Train it', 'Heavy sled or prowler: 6 × 15 m, 90 s rest. No sled? Do 3 × 20 walking lunges plus 3 × 30 s wall sits.', 3),
      (2, 'id', 'Teknik', 'Badan rendah, lengan lurus atau ditekuk dengan tangan tinggi di tiang. Langkah pendek dan cepat dengan ujung kaki. Terus bergerak: mendorong ulang sled yang berhenti paling menguras tenaga. Divisi Open: 152 kg pria, 102 kg wanita, termasuk sled.', 1),
      (2, 'id', 'Target kamu', 'Selesaikan 4 × 12,5 m tanpa berhenti. 2:30–4:00 yang stabil adalah target bagus untuk race pertama. Pelan tapi tidak berhenti lebih baik daripada sprint dengan jeda panjang.', 2),
      (2, 'id', 'Latihan', 'Sled atau prowler berat: 6 × 15 m, istirahat 90 detik. Tidak ada sled? Lakukan 3 × 20 walking lunge plus 3 × 30 detik wall sit.', 3),

      (3, 'en', 'Technique', 'On the drive: legs, then body, then arms. On the way back: arms, body, then legs. Push with your legs, where most of the power comes from. Keep a steady 24–28 strokes a minute.', 1),
      (3, 'en', 'Your target', '4:00–5:00 for 1,000 m is a strong first-race goal. Row at a pace where you can still talk in short sentences.', 2),
      (3, 'en', 'Train it', '4 × 500 m at your target race pace, 90 s rest. Add 1 round each week.', 3),
      (3, 'id', 'Teknik', 'Saat menarik: kaki, lalu badan, lalu lengan. Saat kembali: lengan, badan, lalu kaki. Dorong dengan kaki, sumber sebagian besar tenaga. Jaga ritme stabil 24–28 kayuhan per menit.', 1),
      (3, 'id', 'Target kamu', '4:00–5:00 untuk 1.000 m adalah target kuat untuk race pertama. Mendayunglah di pace yang masih memungkinkanmu bicara dengan kalimat pendek.', 2),
      (3, 'id', 'Latihan', '4 × 500 m di target pace race, istirahat 90 detik. Tambah 1 ronde setiap minggu.', 3),

      (4, 'en', 'Technique', 'Stand tall, shoulders back and down, grip the handles in the middle. Walk with short, quick steps and keep breathing. Open division: 2 × 24 kg men, 2 × 16 kg women.', 1),
      (4, 'en', 'Your target', 'Carry all 200 m without putting the weights down. Grip gives out first for most people, so set the weights down for 5 seconds before your grip fails, not after.', 2),
      (4, 'en', 'Train it', 'Heavy carries: 4 × 50 m, 60 s rest. Finish with 3 × 30 s dead hangs from a pull-up bar to build grip.', 3),
      (4, 'id', 'Teknik', 'Berdiri tegak, bahu ke belakang dan turun, genggam pegangan di tengah. Jalan dengan langkah pendek dan cepat, dan tetap bernapas. Divisi Open: 2 × 24 kg pria, 2 × 16 kg wanita.', 1),
      (4, 'id', 'Target kamu', 'Bawa sejauh 200 m tanpa meletakkan beban. Genggaman biasanya habis duluan, jadi letakkan beban 5 detik sebelum genggamanmu habis, bukan sesudahnya.', 2),
      (4, 'id', 'Latihan', 'Carry berat: 4 × 50 m, istirahat 60 detik. Tutup dengan 3 × 30 detik dead hang di pull-up bar untuk melatih genggaman.', 3),

      (5, 'en', 'Technique', 'Squat below parallel, then drive up and use that power to throw: let your legs do the work, not your arms. Catch the ball high and go straight into the next squat. Open division: 6 kg to 3 m men, 4 kg to 2.7 m women.', 1),
      (5, 'en', 'Your target', 'Plan your sets before you start: 10 sets of 10 with 5-breath breaks is a good first-race plan. Planned breaks beat failed reps.', 2),
      (5, 'en', 'Train it', 'EMOM for 10 min: 12 wall balls at the start of every minute. When that feels easy, go to 15.', 3),
      (5, 'id', 'Teknik', 'Squat sampai di bawah paralel, lalu dorong ke atas dan pakai tenaga itu untuk melempar: biarkan kaki yang bekerja, bukan lengan. Tangkap bola di atas dan langsung masuk ke squat berikutnya. Divisi Open: 6 kg ke 3 m pria, 4 kg ke 2,7 m wanita.', 1),
      (5, 'id', 'Target kamu', 'Rencanakan set sebelum mulai: 10 set × 10 dengan jeda 5 napas adalah rencana bagus untuk race pertama. Jeda yang direncanakan lebih baik daripada repetisi yang gagal.', 2),
      (5, 'id', 'Latihan', 'EMOM 10 menit: 12 wall ball di awal setiap menit. Kalau sudah terasa mudah, naikkan ke 15.', 3)
    ) as p (booth_sort, lang, title, body, sort)
    join booths b on b.sort = p.booth_sort;

    insert into prompts (booth_id, lang, title, body, sort) values
      (null, 'en', 'The race at a glance', '8 × 1 km runs, each followed by a station: SkiErg, Sled Push, Sled Pull, Burpee Broad Jumps, Rowing, Farmers Carry, Sandbag Lunges, Wall Balls. Most of the race is running, so pace the runs, not the stations.', 1),
      (null, 'en', 'Pace the runs', 'Run the first 1 km slower than you want to. Aim for even splits: your last run should be as fast as your first. Know your easy 1 km pace and stick to it.', 2),
      (null, 'en', 'Win the Roxzone', 'The Roxzone is the transition area between the runs and the stations. Walk in fast, get your breath back, and go straight to your lane. First-timers often lose more time here than on the stations.', 3),
      (null, 'en', '4-week starter plan', '3 days a week. Day 1: 5 × 1 km runs, 2 min rest. Day 2: station circuit of 500 m row, 20 wall balls and 50 m carry, 4 rounds. Day 3: 30–40 min easy run. Add 1 round or 5 minutes each week.', 4),
      (null, 'id', 'Gambaran race', '8 × lari 1 km, masing-masing diikuti satu station: SkiErg, Sled Push, Sled Pull, Burpee Broad Jump, Rowing, Farmers Carry, Sandbag Lunge, Wall Ball. Sebagian besar race adalah lari, jadi atur pace larimu, bukan station-nya.', 1),
      (null, 'id', 'Atur pace lari', 'Lari 1 km pertama lebih pelan dari yang kamu mau. Usahakan split yang rata: lari terakhirmu harus secepat lari pertama. Kenali pace santai 1 km-mu dan pegang terus.', 2),
      (null, 'id', 'Kuasai Roxzone', 'Roxzone adalah area transisi antara lari dan station. Masuk dengan jalan cepat, atur napas, dan langsung ke lane-mu. Peserta pertama sering kehilangan lebih banyak waktu di sini daripada di station.', 3),
      (null, 'id', 'Rencana awal 4 minggu', '3 hari seminggu. Hari 1: 5 × lari 1 km, istirahat 2 menit. Hari 2: sirkuit station berisi row 500 m, 20 wall ball dan carry 50 m, 4 ronde. Hari 3: lari santai 30–40 menit. Tambah 1 ronde atau 5 menit setiap minggu.', 4);
  end if;
end;
$$;
