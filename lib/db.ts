/**
 * The one Postgres client. Server-only.
 *
 * Supabase: use the transaction pooler (port 6543). It hands out a real
 * connection per transaction, so prepared statements must be off.
 * Serverless functions each hold a few connections at most.
 *
 * max_pipeline: 1 sends one query at a time per connection. Supabase's
 * pooler (Supavisor, transaction mode) stalls when postgres.js pipelines
 * several queries on one connection, so pages hung until Vercel's timeout.
 *
 * DB_MAX_CONNECTIONS=1 for local PGlite: its server mixes up queries sent
 * in parallel over several connections.
 */

import postgres from "postgres";

const globalForDb = globalThis as unknown as { __sql?: postgres.Sql };

export function db(): postgres.Sql {
  if (!globalForDb.__sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const configured = Number(process.env.DB_MAX_CONNECTIONS);
    const options: postgres.Options<{}> & { max_pipeline: number } = {
      prepare: false,
      max_pipeline: 1, // supported by postgres.js, missing from its types
      max: configured > 0 ? configured : process.env.VERCEL ? 3 : 10,
      idle_timeout: 20,
      connect_timeout: 10,
    };
    globalForDb.__sql = postgres(url, options);
  }
  return globalForDb.__sql;
}
