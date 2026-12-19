# Deploy: Supabase + Vercel

About 20 minutes. You need: the Supabase account that owns the project
`gemini-digital-passport`, and a Vercel account linked to GitHub.

Keep the database password and connection string secret: paste them only
into Vercel and your own `.env.local`, never into chat, docs or code.

## 1. Supabase: get the connection string

The project already has the tables, the 5 booths, 10 tags, prompts and test
prize codes. Nothing to create.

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

## 3. Vercel: import the repo

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository**.
   If the repo isn't listed, click **Adjust GitHub App Permissions** and give
   Vercel access to `gemini-digital-passport` only.
2. Framework: **Next.js** (detected). Leave the build settings as they are.
3. Open **Environment Variables** and add:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the pooler URI from step 1 |
   | `SESSION_SECRET` | a new random value (command below) |
   | `BOOTH_PASSCODE` | passcode for station crew (add a stamp for their station when a tag fails) |
   | `PRIZE_PASSCODE` | a different passcode for prize crew (mark prizes as given) |
   | `ADMIN_PASSCODE` | a third, longer passcode for admins (everything, plus the dashboard) |
   | `EVENT_TZ` | `Asia/Jakarta` (times on staff screens) |
   | `APP_ORIGIN` | `https://gemini-digital-passport.vercel.app` (fix in step 4 if Vercel gives a different address) |
   | `DEFAULT_COUNTRY_CODE` | `62` |

   Make a secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Don't add `DB_MAX_CONNECTIONS` or `SHOW_LOGIN_LINKS` here.
4. Click **Deploy**. When it finishes, copy the address Vercel shows. If it
   differs from `APP_ORIGIN`, change `APP_ORIGIN` under **Settings →
   Environment Variables**, then **Deployments → ⋯ → Redeploy**.

The app runs in Singapore (`sin1`, set in `vercel.json`), next to the
database. You don't need Vercel's Supabase integration: the one connection
string is all the app uses.

## 4. Smoke test on a phone

1. Open the Vercel address on your phone and register.
2. Open `/staff/login` and sign in with the staff passcode.
3. No Resend key yet, so no email is sent. Login and welcome links are
   written to **Vercel → your project → Logs**; search for `[email:dev]`.

**Test mode on the live site:** `SHOW_LOGIN_LINKS` is ignored on Vercel
*production* on purpose. To use it, deploy a branch as a *preview*. Previews
are behind Vercel's login by default, so phones tapping tags would hit a
sign-in page. Only do this if you need test mode on phones; otherwise the
logs in step 3 are enough.

## 5. Write the NFC tags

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

## 6. Real email (when ready)

1. Sign up at [resend.com](https://resend.com) and add a domain you control.
   Add the DNS records it shows, then wait for **Verified**.
2. Create an API key.
3. In Vercel, add `RESEND_API_KEY` and set `EMAIL_FROM`, e.g.
   `HYROX Stamp Challenge <stamps@yourdomain.com>`. Redeploy.

Free plan: 100 emails a day. For the event itself, use Pro ($20 a month,
50,000 emails, no daily cap).

## Every later change

Push to `main` and Vercel deploys it. Database changes go in a new file in
`supabase/migrations/`, applied to Supabase before you push the code that
needs it.
