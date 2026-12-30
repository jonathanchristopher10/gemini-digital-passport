# Test plan: 5 booths with NTAG 215 tags

> **30 Dec:** the card now has **4 stamps**, prizes at 2, 3 and 4, and tapping a
> stamp shows its booth's location. Read "5" as 4 below; booth prompts are off
> the stamp card for now.

What we build first, and how we test it before buying NTAG 424 DNA cards.

## 1. Goal and scope

- **Goal:** prove the whole guest journey on real phones: register, tap 5
  booths, unlock prompts, claim prizes, and recover a lost passport. Then
  prove the database handles 30k guests.
- **NTAG 215 limit:** a 215 tag holds a **fixed link**. Anyone who copies
  the link can stamp without visiting. This test **does not prove
  anti-cheat**; that comes with the 424 DNA cards.
- **Ready for the upgrade:** all tag checking lives in one file,
  `lib/tags.ts`. Moving to 424 DNA replaces that file and nothing else.

## 2. What we build

### Stack

| Part | Choice | Why |
| --- | --- | --- |
| App | Next.js (App Router, TypeScript) on Vercel, region `sin1` (Singapore) | Same region as the database |
| Database | Supabase Postgres, Singapore | Chosen database |
| DB access | `postgres` (postgres.js), server only, transaction pooler on port 6543, `prepare: false` | Handles many short serverless connections |
| Guest identity | A random token in the passport link, plus a cookie. No Supabase Auth | No login for guests |
| Security | Row-level security on, with no public policies | The browser never talks to the database directly |
| Sign-in | Google | Account creation and getting back in. Set up in DEPLOY.md, step 3 |

### Tables

| Table | Holds | Key rule |
| --- | --- | --- |
| `attendees` | token, Google account ID, language (old name, email and phone columns kept but not asked) | token and Google account ID are unique |
| `booths` | name, order, active?, counts toward the card? | — |
| `tags` | code (in the link), booth, status. Later: 424 UID and last counter | code is unique |
| `visits` | guest, booth, tag, source (nfc/manual/sync), time | **unique (guest, booth)** |
| `reward_tiers` | stamps needed, prize name, type, stock | stock never below 0 |
| `redemptions` | guest, tier, desk, time | **unique (guest, tier)**; stock goes down in the same transaction |
| `promo_codes` | code, tier, guest | a code goes to one guest only |
| `prompts` | booth (empty means the Ultimate bank), language, title, text | — |
| `prompt_events` | guest, prompt, type (view/copy/open), time | **this is the prompt count** |
| `events_log` | anything unusual: double taps, unknown tags, rate-limit hits | — |

Test tiers for 5 booths: **2/5 prize A, 4/5 prize B, 5/5 Gemini Pro code
and the Ultimate Prompt Bank**.

### Pages

| Path | Who | What |
| --- | --- | --- |
| `/register` | guest | Continue with Google. A new account gets a passport; a known one goes back to its own |
| `/p/[token]` | guest | The passport: stamps, unlocked booth prompts, tier progress, prize codes |
| `/b/[code]` | guest | **The stamp page.** Plain HTML, at most 1 or 2 queries |
| `/login/[token]` | guest | Opens the login link and restores the passport |
| `/staff/redeem` | staff | Find a guest, check the passport is open on their phone, give a prize tier |
| `/staff/dashboard` | admin | Live counts, funnel, prompt count, stock, booth switches |

### Borrowed from the prototype

Files in `../gemini-nfc-stamp` to use as references:

| Idea | Reference file |
| --- | --- |
| Rules enforced by unique constraints | `lib/db/schema.pg.sql` |
| Plain HTML stamp page | `app/b/[code]/route.ts` |
| One guest-recognition function (cookie, then browser copy, then Google sign-in) | `lib/identity.ts` |
| Server-set cookie with `SameSite=Lax` (`Strict` breaks NFC taps) | `lib/token.ts` |
| Offline tap queue | `public/sw.js`, `app/api/visits/sync/route.ts` |
| Booth order shuffled per guest | `lib/rules.ts` |
| Signed staff passcode cookie | `lib/staff.ts` |
| Booth switch-off and "drop from card" | `app/staff/dashboard/actions.ts` |

### Avoided

| Prototype problem | What we do instead |
| --- | --- |
| A typed phone number hands over the passport | Only a Google sign-in opens it |
| Rate limit per IP (venue Wi-Fi shares one IP) | No limits by IP |
| One prize per guest | Prize tiers |
| 3 booths hard-coded | Booths come from the database |
| SQLite + Neon dual setup | Supabase only |
| ~7 queries per tap | 1 or 2 |

## 3. Waits for 424 DNA

- Checking the signed tap (the SUN message: decrypt the data, check the
  CMAC, check the counter is new).
- The usher app that scans a guest's QR, for phones without NFC.
- Signed offline sync.
- Separate logins for each usher.

## 4. Supabase setup

1. Create a new project in Singapore (`ap-southeast-1`). **Confirm the cost
   first.**
2. Create the tables with migrations, not by hand.
3. Run Supabase's security and performance advisors, and fix what they
   flag.
4. Seed the 5 booths, 5 tags, 3 tiers and test prompts.
5. Put `DATABASE_URL` (pooler), `SESSION_SECRET`, `STAFF_PASSCODE`,
   `ADMIN_PASSCODE`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `APP_ORIGIN` in Vercel.
6. Keep a reset script that clears guests and stamps but keeps booths and
   tags.

## 5. Tag setup

1. Deploy to a Vercel preview, so we have an **https** address. iOS ignores
   tags with plain http links.
2. Print the 5 booth links from a script.
3. Write each one to a 215 tag with **NFC Tools** (as a URL record). Make
   **one spare per booth**.
4. Test every tag on one iPhone and one Android.
5. **Lock the tags only after the dry run passes.** Locking can't be undone.

## 6. Phones to test

| Phone | Check |
| --- | --- |
| iPhone with Safari as default | Tap the top edge; a banner appears and opens the link |
| iPhone with Chrome as default | Stamp still works, after a Google sign-in if the cookie is missing |
| Android with Chrome | NFC on; opens without a banner |
| Samsung with Samsung Internet | Same as above |
| Android with NFC off | The passport shows how to turn NFC on |
| Phone with no NFC | Staff add the stamp by hand from the dashboard (for the test only) |
| WhatsApp / Instagram in-app browser | The passport link opens and the guest is recognised |

## 7. Scenarios

| # | Do this | Expect |
| --- | --- | --- |
| 1 | Cancel on the Google screen | Back on the sign-in page, with a clear message |
| 2 | Register properly | Passport opens; 0/5 |
| 3 | Tap booth 1 | "Stamp collected", 1/5, booth 1 prompts unlocked |
| 4 | Tap booth 1 again | "Already collected"; still 1/5 |
| 5 | Tap booth 2 in a different browser | Asked to sign in with Google, then stamped; 2/5 |
| 6 | Reach 2/5 | Prize A unlocked |
| 7 | Tap a booth with no signal, then reconnect | Shows "saved"; the stamp appears after reconnecting |
| 8 | Sign in again with the same Google account | Same passport, no second one |
| 9 | Sign out, or clear cookies, then sign in with Google | Same passport with all stamps |
| 10 | View, copy and open prompts | Each shows on the dashboard as prompt count |
| 11 | Give prize A twice to the same guest | The second attempt shows "already claimed" |
| 12 | Reach 5/5 | Gemini Pro code shown, Ultimate Prompt Bank unlocked |
| 13 | Switch booth 3 off | Taps there show "booth not running" |
| 14 | Drop booth 3 from the card | Completion becomes 4 booths for everyone |
| 15 | Check the dashboard | Counts match what we did |

## 8. Database and load test

**Seed:** 30,000 guests, 5 booths, prompts, tiers, and 30,000 promo codes.

**Double-count tests:**

| Test | Expect |
| --- | --- |
| Send the same stamp 50 times at once | Exactly 1 visit row |
| Claim the same prize 20 times at once | 1 redemption; stock down by exactly 1 |
| 1,000 guests race for 500 promo codes | 500 given out, none twice |

**Load test** (k6, run from a machine in or near Singapore):

| Step | Rate | Duration |
| --- | --- | --- |
| Warm-up | 20 taps/s | 2 min |
| Expected peak | 100 taps/s, plus passport loads | 10 min |
| Stress | 200 taps/s | 10 min |
| Soak | 50 taps/s | 30 min |

**Pass:** p95 under 400 ms, errors under 0.1%, zero duplicates, and database
CPU and connections with headroom.

**Results so far** (19 Dec 2026, Supabase test project, Singapore, free plan):

- **Data:** 29,999 fake guests, about 82,000 stamps and 120,000 prompt events
  (`npm run seed:load`). One random token clash was skipped, as designed.
- **Time inside the database, per call** (1,000 calls each, run one after
  another):

  | Query | Time per call |
  | --- | --- |
  | `app.stamp` (one whole tap) | 0.44 ms |
  | `app.progress` (passport page) | 0.53 ms |
  | Find a guest by token | 0.02 ms |
  | Find a guest by phone (prize desk) | 0.09 ms |

  The database won't be the bottleneck at 200 taps/s. The real limits are
  network round trips and the pooler's connections, which only the k6 run
  measures.
- **Double-count tests:** pass on local PGlite, run one at a time, so the
  logic is checked. They still need a run against Supabase to prove
  behaviour under real concurrency.

**k6 results** (fill in after the run):

| Step | p50 | p95 | p99 | Errors | DB CPU | Connections |
| --- | --- | --- | --- | --- | --- | --- |
| 100 taps/s | | | | | | |
| 200 taps/s | | | | | | |

## 9. Done when

- All 15 scenarios pass on every phone in section 6.
- All three double-count tests pass.
- The load test passes at 200 taps/s.
- Then: **order the NTAG 424 DNA cards** and start phase 3.

**Test day needs:** 5 tags plus 5 spares, at least 1 iPhone and 2
Androids, 1 laptop for the dashboard, 2 to 3 people (guests, prize desk,
notes), and a printed copy of the scenario list.
