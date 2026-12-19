/**
 * Prompt count: the passport reports each prompt view, copy and
 * "open in Gemini" here (via navigator.sendBeacon, so it survives the page
 * switching to Gemini).
 */

import { NextResponse, type NextRequest } from "next/server";

import { tokenFromCookie } from "@/lib/identity.ts";
import { findByToken, logPromptEvent } from "@/lib/queries.ts";

export const runtime = "nodejs";

const KINDS = new Set(["view", "copy", "open"]);

export async function POST(req: NextRequest) {
  const token = tokenFromCookie(req);
  if (!token) return new NextResponse(null, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { promptId?: unknown; kind?: unknown }
    | null;
  const promptId = Number(body?.promptId);
  const kind = String(body?.kind);
  if (!Number.isInteger(promptId) || promptId <= 0 || !KINDS.has(kind)) {
    return new NextResponse(null, { status: 400 });
  }

  const attendee = await findByToken(token);
  if (!attendee) return new NextResponse(null, { status: 401 });

  await logPromptEvent(attendee.id, promptId, kind as "view" | "copy" | "open");
  return new NextResponse(null, { status: 204 });
}
