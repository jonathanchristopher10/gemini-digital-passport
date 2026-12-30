/** Start signing in: remember where they were going, then hand over to Google. */

import { NextResponse, type NextRequest } from "next/server";

import { authUrl, newHandshake } from "@/lib/google.ts";
import { isLang } from "@/lib/i18n.ts";
import { appOrigin } from "@/lib/origin.ts";
import { safeNext, shortCookie } from "@/lib/sign-in.ts";
import { seal } from "@/lib/signed.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TTL = 10 * 60;

export async function GET(req: NextRequest) {
  const langRaw = req.nextUrl.searchParams.get("lang");
  const lang = isLang(langRaw) ? langRaw : "en";
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const origin = await appOrigin();

  // The tick box is required in the page; this is for anyone who skips it.
  if (req.nextUrl.searchParams.get("consent") !== "yes") {
    const to = new URLSearchParams({ lang, e: "consent", ...(next ? { next } : {}) });
    return NextResponse.redirect(`${origin}/register?${to}`, 303);
  }

  try {
    const handshake = newHandshake();
    const res = NextResponse.redirect(authUrl(origin, handshake, lang), 303);
    res.cookies.set(shortCookie("oauth", seal("oauth", { ...handshake, lang, next }, TTL), TTL, "/auth/google"));
    return res;
  } catch (err) {
    console.error("[google] could not start sign-in", err);
    return NextResponse.redirect(`${origin}/register?lang=${lang}&e=failed`, 303);
  }
}
