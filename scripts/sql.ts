/**
 * Run a .sql file, or every .sql file in a folder (in name order), against
 * DATABASE_URL. Used for local Docker Postgres; on Supabase the same files
 * are applied as migrations.
 *
 *   node scripts/sql.ts supabase/migrations
 *   node scripts/sql.ts supabase/seed.sql
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

const target = process.argv[2];
const url = process.env.DATABASE_URL;
if (!target || !url) {
  console.error("Usage: DATABASE_URL=... node scripts/sql.ts <file-or-folder>");
  process.exit(1);
}

const files = statSync(target).isDirectory()
  ? readdirSync(target).filter((f) => f.endsWith(".sql")).sort().map((f) => join(target, f))
  : [target];

const sql = postgres(url, { prepare: false, max: 1, onnotice: (n) => console.log(n.message) });
try {
  for (const file of files) {
    await sql.unsafe(readFileSync(file, "utf8"));
    console.log(`ran ${file}`);
  }
} finally {
  await sql.end();
}
