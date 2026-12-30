/** Google sends the guest back here with a one-time code. */

import { NextResponse, type NextRequest } from "next/server";

import { accountIdFromCode, type Handshake } from "@/lib/google.ts";
import type { Lang } from "@/lib/i18n.ts";
import { appOrigin } from "@/lib/origin.ts";
import { finishSignIn, shortCookie } from "@/lib/sign-in.ts";
import { unseal } from "@/lib/signed.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const origin = await appOrigin();
  const started = unseal<Handshake & { lang: Lang; next: string | null }>("oauth", req.cookies.get("oauth")?.value);
  const lang = started?.lang ?? "en";

  const back = (problem: "cancelled" | "failed") => {
    const to = new URLSearchParams({ lang, e: problem });
    if (started?.next) to.set("next", started.next);
    return NextResponse.redirect(`${origin}/register?${to}`, 303);
  };
  const done = (res: NextResponse) => {
    res.cookies.set(shortCookie("oauth", "", 0, "/auth/google")); // one use
    return res;
  };

  if (q.get("error")) return done(back("cancelled"));
  const code = q.get("code");
  // The state must match the cookie, or someone else started this sign-in.
  if (!started || !code || q.get("state") !== started.state) return done(back("failed"));

  try {
    const sub = await accountIdFromCode(origin, code, started);
    return done(await finishSignIn(origin, sub, started.next, lang));
  } catch (err) {
    console.error("[google] sign-in failed", err);
    return done(back("failed"));
  }
}
