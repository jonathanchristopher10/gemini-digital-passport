/**
 * Double-count tests: fire the same request many times at once and check the
 * database lets exactly the right number through.
 *
 *   1. one stamp x 50 at once            -> 1 visit
 *   2. one prize x 20 at once            -> 1 redemption, stock down by 1
 *   3. one Claim x 20, then 300 guests   -> 1 barcode each, all different
 *   4. 300 guests race for 200 gifts     -> exactly 200 given, stock ends at 0
 *
 * Creates guests named "race-test-*" and removes them (and gives back stock) at the end. Needs seeded booths, tags and tiers.
 */

import { randomUUID } from "node:crypto";
import postgres from "postgres";

import { newRedeemCode, newToken } from "../lib/token.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
// Local PGlite: DB_MAX_CONNECTIONS=1 runs the same checks one at a time (logic
// only). Real concurrency needs real Postgres (Supabase or Docker).
const sql = postgres(url, { prepare: false, max: Number(process.env.DB_MAX_CONNECTIONS) || 50 });

/** Threshold of the temporary gift: one no real prize uses, and reachable with 4 booths. */
const LIMITED = 3;

let failures = 0;
function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${detail}`);
  if (!ok) failures++;
}

async function makeGuest(i: number) {
  const tag = `${i}-${randomUUID().slice(0, 8)}`;
  const [a] = await sql`
    insert into attendees (token, redeem_code, name, google_sub, consent_version, consent_at)
    values (${newToken()}, ${newRedeemCode()}, ${"race-test-" + tag}, ${"race-test:" + tag},
            'test', now())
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
  await sql`delete from vouchers where attendee_id = any(${ids}::bigint[])`;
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

  // For 3 and 4: 300 complete guests, and a gift with 200 in stock.
  const [{ id: limited }] = await sql`
    insert into reward_tiers (threshold, name, kind, stock) values (${LIMITED}, 'race-test gift', 'physical', 200)
    returning id`;
  const guests = await Promise.all(Array.from({ length: 300 }, (_, i) => makeGuest(i + 1)));
  const ids = guests.map((x) => x.id);
  await sql`
    insert into visits (attendee_id, booth_id, source)
    select a, b.id, 'manual' from unnest(${ids}::bigint[]) a cross join booths b where b.counts`;
  // 3. Claim pressed 20 times at once, then one barcode for each of the 300.
  const same = await Promise.all(Array.from({ length: 20 }, () => sql`select app.voucher(${ids[0]}, ${limited}) as r`));
  const all = await Promise.all(ids.map((id) => sql`select app.voucher(${id}, ${limited}) as r`));
  const one = new Set(same.map((r) => r[0].r.code)).size;
  const many = new Set(all.map((r) => r[0].r.code)).size;
  check("barcodes", one === 1 && many === 300, `${one} for one guest x20, ${many} different for 300 guests`);

  // 4. All 300 redeem it at once.
  const claims = await Promise.all(guests.map((x) => sql`select app.redeem(${x.id}, ${limited}, 'race') as r`));
  const got = claims.filter((r) => r[0].r.status === "ok").length;
  const none = claims.filter((r) => r[0].r.status === "out_of_stock").length;
  const [{ stock: left }] = await sql`select stock from reward_tiers where id = ${limited}`;
  check("300 guests race for 200 gifts", got === 200 && none === 100 && Number(left) === 0, `${got} given, ${none} told "none left", ${left} in stock`);

} finally {
  await cleanup();
  await sql`delete from reward_tiers where name = 'race-test gift'`;
  await sql.end();
}

console.log(failures === 0 ? "\nAll double-count tests passed." : `\n${failures} test(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
