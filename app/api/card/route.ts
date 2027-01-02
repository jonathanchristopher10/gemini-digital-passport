/**
 * How many stamps and prizes this guest has. The card asks every few seconds,
 * only while the guest is showing their QR, so an usher's scan shows up by itself.
 */

import { NextResponse, type NextRequest } from "next/server";

import { tokenFromCookie } from "@/lib/identity.ts";
import { cardCounts } from "@/lib/queries.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = tokenFromCookie(req);
  const counts = token ? await cardCounts(token) : null;
  return NextResponse.json(counts ?? {}, { status: counts ? 200 : 401, headers: { "cache-control": "no-store" } });
}
