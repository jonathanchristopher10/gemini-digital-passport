/**
 * Guest tokens, redeem codes and the session cookie.
 *
 * The token IS the guest's identity: whoever holds the passport link is that
 * guest. So it is long, random, and never derived from personal data.
 * (Pattern borrowed from the earlier prototype.)
 */

import { createHash, randomInt } from "node:crypto";

/** Base32 without look-alike characters (0/O, 1/I/L). 31 symbols. */
export const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

const TOKEN_LENGTH = 16; // ~79 bits
const REDEEM_LENGTH = 6;

export const PID_COOKIE = "pid";
export const DID_COOKIE = "did";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function randomString(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

function hasShape(value: unknown, length: number): value is string {
  return (
    typeof value === "string" &&
    value.length === length &&
    [...value].every((c) => ALPHABET.includes(c))
  );
}

export const newToken = () => randomString(TOKEN_LENGTH);
export const newRedeemCode = () => randomString(REDEEM_LENGTH);
export const isValidToken = (v: unknown): v is string => hasShape(v, TOKEN_LENGTH);
export const isValidRedeemCode = (v: unknown): v is string => hasShape(v, REDEEM_LENGTH);

/** Long random secret for email login links; only its hash is stored. */
export function newLinkSecret(): string {
  return randomString(32);
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * SameSite=Lax, not Strict: an NFC tap is a top-level navigation, and Strict
 * would drop the cookie on exactly that request. Always set by the server,
 * because Safari caps cookies set from JavaScript at 7 days.
 */
export function sessionCookie(token: string) {
  return {
    name: PID_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}

export function sessionCookieHeader(token: string): string {
  const c = sessionCookie(token);
  return [
    `${c.name}=${c.value}`,
    `Path=${c.path}`,
    `Max-Age=${c.maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
    c.secure ? "Secure" : null,
  ]
    .filter(Boolean)
    .join("; ");
}

/** Never log a full token: a log of tokens is a file of master keys. */
export function redactToken(token: string): string {
  return `${token.slice(0, 4)}…`;
}
