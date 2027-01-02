/**
 * THE STAMP PAGE: where every NFC tap lands. One database call.
 *
 * Outcomes:
 *   created / duplicate        -> the card, which celebrates the new stamp
 *   tag or booth unavailable   -> clear message
 *   no cookie                  -> tiny page that restores from localStorage
 *   no cookie, no localStorage -> /register (sign in with Google)
 */

import { NextResponse, type NextRequest } from "next/server";

import { htmlResponse, renderPage } from "@/lib/html.ts";
import { tokenFromCookie } from "@/lib/identity.ts";
import { t, type Lang } from "@/lib/i18n.ts";
import { appOrigin } from "@/lib/origin.ts";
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
    case "duplicate": {
      // The stamp is saved by now. The card shows it landing on the paw.
      const moment = result.status === "created" ? "new" : "again";
      return NextResponse.redirect(`${await appOrigin()}/p/${token}?${moment}=${result.booth?.id}`, 303);
    }
    default:
      return htmlResponse(unavailablePage(result, token));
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

function unavailablePage(r: StampResult, token: string): string {
  const lang: Lang = r.attendee?.lang ?? "en";
  const s = t(lang);
  return renderPage({
    lang,
    title: s.boothClosed,
    text: s.boothClosedBody,
    button: { href: `/p/${token}`, label: s.openPassport },
  });
}

function unknownTagPage(): string {
  const s = t("en");
  return renderPage({
    lang: "en",
    title: s.tagUnknown,
    text: s.tagUnknownBody,
    button: { href: "/", label: s.openPassport },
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
    lang: "en",
    title: "One moment",
    text: "Finding your Digital Passport.",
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
