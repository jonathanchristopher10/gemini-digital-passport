/**
 * Local Postgres for development, without Docker: PGlite (Postgres compiled
 * to WebAssembly) behind a Postgres wire-protocol server on port 54329.
 * Data lives in .pglite/ (gitignored).
 *
 * Good for building and clicking through the app. NOT for concurrency or
 * load tests: PGlite runs one query at a time. Run those against Supabase.
 *
 *   npm run db:pglite      (leave it running)
 *   npm run db:migrate && npm run db:seed
 */

import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const db = await PGlite.create({ dataDir: ".pglite" });
const server = new PGLiteSocketServer({ db, port: 54329, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log("PGlite listening on postgres://postgres:postgres@127.0.0.1:54329/postgres");

const stop = async () => {
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
