/**
 * What the card asks every few seconds while the guest shows their QR: the
 * current QR, and how many stamps and prizes they have, so an usher's scan
 * shows up by itself.
 */

import { NextResponse, type NextRequest } from "next/server";

import { tokenFromCookie } from "@/lib/identity.ts";
import { liveDigits } from "@/lib/live-code.ts";
import { appOrigin } from "@/lib/origin.ts";
import { qrSvg, staffGuestUrl } from "@/lib/qr.ts";
import { cardCounts } from "@/lib/queries.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const headers = { "cache-control": "no-store" };
  const token = tokenFromCookie(req);
  const card = token ? await cardCounts(token) : null;
  if (!card) return NextResponse.json({}, { status: 401, headers });

  const { digits, left } = liveDigits(card.code);
  // The picture is only sent when the phone doesn't have it yet.
  const svg =
    req.nextUrl.searchParams.get("have") === digits
      ? null
      : await qrSvg(staffGuestUrl(await appOrigin(), card.code, digits));
  return NextResponse.json({ stamps: card.stamps, claimed: card.claimed, digits, left, svg }, { headers });
}
