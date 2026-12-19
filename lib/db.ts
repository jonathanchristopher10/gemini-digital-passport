/**
 * The one Postgres client. Server-only.
 *
 * Supabase: use the transaction pooler (port 6543). It hands out a real
 * connection per transaction, so prepared statements must be off.
 * Serverless functions each hold a few connections at most.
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
    globalForDb.__sql = postgres(url, {
      prepare: false,
      max: configured > 0 ? configured : process.env.VERCEL ? 3 : 10,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return globalForDb.__sql;
}
