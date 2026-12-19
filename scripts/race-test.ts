/**
 * Double-count tests: fire the same request many times at once and check the
 * database lets exactly the right number through.
 *
 *   1. one stamp x 50 at once            -> 1 visit
 *   2. one prize x 20 at once            -> 1 redemption, stock down by 1
 *   3. 300 guests race for the codes     -> each code to one guest, none twice
 *
 * Creates guests named "race-test-*" and removes them (and gives back stock
 * and codes) at the end. Needs seeded booths, tags and tiers.
 */

import { randomUUID } from "node:crypto";
import postgres from "postgres";

import { newRedeemCode, newToken } from "../lib/token.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
// Local PGlite: DB_MAX_CONNECTIONS=1 runs the same checks one at a time (logic
// only). Real concurrency needs real Postgres (Supabase or Docker).
const sql = postgres(url, { prepare: false, max: Number(process.env.DB_MAX_CONNECTIONS) || 50 });

let failures = 0;
function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${detail}`);
  if (!ok) failures++;
}

async function makeGuest(i: number) {
  const tag = `${i}-${randomUUID().slice(0, 8)}`;
  const [a] = await sql`
    insert into attendees (token, redeem_code, name, phone, email, consent_version, consent_at)
    values (${newToken()}, ${newRedeemCode()}, ${"race-test-" + tag}, ${"+99" + Date.now() + i},
            ${"race-" + tag + "@example.test"}, 'test', now())
    returning id, token`;
  return { id: Number(a.id), token: String(a.token) };
}

async function cleanup() {
  const ids = (await sql`select id from attendees where name like 'race-test-%'`).map((r) => Number(r.id));
  if (ids.length === 0) return;
  await sql`
    update reward_tiers t set stock = t.stock + r.n
    from (select tier_id, count(*)::int as n from redemptions
          where attendee_id = any(${ids}::bigint[]) group by tier_id) r
    where r.tier_id = t.id and t.stock is not null`;
  await sql`delete from redemptions where attendee_id = any(${ids}::bigint[])`;
  await sql`update promo_codes set attendee_id = null, assigned_at = null where attendee_id = any(${ids}::bigint[])`;
  await sql`delete from visits where attendee_id = any(${ids}::bigint[])`;
  await sql`delete from prompt_events where attendee_id = any(${ids}::bigint[])`;
  await sql`delete from events_log where attendee_id = any(${ids}::bigint[])`;
  await sql`delete from attendees where id = any(${ids}::bigint[])`;
}

try {
  await cleanup();
  const tags = await sql`
    select distinct on (booth_id) code, booth_id from tags where status = 'active' order by booth_id, id`;
  const physical = (await sql`select id, stock from reward_tiers where kind = 'physical' order by threshold limit 1`)[0];
  const promo = (await sql`select id from reward_tiers where kind = 'promo_code' limit 1`)[0];

  // 1. Same stamp, 50 times at once.
  const g = await makeGuest(0);
  const results = await Promise.all(
    Array.from({ length: 50 }, () => sql`select app.stamp(${g.token}, ${tags[0].code}) as r`),
  );
  const created = results.filter((r) => r[0].r.status === "created").length;
  const [{ n: visitRows }] = await sql`select count(*)::int as n from visits where attendee_id = ${g.id}`;
  check("same stamp x50", created === 1 && visitRows === 1, `${created} created, ${visitRows} visit row(s)`);

  // 2. Same prize, 20 times at once (stamp a second booth first to qualify).
  await sql`select app.stamp(${g.token}, ${tags[1].code})`;
  const stockBefore = physical.stock === null ? null : Number(physical.stock);
  const prize = await Promise.all(
    Array.from({ length: 20 }, () => sql`select app.redeem(${g.id}, ${physical.id}, 'race') as r`),
  );
  const ok = prize.filter((r) => r[0].r.status === "ok").length;
  const [{ stock: stockAfter }] = await sql`select stock from reward_tiers where id = ${physical.id}`;
  const [{ n: redRows }] = await sql`select count(*)::int as n from redemptions where attendee_id = ${g.id}`;
  check(
    "same prize x20",
    ok === 1 && redRows === 1 && (stockBefore === null || Number(stockAfter) === stockBefore - 1),
    `${ok} ok, ${redRows} redemption row(s), stock ${stockBefore} -> ${stockAfter}`,
  );

  // 3. 300 complete guests race for the promo codes.
  const [{ n: freeCodes }] = await sql`
    select count(*)::int as n from promo_codes where tier_id = ${promo.id} and attendee_id is null`;
  const guests = await Promise.all(Array.from({ length: 300 }, (_, i) => makeGuest(i + 1)));
  const ids = guests.map((x) => x.id);
  await sql`
    insert into visits (attendee_id, booth_id, source)
    select a, b.id, 'manual' from unnest(${ids}::bigint[]) a cross join booths b where b.counts`;
  const claims = await Promise.all(
    guests.map((x) => sql`select app.redeem(${x.id}, ${promo.id}, 'race') as r`),
  );
  const got = claims.filter((r) => r[0].r.status === "ok").length;
  const none = claims.filter((r) => r[0].r.status === "no_codes").length;
  const [{ dupes }] = await sql`
    select count(*)::int as dupes from (
      select attendee_id from promo_codes where attendee_id = any(${ids}::bigint[])
      group by attendee_id having count(*) > 1) d`;
  const expected = Math.min(freeCodes, 300);
  check(
    "300 guests race for codes",
    got === expected && none === 300 - expected && dupes === 0,
    `${freeCodes} free codes, ${got} given, ${none} told "no codes", ${dupes} guests with 2 codes`,
  );
} finally {
  await cleanup();
  await sql.end();
}

console.log(failures === 0 ? "\nAll double-count tests passed." : `\n${failures} test(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
