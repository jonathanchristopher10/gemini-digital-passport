/**
 * The steps around signing in, shared by Google and test mode:
 *   known account -> session cookie, then the stamp card (or the tap they made)
 *   new account   -> /register asks for a nickname and consent first
 * Nothing about a new guest is stored until they agree.
 */

import { NextResponse } from "next/server";

import type { Lang } from "./i18n.ts";
import { findByGoogleSub } from "./queries.ts";
import { seal, unseal } from "./signed.ts";
import { sessionCookie } from "./token.ts";

export const PENDING_COOKIE = "signup";
const PENDING_TTL = 30 * 60;

export interface Pending {
  sub: string;
  next: string | null;
}

export const readPending = (value: string | undefined) => unseal<Pending>("signup", value);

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
  const attendee = await findByGoogleSub(sub);
  if (attendee) {
    const res = NextResponse.redirect(`${origin}${next ?? `/p/${attendee.token}`}`, 303);
    // Through res.cookies: setting another cookie later drops raw headers.
    res.cookies.set(sessionCookie(attendee.token));
    return res;
  }
  const res = NextResponse.redirect(`${origin}/register?lang=${lang}`, 303);
  res.cookies.set(shortCookie(PENDING_COOKIE, seal("signup", { sub, next }, PENDING_TTL), PENDING_TTL));
  return res;
}
