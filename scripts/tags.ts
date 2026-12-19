/**
 * Print the URL to write on each NFC tag (NFC Tools -> Write -> URL).
 * Uses APP_ORIGIN, which must be https for iPhones to open the tag.
 */

import postgres from "postgres";

import { tagUrl } from "../lib/tags.ts";

const url = process.env.DATABASE_URL;
const origin = process.env.APP_ORIGIN ?? "http://localhost:3000";
if (!url) throw new Error("DATABASE_URL is not set");
if (!origin.startsWith("https://")) {
  console.warn(`! APP_ORIGIN is ${origin}. iPhones only open https tag links.\n`);
}

const sql = postgres(url, { prepare: false, max: 1 });
const rows = await sql`
  select t.label, t.code, t.status from tags t join booths b on b.id = t.booth_id
  order by b.sort, t.id`;
for (const r of rows) {
  console.log(`${String(r.label).padEnd(34)} ${tagUrl(origin, String(r.code))}${r.status === "active" ? "" : "  (disabled)"}`);
}
await sql.end();
