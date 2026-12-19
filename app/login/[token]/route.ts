/**
 * Email login link: single use, 15 minutes.
 *
 * GET only shows a button; POST uses up the link. Email security scanners
 * open links automatically, and a GET that consumed the link would burn it
 * before the guest ever clicked.
 */

import { NextResponse, type NextRequest } from "next/server";

import { htmlResponse, renderBadge, renderPage } from "@/lib/html.ts";
import { attachSession } from "@/lib/identity.ts";
import { consumeLoginLink } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const isSecret = (v: unknown): v is string => typeof v === "string" && /^[0-9A-Z]{32}$/.test(v);

export async function GET(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!isSecret(token)) return htmlResponse(renderPage({ title: "Invalid link", tone: "stop", body: "<h1>Invalid link</h1>" }), 404);

  return htmlResponse(
    renderPage({
      title: "Open your stamp card",
      tone: "ok",
      body: `${renderBadge("star")}
<h1>Open your stamp card</h1>
<div class="rule"></div>
<p class="sub">Buka kartu stempelmu</p>
<form method="post" style="width:100%"><button class="btn" type="submit">Open my card · Buka kartu</button></form>`,
    }),
  );
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const passportToken = isSecret(token) ? await consumeLoginLink(token) : null;

  if (!passportToken) {
    return NextResponse.redirect(new URL("/recover?expired=1", req.url), 303);
  }
  const res = NextResponse.redirect(new URL(`/p/${passportToken}`, req.url), 303);
  attachSession(res, passportToken);
  return res;
}
