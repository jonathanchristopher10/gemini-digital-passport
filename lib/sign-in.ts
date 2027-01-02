/**
 * Finishing a sign-in, shared by Google and test mode: open the card this
 * account has, or make a new one, then go to the tap the guest came from, or to
 * the card (which explains how it works to anyone without a stamp yet).
 */

import { NextResponse } from "next/server";

import type { Lang } from "./i18n.ts";
import { createAttendee, findByGoogleSub } from "./queries.ts";
import { sessionCookie } from "./token.ts";

/** Where to go after signing in. Only a station tap: never another site. */
export function safeNext(value: unknown): string | null {
  return typeof value === "string" && /^\/b\/[0-9a-f]{16}(\?[\w=&%-]{0,200})?$/.test(value) ? value : null;
}

export function shortCookie(name: string, value: string, maxAge: number, path = "/") {
  return {
    name,
    value,
    path,
    maxAge,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const, // Strict would drop it on the way back from Google
  };
}

export async function finishSignIn(origin: string, sub: string, next: string | null, lang: Lang): Promise<NextResponse> {
  const attendee = (await findByGoogleSub(sub)) ?? (await createAttendee({ googleSub: sub, lang }));
  const res = NextResponse.redirect(`${origin}${next ?? `/p/${attendee.token}?welcome=1`}`, 303);
  // Through res.cookies: setting another cookie later drops raw headers.
  res.cookies.set(sessionCookie(attendee.token));
  return res;
}
