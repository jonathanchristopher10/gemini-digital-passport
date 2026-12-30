/**
 * Sign in with Google: OpenID Connect, authorization code flow with PKCE.
 *
 * We ask for the `openid` scope only, so Google sends an account ID and no
 * email, name or photo. Set it up in DEPLOY.md, step 3.
 */

import { createHash, randomBytes } from "node:crypto";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);

export interface Handshake {
  state: string;
  nonce: string;
  verifier: string;
}

const random = () => randomBytes(32).toString("base64url");
export const newHandshake = (): Handshake => ({ state: random(), nonce: random(), verifier: random() });

export const redirectUri = (origin: string) => `${origin}/auth/google/callback`;

function client(): { id: string; secret: string } {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  if (!id || !secret) throw new Error("GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is not set");
  return { id, secret };
}

export function authUrl(origin: string, h: Handshake, lang: string): string {
  const q = new URLSearchParams({
    client_id: client().id,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: "openid",
    state: h.state,
    nonce: h.nonce,
    code_challenge: createHash("sha256").update(h.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account", // shared phones: always let them pick
    hl: lang,
  });
  return `${AUTH_URL}?${q}`;
}

/**
 * Swap the code for the guest's Google account ID. The ID token comes straight
 * from Google over TLS, so its claims are checked but not its signature
 * (Google's docs allow this for the server flow).
 */
export async function accountIdFromCode(origin: string, code: string, h: Handshake): Promise<string> {
  const { id, secret } = client();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: id,
      client_secret: secret,
      code,
      code_verifier: h.verifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri(origin),
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Google token request failed: ${res.status}`);

  const { id_token } = (await res.json()) as { id_token?: string };
  const claims = JSON.parse(Buffer.from((id_token ?? "").split(".")[1] ?? "", "base64url").toString("utf8")) as {
    iss?: string;
    aud?: string;
    exp?: number;
    nonce?: string;
    sub?: string;
  };
  if (!claims.iss || !ISSUERS.has(claims.iss)) throw new Error("Google ID token: wrong issuer");
  if (claims.aud !== id) throw new Error("Google ID token: wrong audience");
  if (!claims.exp || claims.exp * 1000 < Date.now()) throw new Error("Google ID token: expired");
  if (claims.nonce !== h.nonce) throw new Error("Google ID token: wrong nonce");
  if (!claims.sub || claims.sub.length > 255) throw new Error("Google ID token: no account ID");
  return claims.sub;
}
