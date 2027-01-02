/**
 * Plain HTML for the few messages a tap can end on: no React, no client
 * bundle, inline CSS. It's hit on the worst network in the building.
 */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Mirrors app/globals.css.
const CSS = `
@font-face{font-family:Figtree;src:url(/fonts/figtree.woff2) format("woff2");font-weight:300 900;font-display:swap}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{min-height:100dvh;display:flex;flex-direction:column;max-width:448px;margin:0 auto;
padding:56px 24px calc(32px + env(safe-area-inset-bottom));background:#fff;color:#1f1f1f;
font:17px/1.4 "Google Sans",Figtree,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
svg{width:92px;height:90px;margin-bottom:24px}
h1{font-size:36px;line-height:1.1;letter-spacing:-.02em;margin-bottom:8px;text-wrap:balance}
p{color:#5f6368;text-wrap:pretty}
.btn{display:flex;align-items:center;justify-content:center;height:52px;border-radius:26px;margin-top:auto;
background:#1f1f1f;color:#fff;font-size:16px;font-weight:700;text-decoration:none}
`;

const PAW = `<svg viewBox="0 0 342 336" aria-hidden="true"><circle cx="44" cy="120" r="44" fill="#2B6BDD"/><circle cx="122" cy="48" r="44" fill="#FBC02D"/><circle cx="220" cy="48" r="44" fill="#1E8449"/><circle cx="298" cy="120" r="44" fill="#BF4E2B"/><path d="M171 140C205 140 232 160 250 190C266 216 294 242 294 282C294 312 272 328 244 326C216 324 196 315 171 315C146 315 126 324 98 326C70 328 48 312 48 282C48 242 76 216 92 190C110 160 137 140 171 140Z" fill="#F1F3F4" stroke="#1F1F1F" stroke-width="7"/></svg>`;

/** Title and text are escaped here. `head` is our own markup. */
export function renderPage(o: {
  lang: string;
  title: string;
  text: string;
  button?: { href: string; label: string };
  head?: string;
}): string {
  return `<!doctype html>
<html lang="${o.lang}"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#ffffff">
<title>${escapeHtml(o.title)}</title>
<link rel="icon" href="/icon.svg">
<style>${CSS}</style>
${o.head ?? ""}
</head><body>
${PAW}
<h1>${escapeHtml(o.title)}</h1>
<p>${escapeHtml(o.text)}</p>
${o.button ? `<a class="btn" href="${escapeHtml(o.button.href)}">${escapeHtml(o.button.label)}</a>` : ""}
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
