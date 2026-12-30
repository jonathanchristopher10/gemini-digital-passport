/**
 * Who is this guest? One function, one place.
 * (Pattern borrowed from the earlier prototype.)
 *
 *   1. pid cookie                       -- almost every tap stops here
 *   2. token from localStorage, posted  -- /api/session/restore
 *   3. nothing                          -- /register (sign in with Google)
 *
 * An NFC tap opens the phone's DEFAULT browser, which may not be the one the
 * guest registered in, so rungs 2 and 3 are normal, not errors.
 */

import type { NextRequest } from "next/server";

import { isValidToken, PID_COOKIE, sessionCookieHeader } from "./token.ts";

export function tokenFromCookie(req: NextRequest): string | null {
  const v = req.cookies.get(PID_COOKIE)?.value;
  return isValidToken(v) ? v : null;
}

/** Add the session cookie to a plain Response. Always server-side. */
export function attachSession(res: Response, token: string): Response {
  res.headers.append("set-cookie", sessionCookieHeader(token));
  return res;
}
