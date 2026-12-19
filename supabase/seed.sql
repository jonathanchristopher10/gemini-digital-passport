-- Test data for the NTAG 215 floor test: 5 booths, 2 tags each (1 spare),
-- 3 prize tiers, 200 fake promo codes, and sample prompts in EN and ID.
-- Safe to run once; does nothing if booths already exist.

do $$
begin
  if exists (select 1 from booths) then
    raise notice 'Seed skipped: booths already exist.';
    return;
  end if;

  insert into booths (name, blurb, sort) values
    ('Plan with Gemini',   'Trips, days and to-do lists, planned in seconds.', 1),
    ('Create with Gemini', 'Images, captions and ideas from a single prompt.', 2),
    ('Learn with Gemini',  'Any topic, explained your way.',                   3),
    ('Work with Gemini',   'Emails, notes and reports, done faster.',          4),
    ('Grow with Gemini',   'Help for small businesses (UMKM).',                5);

  -- Two tags per booth: the one in use and a spare. Codes are random.
  insert into tags (booth_id, code, label)
  select b.id, substr(md5(gen_random_uuid()::text), 1, 16), b.name || ' · ' || t.l
  from booths b cross join (values ('tag A'), ('tag B (spare)')) as t (l);

  insert into reward_tiers (threshold, name, kind, stock) values
    (2, 'Prize A',                     'physical',   300),
    (4, 'Prize B',                     'physical',   150),
    (5, 'Gemini Pro for 7 days',       'promo_code', null);

  -- Fake codes for testing. Replace with Google's real codes before the event.
  insert into promo_codes (tier_id, code)
  select (select id from reward_tiers where kind = 'promo_code'),
         'TEST-PRO-' || lpad(g::text, 4, '0')
  from generate_series(1, 200) g;
end;
$$;

-- Sample prompts. Placeholders until the client's prompts are approved.
insert into prompts (booth_id, lang, title, body, sort)
select b.id, p.lang, p.title, p.body, p.sort
from (values
  (1, 'en', 'Weekend in Bandung', 'Plan a 2-day weekend in Bandung for two friends on a budget of Rp 1.5 million. Include food, one nature spot and how to get around.', 1),
  (1, 'en', 'Tame my to-do list', 'Here is my to-do list for this week: [paste list]. Sort it by urgency, and tell me what I can drop or delegate.', 2),
  (1, 'en', 'Pack for the trip', 'Make a packing list for 3 days in Bali in the rainy season. Group it by bag.', 3),
  (1, 'id', 'Akhir pekan di Bandung', 'Rencanakan akhir pekan 2 hari di Bandung untuk dua orang teman dengan budget Rp 1,5 juta. Sertakan kuliner, satu tempat wisata alam, dan cara berkeliling.', 1),
  (1, 'id', 'Rapikan daftar tugas', 'Ini daftar tugas saya minggu ini: [tempel daftar]. Urutkan berdasarkan yang paling mendesak, dan beri tahu mana yang bisa saya lewati atau delegasikan.', 2),
  (1, 'id', 'Daftar bawaan liburan', 'Buatkan daftar barang bawaan untuk 3 hari di Bali saat musim hujan. Kelompokkan per tas.', 3),

  (2, 'en', 'Me, as a poster', 'Create an image of a retro travel poster of Jakarta at sunset, in bold flat colours.', 1),
  (2, 'en', 'Caption it', 'Write 5 short Instagram captions for a photo of my morning coffee. Make one funny and one poetic.', 2),
  (2, 'en', 'Story starter', 'Give me 3 opening lines for a short story set in a night market in Yogyakarta.', 3),
  (2, 'id', 'Poster versi saya', 'Buat gambar poster wisata gaya retro tentang Jakarta saat matahari terbenam, dengan warna-warna flat yang berani.', 1),
  (2, 'id', 'Bikin caption', 'Tulis 5 caption Instagram singkat untuk foto kopi pagi saya. Satu yang lucu dan satu yang puitis.', 2),
  (2, 'id', 'Awal cerita', 'Beri saya 3 kalimat pembuka untuk cerita pendek berlatar pasar malam di Yogyakarta.', 3),

  (3, 'en', 'Explain it like I am 12', 'Explain how AI models like Gemini learn, as if I am 12 years old. Use one everyday example.', 1),
  (3, 'en', 'Quiz me', 'Quiz me with 5 multiple-choice questions on Indonesian history. Tell me the answers after I reply.', 2),
  (3, 'en', '30-day study plan', 'Make a 30-day plan to learn basic Japanese in 20 minutes a day.', 3),
  (3, 'id', 'Jelaskan untuk anak 12 tahun', 'Jelaskan cara model AI seperti Gemini belajar, seolah-olah saya berumur 12 tahun. Pakai satu contoh sehari-hari.', 1),
  (3, 'id', 'Kuis saya', 'Beri saya kuis 5 soal pilihan ganda tentang sejarah Indonesia. Beri tahu jawabannya setelah saya menjawab.', 2),
  (3, 'id', 'Rencana belajar 30 hari', 'Buat rencana 30 hari untuk belajar bahasa Jepang dasar, 20 menit per hari.', 3),

  (4, 'en', 'Polite but firm email', 'Write a polite but firm email to a client whose payment is 2 weeks late. Keep it under 120 words.', 1),
  (4, 'en', 'Meeting to actions', 'Turn these meeting notes into a list of action items with owners and deadlines: [paste notes].', 2),
  (4, 'en', 'Slide outline', 'Outline a 6-slide presentation on why our team should adopt AI tools, with one key message per slide.', 3),
  (4, 'id', 'Email sopan tapi tegas', 'Tulis email yang sopan tapi tegas kepada klien yang pembayarannya terlambat 2 minggu. Maksimal 120 kata.', 1),
  (4, 'id', 'Notulen jadi tindakan', 'Ubah catatan rapat ini menjadi daftar tindakan lengkap dengan penanggung jawab dan tenggat waktu: [tempel catatan].', 2),
  (4, 'id', 'Kerangka presentasi', 'Buat kerangka presentasi 6 slide tentang mengapa tim kami perlu memakai alat AI, satu pesan utama per slide.', 3),

  (5, 'en', 'Price my product', 'I sell homemade sambal in 150 g jars. Ingredients cost Rp 12,000 per jar. Suggest a price and explain why.', 1),
  (5, 'en', 'Reply to customers', 'Write 5 friendly WhatsApp replies for common customer questions at my small coffee shop.', 2),
  (5, 'en', 'Product description', 'Write a short, catchy marketplace description for a batik tote bag, in 3 sentences.', 3),
  (5, 'id', 'Tentukan harga produk', 'Saya menjual sambal rumahan dalam toples 150 g. Biaya bahan Rp 12.000 per toples. Sarankan harga jual dan jelaskan alasannya.', 1),
  (5, 'id', 'Balas pelanggan', 'Tulis 5 balasan WhatsApp yang ramah untuk pertanyaan pelanggan yang sering muncul di kedai kopi kecil saya.', 2),
  (5, 'id', 'Deskripsi produk', 'Tulis deskripsi produk marketplace yang singkat dan menarik untuk tas tote batik, dalam 3 kalimat.', 3)
) as p (booth_sort, lang, title, body, sort)
join booths b on b.sort = p.booth_sort
where not exists (select 1 from prompts);

-- The Ultimate Prompt Bank (booth_id null): multi-step prompts.
insert into prompts (booth_id, lang, title, body, sort)
select null, p.lang, p.title, p.body, p.sort
from (values
  ('en', 'Launch plan in one chat', 'I want to start selling [product] online. Step 1: ask me 5 questions about my business. Step 2: write a 4-week launch plan. Step 3: draft my first 3 social posts.', 1),
  ('en', 'Research, then decide', 'Research the pros and cons of buying vs leasing a motorbike in Jakarta. Then give me a recommendation for someone who rides 30 km a day.', 2),
  ('en', 'Learn anything in a week', 'Be my tutor for [topic] for 7 days. Each day give me one lesson, one exercise and one question to check I understood.', 3),
  ('id', 'Rencana peluncuran dalam satu chat', 'Saya ingin mulai menjual [produk] secara online. Langkah 1: ajukan 5 pertanyaan tentang bisnis saya. Langkah 2: buat rencana peluncuran 4 minggu. Langkah 3: tulis 3 postingan media sosial pertama saya.', 1),
  ('id', 'Riset dulu, baru putuskan', 'Riset kelebihan dan kekurangan membeli vs menyewa motor di Jakarta. Lalu beri rekomendasi untuk orang yang berkendara 30 km per hari.', 2),
  ('id', 'Belajar apa saja dalam seminggu', 'Jadilah tutor saya untuk [topik] selama 7 hari. Setiap hari beri satu pelajaran, satu latihan, dan satu pertanyaan untuk mengecek pemahaman saya.', 3)
) as p (lang, title, body, sort)
where not exists (select 1 from prompts where booth_id is null);
