# Digital Passport

Guests fill a paw with 4 stamps by tapping their phone on an usher's NFC card
at each booth. They sign in with Google; there's no app to install. Tapping a
zone of the paw shows where its booth is (a sample map for now). Rewards unlock
at 1 stamp (prompt collection), 2 (free FnB) and 4 (merchandise). It must handle
**20,000 to 30,000 guests**.

Every guest has **one QR code**, tied to their Google account. Crew scan it on
`/staff`; the job the crew member signed in for decides what it does (add a
booth's stamp, or hand over one prize). The QR changes every 30 seconds
(`lib/live-code.ts`), so a screenshot stops working; crew can type the code and
4 digits under it instead. Only admins can open a guest without the live digits.

The look comes from the client's Claude Design file: colours and sizes are in
`app/globals.css`, booth colours in `lib/booth-colors.ts`, wording (English and
Indonesian) in `lib/i18n.ts`. Booth names, locations and prizes are data:
`supabase/seed.sql`.

Still placeholders: the Gemini lockup on the sign-in page, the venue map, the
prompts, and the prize stock.

## Who uses what

| Who | Where | What they can do |
| --- | --- | --- |
| Guest | `/` → `/p/<token>` | Collect stamps, find booths, see and claim rewards, show their QR |
| Booth crew | `/staff` (`BOOTH_PASSCODE` + their booth) | Scan a guest's QR to add **their own booth's** stamp, when a phone has no NFC |
| Prize crew | `/staff` (`PRIZE_PASSCODE` + their prize) | Scan a guest's QR, then confirm **their own prize** (once per guest) |
| Admin | `/staff/dashboard` (`ADMIN_PASSCODE`) | Live numbers, booth and prize switches, stock, and any stamp or prize for any guest |

## Run it locally

Needs Node 22 or newer.

```bash
npm install
cp .env.example .env.local     # then set SESSION_SECRET and the passcodes
npm run db:pglite              # local Postgres on port 54329; leave it running
npm run db:migrate             # fresh database only
npm run db:seed
npm run tags                   # prints the 10 tag links
npm run dev                    # http://localhost:3000
```

- **Staff:** `/staff/login` with `BOOTH_PASSCODE`, `PRIZE_PASSCODE` or
  `ADMIN_PASSCODE` (see "Who uses what").
- **Google sign-in:** needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
  ([DEPLOY.md](DEPLOY.md), step 3). Test mode works without them.
- **Test mode** (`TEST_MODE=1`):
  - `/register` also shows "Test sign-in". The same name opens the same card;
    a new name is a new guest at 0/4.
  - Works on a Vercel preview too. Vercel production ignores it, but still
    never set it there.
- **Local database:** PGlite is Postgres compiled to WebAssembly, so it needs
  no Docker. Keep `DB_MAX_CONNECTIONS=1` with it. Docker works too
  (`npm run db:local`); then leave that setting empty.
- **Supabase:** paste the "Transaction pooler" string (port 6543) into
  `DATABASE_URL` and leave `DB_MAX_CONNECTIONS` empty.
- **Checks:**
  - `npm run test:race` runs the double-count tests.
  - `npm run seed:load` adds 30k fake guests. Test databases only.
  - `npm run db:reset` clears every guest and stamp, and keeps booths and tags.
  - `npm run db:seed` is safe to re-run: it renames booths in place (tag
    codes stay valid) and replaces prizes and cards while no guest has used
    them.

## Documents

| File | What it's for |
| --- | --- |
| [README.md](README.md) | This page: the proposal plan |
| [TEST-PLAN-NTAG215.md](TEST-PLAN-NTAG215.md) | What to build and how to test it with 5 NTAG 215 tags |
| [DEPLOY.md](DEPLOY.md) | Step by step: connect Supabase and Vercel, write the NFC tags |
| [GEMINI-PROMPT-GROWTH.md](GEMINI-PROMPT-GROWTH.md) | Ideas for the client to grow Gemini prompt count, scored by impact and effort |

The competitor's proposal PDF is in `reference/`. That folder is gitignored
and never goes to GitHub.

---

## 1. The competitor's proposal (Askara Live, v1.1, 17 Dec 2026)

| Area | What they offer |
| --- | --- |
| Journey | Scan the event QR, register, the passport opens, the usher taps an NFC card after each activity, and the Prompt Bank unlocks at 100% |
| Anti-cheat | NTAG 424 DNA cards make a new signed link on every tap, so copied links don't work |
| Phone without NFC | The usher scans a QR on the guest's passport |
| Lost login | A login link by email; the help desk can add missed stamps |
| Reward | One reward, only at 100%: a Prompt Bank on the site, a PDF by email, or the site plus a gift |
| Staff tools | Usher app, card management, live dashboard, help desk, reports |
| Timeline | 4 weeks |

Their NFC hardware and floor operations are solid. Where they are weak is
where we win.

## 2. Their gaps and our plus points

| # | Their gap | Our answer |
| --- | --- | --- |
| G1 | All or nothing: no reward until the last stamp, so most guests leave with nothing | **Tiered rewards**, e.g. 3/10 gets prize A, 7/10 gets prize B, 10/10 gets 7 days of Gemini Pro and the Ultimate Prompt Bank |
| G2 | One generic prompt library at the end | **A prompt set for each booth**, unlocked by its stamp and matched to that booth's demo. The **Ultimate Prompt Bank** at 10/10. Each prompt has Copy and Open in Gemini buttons |
| G3 | No plan for scale; load testing is one line | We **load-test at 30k guests before pitching** and show the numbers |
| G4 | Weak signal: "event Wi-Fi recommended" | **Offline taps**: the stamp is saved on the phone and syncs once signal returns |
| G5 | Guests have to log in by email | **One tap with Google**. The browser remembers the guest, and the same button opens the card on any phone |
| G6 | No design for handing out prizes | The database allows **one prize per tier per guest**, and staff see "already claimed" |
| G7 | No tracking of prize stock | **Live stock per tier**, and a switch to close a tier that runs out |
| G8 | No plan for Gemini Pro codes | **A code pool**: each guest gets at most one code, given out safely under load |
| G9 | Queues at busy booths | Each guest's booth list comes in a different order, which spreads the crowd. Next step: a "least busy booths" hint |
| G10 | Reports are just counts | A **funnel**: where guests drop off, the order they visit booths, and **prompts opened per guest** |
| G11 | Personal data covered in one line | A required consent checkbox under UU PDP (Law 27/2022), few fields, first name only on screen, and data deleted after the event |
| G12 | Language not mentioned | **Bahasa Indonesia and English** on every guest screen |

## 3. Lessons from the earlier prototype

A friend built a 3-booth stamp rally (`gemini-nfc-stamp`). We start fresh
but keep what worked.

**Keep:**
- The database enforces the rules: one stamp per booth, one prize per tier.
  Retries can't double-count.
- The stamp page is plain HTML with no JavaScript framework, so it's fast on a
  bad network.
- One function recognises the guest: the cookie first, then a copy kept in
  the browser, then signing in with Google.
- Taps made offline are queued, and booths can be switched off from the
  dashboard.
- Each guest's booth order is shuffled.
- Staff log in with a passcode, signed into a cookie.

**Rules for our build** (each from a problem the prototype had):

| # | Rule |
| --- | --- |
| C1 | Tag checking lives in one module, so moving from NTAG 215 (static link) to 424 DNA (signed link) changes only that module |
| C2 | The QR fallback must not be a copy of the booth link. With 424 DNA, the usher scans the guest's QR instead |
| C3 | Stamps synced from an offline phone must be verified by the server. With 424 DNA, the phone queues the signed tap data |
| C4 | Never hand over a passport because someone typed a phone number. Only a Google sign-in opens it |
| C5 | Never rate-limit by IP. On venue Wi-Fi thousands of phones share one IP |
| C6 | Rewards come in tiers. A prize can be claimed once per tier, not once per guest |
| C7 | The Prompt Bank is built in from day one, and every view, copy and open is counted |
| C8 | The number of booths is a setting, never hard-coded |
| C9 | Explicit consent checkbox at registration, saved with the time it was ticked. **Removed for now (30 Dec); decide before the event** |
| C10 | At most 1 or 2 database round trips per tap |
| C11 | Each visit and prize records which booth or desk gave it |

## 4. How it works

```
Guest phone --tap NFC tag--> /b/<code>  (check tag -> add stamp -> unlock prompts)
Passport /p/<token>: stamps, booth prompts, tier progress, Ultimate Prompt Bank
Prize desk: find guest -> check the card is open on their phone -> give the prize (once per tier)
Dashboard: live counts, funnel, prompt count, stock, booth switches
Supabase Postgres (Singapore): constraints enforce every rule
```

**Stack:** Next.js on Vercel (Singapore), Supabase Postgres (Singapore), and
Google for sign-in. We store Google's account ID, never the email,
name or photo.

**Tables:** `attendees`, `booths`, `tags`, `visits`, `reward_tiers`,
`redemptions`, `promo_codes`, `prompts`, `prompt_events`, `events_log`. Details are in [TEST-PLAN-NTAG215.md](TEST-PLAN-NTAG215.md).

## 5. Phases

| Phase | What | Size |
| --- | --- | --- |
| 1 | Build the core app for the NTAG 215 test (5 booths) | ~1.5 weeks |
| 2 | Floor test with real phones, plus the 30k load test | ~3 days |
| 3 | Upgrade to NTAG 424 DNA: signed tap check, usher QR app, signed offline sync | ~1 week |
| 4 | Prompt-growth features chosen from [GEMINI-PROMPT-GROWTH.md](GEMINI-PROMPT-GROWTH.md) | depends on what's picked |
| 5 | UAT and a full dry run with the real cards | ~2 days |

## 6. Scale: 20,000 to 30,000 guests

The data is small: about 300k stamps, well under 1 GB. The risks are
connection limits, slow round trips and double-counting under heavy traffic.
Peaks are planned at **100 taps per second**. Targets: p95 response under
400 ms, errors under 0.1%, and zero duplicate stamps, prizes or codes. The
test steps are in [TEST-PLAN-NTAG215.md](TEST-PLAN-NTAG215.md).

## 7. Open questions

Already decided: the database is Supabase, the first test uses 5 booths, and
guests sign in with Google (30 Dec).

| # | Question |
| --- | --- |
| 1 | Event date, venue, and how many days? |
| 2 | How many booths at the real event: 10? Is every booth a stamp? |
| 3 | How many guests in the busiest hour? |
| 4 | What are the tiers and prizes (e.g. 3/10, 7/10, 10/10)? |
| 5 | Will Google supply single-use Gemini Pro codes, and how many? |
| 6 | Where are prizes collected: one desk, or each booth? |
| 7 | Who writes the prompts, and in which languages? |
| 8 | Can "Open in Gemini" pre-fill the prompt? It needs checking on the web and in the app. The fallback is copy, then open |
| 9 | Who buys and programs the 424 DNA cards? How many ushers per booth? |
| 10 | Is there event Wi-Fi? How good is mobile signal at the venue? |
| 11 | What happens to guests with no Google account, or who refuse to use it? |
| 12 | Who owns the guest data, and when is it deleted? |
| 13 | Which domain will the event use? Google sign-in is registered to it |
