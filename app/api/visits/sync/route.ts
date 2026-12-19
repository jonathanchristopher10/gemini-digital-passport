/**
 * Offline taps, sent by public/sw.js once the phone has signal again.
 *
 * NTAG 215 note: the queued item is just the tag code, so this trusts the
 * phone, same as the fixed tag link itself. With NTAG 424 DNA the queue will
 * carry the signed tap data and be verified here.
 */

import { NextResponse, type NextRequest } from "next/server";

import { tokenFromCookie } from "@/lib/identity.ts";
import { logEvent, stamp } from "@/lib/queries.ts";
import { isValidTagCode } from "@/lib/tags.ts";

export const runtime = "nodejs";

const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  const token = tokenFromCookie(req);
  if (!token) return NextResponse.json({ ok: false }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { items?: unknown } | null;
  const items = body?.items;
  if (!Array.isArray(items) || items.length > 20) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  let created = 0;
  let attendeeId: number | null = null;
  const now = Date.now();

  for (const raw of items as { code?: unknown; at?: unknown }[]) {
    if (!isValidTagCode(raw.code)) continue;
    // Booth hours are checked at the time of the tap, clamped to sane values.
    const at = typeof raw.at === "string" ? Date.parse(raw.at) : NaN;
    const when = Number.isNaN(at) || at > now || at < now - MAX_AGE_MS ? now : at;

    const r = await stamp(token, raw.code, "sync", new Date(when));
    if (r.status === "unknown_attendee") {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
    attendeeId = r.attendee?.id ?? attendeeId;
    if (r.status === "created") created++;
  }

  await logEvent("offline-sync", { submitted: items.length, created }, attendeeId);
  return NextResponse.json({ ok: true, created });
}
