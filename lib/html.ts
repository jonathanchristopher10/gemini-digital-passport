/**
 * Plain HTML for the stamp page: no React, no client bundle, inline CSS.
 * It's hit on the worst network in the building, so every kilobyte counts.
 * (Approach borrowed from the earlier prototype; the look is new.)
 */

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

/** Our own four-point sparkle, in the brand gradient. Not a Google logo. */
export const SPARKLE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285f4"/><stop offset=".55" stop-color="#9b72cb"/><stop offset="1" stop-color="#d96570"/></linearGradient></defs><path fill="url(#g)" d="M12 1c.6 5.6 4.4 9.4 10 10-5.6.6-9.4 4.4-10 10-.6-5.6-4.4-9.4-10-10C7.6 10.4 11.4 6.6 12 1Z"/></svg>`;

const CSS = `
@font-face{font-family:Anton;src:url(/fonts/anton.woff2) format("woff2");font-display:swap}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{min-height:100dvh;display:flex;flex-direction:column;align-items:center;
font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
background:#000;color:#fff;padding:28px 20px calc(24px + env(safe-area-inset-bottom));
text-align:center;-webkit-font-smoothing:antialiased}
main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
gap:18px;width:100%;max-width:440px}
.badge{width:128px;height:128px;border-radius:50%;display:grid;place-items:center;
background:#0e0f10;box-shadow:0 0 0 6px var(--a)}
.badge svg{width:62px;height:62px}
.icon{font-size:56px;line-height:1}
h1{font-family:Anton,"Arial Narrow",Impact,sans-serif;font-weight:400;
font-size:clamp(2.4rem,12vw,3.4rem);line-height:.95;text-transform:uppercase;letter-spacing:.01em}
.booth{font-weight:700;letter-spacing:.18em;text-transform:uppercase;font-size:.85rem}
.tally{font-family:Anton,"Arial Narrow",Impact,sans-serif;font-size:clamp(3rem,15vw,4.1rem);line-height:1}
.tally span{color:var(--a)}
.label{font-size:.78rem;font-weight:600;text-transform:uppercase;letter-spacing:.22em}
.bar{width:100%;height:8px;border-radius:99px;background:#17181a;overflow:hidden}
.bar i{display:block;height:100%;border-radius:99px;background:#d7ff00}
.sub{color:#9ea1a6;text-wrap:pretty}
.btn{display:block;width:100%;padding:18px 20px;border-radius:999px;border:0;
background:#d7ff00;color:#000;font-weight:700;font-size:.95rem;letter-spacing:.12em;
text-transform:uppercase;text-decoration:none}
footer{font-size:.8rem;color:#9ea1a6;max-width:440px;margin-top:16px}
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
<style>${CSS}body{--a:${ACCENT[o.tone]}}</style>
${o.head ?? ""}
</head><body>
<main>${o.body}</main>
${o.footer ? `<footer>${o.footer}</footer>` : ""}
</body></html>`;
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
