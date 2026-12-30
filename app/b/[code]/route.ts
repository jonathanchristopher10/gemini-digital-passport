/**
 * THE STAMP PAGE: where every NFC tap lands. Plain HTML, one database call.
 *
 * Outcomes:
 *   created / duplicate        -> progress screen
 *   tag or booth unavailable   -> clear message
 *   no cookie                  -> tiny page that restores from localStorage
 *   no cookie, no localStorage -> /register (sign in with Google)
 */

import { NextResponse, type NextRequest } from "next/server";

import { iconForBooth } from "@/lib/booth-icons.ts";
import { escapeHtml, htmlResponse, renderBadge, renderPage } from "@/lib/html.ts";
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
  // r=1 means we already tried restoring once; stop looping and ask them to sign in.
  if (req.nextUrl.searchParams.get("r") === "1") {
    return NextResponse.redirect(
      new URL(`/register?next=${encodeURIComponent(`/b/${code}`)}`, req.url),
    );
  }
  return htmlResponse(restorePage(code));
}

// --- pages -----------------------------------------------------------------

function progressPage(r: StampResult, token: string): string {
  const lang: Lang = r.attendee?.lang ?? "en";
  const s = t(lang);
  const id = lang === "id";
  const created = r.status === "created";
  const p = r.progress ?? { done: 0, total: 0, remaining: [] };
  const complete = p.total > 0 && p.done >= p.total;
  const boothName = r.booth?.name ?? "";

  const title = created
    ? id ? "Stempel didapat!" : "Stamp collected!"
    : id ? "Sudah punya stempel ini" : "Already collected";
  const note = created
    ? id ? "Kartu pelatih untuk station ini sudah terbuka." : "This station's coach's card is now unlocked."
    : id ? "Tidak ada yang salah: station ini sudah tercatat." : "Nothing went wrong: this station was counted earlier.";
  const button = created ? (id ? "Lihat kartu pelatih" : "See the coach's card") : s.openCard;

  return renderPage({
    lang,
    title: `${title} · ${boothName}`,
    tone: created ? "ok" : "warn",
    body: `
<h1>${title}</h1>
<div class="rule"></div>
${renderBadge(iconForBooth(boothName, (r.booth?.id ?? 1) - 1))}
<div><p class="station">${escapeHtml(boothName)}</p></div>
<div>
  <p class="tally">${p.done}<span>/</span>${p.total}</p>
  <p class="tally-label">${escapeHtml(s.stationsCompleted(p.done))}</p>
</div>
<p class="sub">${complete ? escapeHtml(s.challengeComplete) + ". " : ""}${note}</p>
<a class="btn" href="/p/${encodeURIComponent(token)}${r.booth ? `?open=${r.booth.id}` : ""}">${escapeHtml(button)}</a>`,
    footer:
      !complete && p.remaining.length
        ? `${id ? "Belum" : "Still to go"}: ${p.remaining.map(escapeHtml).join(" · ")}`
        : undefined,
  });
}

function unavailablePage(r: StampResult): string {
  const messages: Record<string, string> = {
    tag_disabled: "This tag has been switched off. Please ask the station crew.",
    booth_inactive: "This station isn't giving stamps right now.",
    not_open: "This station hasn't opened yet.",
    closed: "This station has closed.",
  };
  return renderPage({
    title: "Station unavailable",
    tone: "warn",
    body: `<h1>${escapeHtml(r.booth?.name ?? "Station unavailable")}</h1>
<div class="rule"></div>
<div class="icon">⏳</div>
<p class="sub">${escapeHtml(messages[r.status] ?? "This station isn't available.")}</p>
<p class="sub">Try another station. The order is up to you.</p>`,
  });
}

function unknownTagPage(): string {
  return renderPage({
    title: "Tag not recognised",
    tone: "stop",
    body: `<h1>Tag not recognised</h1>
<div class="rule"></div>
<div class="icon">❓</div>
<p class="sub">This tag isn't part of the event, or it was replaced. Please ask the station crew.</p>`,
  });
}

/**
 * No cookie (often: the tap opened a different browser). The passport page
 * saved the token in localStorage; hand it to the server and reload.
 */
function restorePage(code: string): string {
  const back = `/b/${code}?r=1`;
  const signIn = `/register?next=${encodeURIComponent(`/b/${code}`)}`;
  return renderPage({
    title: "One moment",
    tone: "neutral",
    body: `<h1>One moment…</h1>
<div class="rule"></div>
<p class="sub">Finding your stamp card.</p>
<noscript><p class="sub"><a class="link" href="${signIn}">Sign in</a></p></noscript>`,
    head: `<script>
(function(){
  try{
    var pid=localStorage.getItem("pid"),did=localStorage.getItem("did");
    if(!pid){location.replace(${JSON.stringify(signIn)});return}
    fetch("/api/session/restore",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({pid:pid,did:did})})
      .then(function(){location.replace(${JSON.stringify(back)})},
            function(){location.replace(${JSON.stringify(back)})});
  }catch(e){location.replace(${JSON.stringify(signIn)})}
})();
</script>`,
  });
}
