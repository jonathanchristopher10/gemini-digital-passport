/**
 * Plain HTML for the stamp page: no React, no client bundle, inline CSS.
 * It's hit on the worst network in the building, so every kilobyte counts.
 * Layout mirrors the earlier prototype: wordmark, headline, accent rule,
 * the station's icon in a ringed badge, the tally, one button.
 */

import { ICON_PATHS, type IconName } from "./booth-icons.ts";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type Tone = "ok" | "warn" | "stop" | "neutral";

// Mirrors --brand and friends in app/globals.css.
const ACCENT: Record<Tone, string> = {
  ok: "#d7ff00",
  warn: "#fbbf24",
  stop: "#f87171",
  neutral: "#9ea1a6",
};

const DISPLAY = `Anton,"Arial Narrow",Impact,sans-serif`;

const CSS = `
@font-face{font-family:Anton;src:url(/fonts/anton.woff2) format("woff2");font-display:swap}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{min-height:100dvh;display:flex;flex-direction:column;align-items:center;gap:18px;
font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
background:#000;color:#fff;padding:30px 22px calc(28px + env(safe-area-inset-bottom));
text-align:center;-webkit-font-smoothing:antialiased}
main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
gap:20px;width:100%;max-width:440px}
.mark{font-family:${DISPLAY};font-size:1.5rem;letter-spacing:.08em;line-height:1}
.mark span{color:#d7ff00}
h1{font-family:${DISPLAY};font-weight:400;font-size:clamp(1.9rem,8.5vw,2.5rem);line-height:1;
letter-spacing:.02em;text-transform:uppercase;text-wrap:balance}
.rule{width:56px;height:6px;background:var(--a)}
.badge{width:clamp(130px,42vw,168px);aspect-ratio:1;border-radius:50%;border:4px solid var(--a);
display:grid;place-items:center}
.badge svg{width:46%;height:46%;fill:var(--a)}
.icon{font-size:56px;line-height:1}
.station{font-family:${DISPLAY};font-size:clamp(1.4rem,6.5vw,1.8rem);text-transform:uppercase;letter-spacing:.03em}
.station-sub{font-size:.82rem;font-weight:600;letter-spacing:.22em;text-transform:uppercase;opacity:.72}
.tally{font-family:${DISPLAY};font-size:clamp(2.4rem,12vw,3.2rem);line-height:1}
.tally span{color:var(--a)}
.tally-label{font-size:.74rem;font-weight:600;letter-spacing:.2em;text-transform:uppercase;opacity:.7;margin-top:4px}
.sub{color:#9ea1a6;text-wrap:pretty}
.btn{display:block;width:100%;max-width:400px;padding:19px 22px;border-radius:999px;border:0;
background:#d7ff00;color:#000;font-weight:700;font-size:1rem;letter-spacing:.14em;
text-transform:uppercase;text-decoration:none;cursor:pointer}
footer{font-size:.78rem;color:#9ea1a6;max-width:440px}
a.link{color:#d7ff00}
`;

export interface PageOptions {
  title: string;
  tone: Tone;
  body: string;
  head?: string;
  footer?: string;
  lang?: string;
}

export function renderPage(o: PageOptions): string {
  return `<!doctype html>
<html lang="${o.lang ?? "en"}"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#000000">
<title>${escapeHtml(o.title)}</title>
<link rel="icon" href="/icon.svg">
<link rel="preload" href="/fonts/anton.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}body{--a:${ACCENT[o.tone]}}</style>
${o.head ?? ""}
</head><body>
<div class="mark">HYRO<span>X</span></div>
<main>${o.body}</main>
${o.footer ? `<footer>${o.footer}</footer>` : ""}
</body></html>`;
}

/** The station's icon in a ringed badge: the same icon the stamp card's arc shows. */
export function renderBadge(icon: IconName): string {
  return `<div class="badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[icon]}"/></svg></div>`;
}

/** A cached stamp page is a wrong stamp page. */
export function htmlResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate",
      "referrer-policy": "no-referrer",
    },
  });
}
