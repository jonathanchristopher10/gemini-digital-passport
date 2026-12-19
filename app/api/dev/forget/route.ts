import { NextResponse, type NextRequest } from "next/server";

import { testLoginLinks } from "@/lib/login.ts";
import { PID_COOKIE } from "@/lib/token.ts";

/**
 * Test mode only: forget the guest on this browser and go to registration,
 * so a tester can start again at 0/5. The page clears localStorage first.
 */
export function GET(req: NextRequest) {
  if (!testLoginLinks()) return new NextResponse("Not found", { status: 404 });
  const res = NextResponse.redirect(new URL("/register", req.url), 303);
  res.cookies.set({ name: PID_COOKIE, value: "", path: "/", maxAge: 0 });
  return res;
}
