/**
 * Rung 2: the browser sends the token it kept in localStorage; we set the
 * cookie. Whoever holds a valid token is that guest (bearer model).
 */

import { NextResponse, type NextRequest } from "next/server";

import { attachSession } from "@/lib/identity.ts";
import { findByToken, logEvent, noteDevice } from "@/lib/queries.ts";
import { isValidToken, redactToken } from "@/lib/token.ts";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { pid?: unknown; did?: unknown } | null;
  if (!body || !isValidToken(body.pid)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const attendee = await findByToken(body.pid);
  if (!attendee) return NextResponse.json({ ok: false }, { status: 404 });

  if (typeof body.did === "string" && body.did.length <= 64) {
    if (await noteDevice(attendee.id, body.did)) {
      await logEvent("device-mismatch", { token: redactToken(attendee.token) }, attendee.id);
    }
  }

  const res = NextResponse.json({ ok: true });
  attachSession(res, attendee.token);
  return res;
}
