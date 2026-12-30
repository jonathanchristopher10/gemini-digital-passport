/** Forget the guest on this browser, e.g. to hand a shared phone to someone else. */

import { NextResponse } from "next/server";

import { appOrigin } from "@/lib/origin.ts";
import { shortCookie } from "@/lib/sign-in.ts";
import { PID_COOKIE } from "@/lib/token.ts";

export const runtime = "nodejs";

export async function POST() {
  const res = NextResponse.redirect(`${await appOrigin()}/`, 303);
  res.cookies.set(shortCookie(PID_COOKIE, "", 0));
  return res;
}
