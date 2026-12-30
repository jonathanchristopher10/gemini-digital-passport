# Deploy: Supabase + Vercel

About 20 minutes. You need: the Supabase account that owns the project
`gemini-digital-passport`, and a Vercel account linked to GitHub.

Keep the database password and connection string secret: paste them only
into Vercel and your own `.env.local`, never into chat, docs or code.

## 1. Supabase: get the connection string

The project already has the 5 booths, 10 tags, prompts and test prize codes.
It needs `supabase/migrations/20261230000000_google_sign_in.sql` **before** the
Google version is deployed. The older version keeps working after it.

1. Open [supabase.com/dashboard](https://supabase.com/dashboard) and pick
   **gemini-digital-passport**.
2. Click **Connect** (top bar).
3. Choose the **Transaction pooler** (port **6543**) and copy the URI. It
   looks like
   `postgresql://postgres.ohgnbshyqmwzppedcqke:[YOUR-PASSWORD]@aws-…pooler.supabase.com:6543/postgres`.
4. Replace `[YOUR-PASSWORD]` with the database password.
   Forgot it? **Project Settings → Database → Reset database password**.

## 2. Check it from your laptop (recommended)

1. In `.env.local`:
   - Set `DATABASE_URL` to the URI from step 1.
   - Leave `DB_MAX_CONNECTIONS` empty (that setting is for local PGlite only).
2. Run the double-count tests against the real database. All 3 should say
   PASS:
   ```bash
   npm run test:race
   ```
3. **Clear the fake data.** The project still holds 30,000 load-test guests.
   This deletes every guest and stamp, and keeps booths, tags and prompts:
   ```bash
   npm run db:reset
   ```
4. **Load the HYROX content.** Renames the 5 booths to the HYROX stations
   (tag codes stay the same), and swaps in the HYROX prizes and coach's cards:
   ```bash
   npm run db:seed
   ```

To go back to the local database, put the old `DATABASE_URL` and
`DB_MAX_CONNECTIONS=1` back.

## 3. Google sign-in

1. Open [console.cloud.google.com](https://console.cloud.google.com), create a
   project, and go to **Google Auth Platform**.
2. **Branding:** app name, support email, home page, and a privacy policy
   link on the same domain.
3. **Audience:** External, then **Publish app**. Don't leave it in *Testing*.
4. **Data access:** add `openid` only. Nothing else is needed.
5. **Clients → Create client → Web application.** Under *Authorized redirect
   URIs* add exactly:
   - `https://gemini-digital-passport.vercel.app/auth/google/callback`
   - the same path on the event domain, once it exists
   - `http://localhost:3000/auth/google/callback`
6. Keep the client ID and secret for step 4. Never put the secret in chat,
   docs or code.

Without brand verification, Google shows guests the domain instead of the app
name. Start it early: it needs a domain you own (not `vercel.app`).

**Don't delete or replace this Google project during the event.** Create it in
the account that will own it for good.

## 4. Vercel: import the repo

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository**.
   If the repo isn't listed, click **Adjust GitHub App Permissions** and give
   Vercel access to `gemini-digital-passport` only.
2. Framework: **Next.js** (detected). Leave the build settings as they are.
3. Open **Environment Variables** and add:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the pooler URI from step 1 |
   | `GOOGLE_CLIENT_ID` | from step 3 |
   | `GOOGLE_CLIENT_SECRET` | from step 3 |
   | `SESSION_SECRET` | a new random value (command below) |
   | `BOOTH_PASSCODE` | passcode for station crew (add a stamp for their station when a tag fails) |
   | `PRIZE_PASSCODE` | a different passcode for prize crew (mark prizes as given) |
   | `ADMIN_PASSCODE` | a third, longer passcode for admins (everything, plus the dashboard) |
   | `EVENT_TZ` | `Asia/Jakarta` (times on staff screens) |
   | `APP_ORIGIN` | `https://gemini-digital-passport.vercel.app` (fix below if Vercel gives a different address) |
   | `DEFAULT_COUNTRY_CODE` | `62` |

   Make a secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Don't add `DB_MAX_CONNECTIONS` or `TEST_MODE` here.
4. Click **Deploy**. When it finishes, copy the address Vercel shows. If it
   differs from `APP_ORIGIN`, change `APP_ORIGIN` under **Settings →
   Environment Variables**, then **Deployments → ⋯ → Redeploy**.

The app runs in Singapore (`sin1`, set in `vercel.json`), next to the
database. You don't need Vercel's Supabase integration: the one connection
string is all the app uses.

## 5. Smoke test on a phone

1. Open the Vercel address on your phone and sign in with Google.
2. Open `/staff/login` and sign in with the staff passcode.
3. Open the site in another browser and sign in with the same Google account:
   the same card must open.
4. Open the link from an Instagram message: it must ask you to use Safari or
   Chrome.

**Test mode:** `TEST_MODE` is ignored on Vercel *production* on purpose. To
use it, deploy a branch as a *preview* with `TEST_MODE=1` set for Preview
only. Google sign-in doesn't work on preview addresses (Google needs every
address listed), so use "Test sign-in" there. Give previews their own test
database, never the event one.

## 6. Write the NFC tags

1. In `.env.local`, set `APP_ORIGIN` to the Vercel address. Keep
   `DATABASE_URL` pointed at Supabase: the tag codes live in that database,
   and the local database has different ones.
2. Print the links:
   ```bash
   npm run tags
   ```
3. With **NFC Tools**: Write → Add a record → **URL** → paste one link →
   write to a tag. Tag B for each booth is the spare.
4. Tap each tag with one iPhone and one Android. Lock the tags only after the
   dry run passes; locking can't be undone.

## Every later change

Push to `main` and Vercel deploys it. Database changes go in a new file in
`supabase/migrations/`, applied to Supabase before you push the code that
needs it.
