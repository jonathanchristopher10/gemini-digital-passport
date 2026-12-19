/**
 * THE STAMP PAGE: where every NFC tap lands. Plain HTML, one database call.
 *
 * Outcomes:
 *   created / duplicate        -> progress screen
 *   tag or booth unavailable   -> clear message
 *   no cookie                  -> tiny page that restores from localStorage
 *   no cookie, no localStorage -> /recover
 */

import { NextResponse, type NextRequest } from "next/server";

import { escapeHtml, htmlResponse, renderPage, SPARKLE_SVG } from "@/lib/html.ts";
import { tokenFromCookie } from "@/lib/identity.ts";
import { t, type Lang } from "@/lib/i18n.ts";
import { stamp, type StampResult } from "@/lib/queries.ts";
import { isValidTagCode } from "@/lib/tags.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;

  if (!isValidTagCode(code)) return htmlResponse(unknownTagPage(), 404);

  const token = tokenFromCookie(req);
  if (!token) return noSessionResponse(req, code);

  const result = await stamp(token, code);

  switch (result.status) {
    case "unknown_attendee":
      // Stale cookie (e.g. database reset). Treat like no cookie.
      return noSessionResponse(req, code);
    case "unknown_tag":
      return htmlResponse(unknownTagPage(), 404);
    case "created":
    case "duplicate":
      return htmlResponse(progressPage(result, token));
    default:
      return htmlResponse(unavailablePage(result));
  }
}

function noSessionResponse(req: NextRequest, code: string): Response {
  // r=1 means we already tried restoring once; stop looping and recover.
  if (req.nextUrl.searchParams.get("r") === "1") {
    return NextResponse.redirect(
      new URL(`/recover?next=${encodeURIComponent(`/b/${code}`)}`, req.url),
    );
  }
  return htmlResponse(restorePage(code));
}

// --- pages -----------------------------------------------------------------

function progressPage(r: StampResult, token: string): string {
  const lang: Lang = r.attendee?.lang ?? "en";
  const created = r.status === "created";
  const p = r.progress ?? { done: 0, total: 0, remaining: [] };
  const complete = p.total > 0 && p.done >= p.total;
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
  const id = lang === "id";

  const title = created
    ? id ? "Stempel didapat!" : "Stamp collected!"
    : id ? "Sudah punya stempel ini" : "Already collected";
  const unlocked = created
    ? id ? "Prompt Gemini baru terbuka di paspormu." : "New Gemini prompts are unlocked in your passport."
    : id ? "Tidak ada yang salah: booth ini sudah tercatat." : "Nothing went wrong: this booth was counted earlier.";
  const button = created
    ? id ? "Lihat prompt Gemini-nya" : "See its Gemini prompts"
    : t(lang).openPassport;

  return renderPage({
    lang,
    title,
    tone: created ? "ok" : "warn",
    body: `
<div class="badge">${SPARKLE_SVG}</div>
<h1>${title}</h1>
<p class="booth">${escapeHtml(r.booth?.name ?? "")}</p>
<div style="width:100%">
  <p class="tally">${p.done}<span>/</span>${p.total}</p>
  <p class="label">${escapeHtml(t(lang).stamps)}</p>
  <div class="bar" style="margin-top:12px"><i style="width:${pct}%"></i></div>
</div>
<p class="sub">${complete ? escapeHtml(t(lang).allDone) + " " : ""}${unlocked}</p>
<a class="btn" href="/p/${encodeURIComponent(token)}${r.booth ? `?open=${r.booth.id}` : ""}">${escapeHtml(button)}</a>`,
    footer:
      !complete && p.remaining.length
        ? `${escapeHtml(t(lang).nextBooths)}: ${p.remaining.map(escapeHtml).join(" · ")}`
        : undefined,
  });
}

function unavailablePage(r: StampResult): string {
  const messages: Record<string, string> = {
    tag_disabled: "This tag has been switched off. Please ask the usher.",
    booth_inactive: "This booth isn't giving stamps right now.",
    not_open: "This booth hasn't opened yet.",
    closed: "This booth has closed.",
  };
  return renderPage({
    title: "Booth unavailable",
    tone: "warn",
    body: `<div class="icon">⏳</div>
<h1>${escapeHtml(r.booth?.name ?? "Booth unavailable")}</h1>
<p class="sub">${escapeHtml(messages[r.status] ?? "This booth isn't available.")}</p>
<p class="sub">Try another booth. The order is up to you.</p>`,
  });
}

function unknownTagPage(): string {
  return renderPage({
    title: "Tag not recognised",
    tone: "stop",
    body: `<div class="icon">❓</div>
<h1>Tag not recognised</h1>
<p class="sub">This tag isn't part of the event, or it was replaced. Please ask the usher.</p>`,
  });
}

/**
 * No cookie (often: the tap opened a different browser). The passport page
 * saved the token in localStorage; hand it to the server and reload.
 */
function restorePage(code: string): string {
  const back = `/b/${code}?r=1`;
  const recover = `/recover?next=${encodeURIComponent(`/b/${code}`)}`;
  return renderPage({
    title: "One moment",
    tone: "neutral",
    body: `<div class="icon">⏳</div><h1>One moment…</h1>
<p class="sub">Finding your passport.</p>
<noscript><p class="sub"><a class="link" href="${recover}">Find my passport</a></p></noscript>`,
    head: `<script>
(function(){
  try{
    var pid=localStorage.getItem("pid"),did=localStorage.getItem("did");
    if(!pid){location.replace(${JSON.stringify(recover)});return}
    fetch("/api/session/restore",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({pid:pid,did:did})})
      .then(function(){location.replace(${JSON.stringify(back)})},
            function(){location.replace(${JSON.stringify(back)})});
  }catch(e){location.replace(${JSON.stringify(recover)})}
})();
</script>`,
  });
}
