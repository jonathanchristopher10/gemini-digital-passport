/**
 * Staff sessions: a shared passcode per role, signed into a cookie with HMAC.
 * Web Crypto, so it runs in middleware (Edge) and in server actions (Node).
 * (Pattern borrowed from the earlier prototype.)
 */

export type StaffRole = "staff" | "admin";

export const STAFF_COOKIE = "staff";
const TTL_MS = 12 * 60 * 60 * 1000;
const encoder = new TextEncoder();

async function key(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

const toHex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Constant-time compare. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Token format: role.label.expires.signature (label = which desk or person). */
export async function signStaffToken(role: StaffRole, label: string): Promise<string> {
  const safeLabel = encodeURIComponent(label.slice(0, 40));
  const payload = `${role}.${safeLabel}.${Date.now() + TTL_MS}`;
  const sig = await crypto.subtle.sign("HMAC", await key(), encoder.encode(payload));
  return `${payload}.${toHex(sig)}`;
}

export interface StaffSession {
  role: StaffRole;
  label: string;
}

export async function verifyStaffToken(token: string | undefined): Promise<StaffSession | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [role, label, expires, sig] = parts;
  if (role !== "staff" && role !== "admin") return null;

  const expected = await crypto.subtle.sign(
    "HMAC",
    await key(),
    encoder.encode(`${role}.${label}.${expires}`),
  );
  if (!safeEqual(sig, toHex(expected))) return null;
  if (Number.parseInt(expires, 10) < Date.now()) return null;
  return { role, label: decodeURIComponent(label) };
}

export function roleForPasscode(input: string): StaffRole | null {
  const admin = process.env.ADMIN_PASSCODE;
  const staff = process.env.STAFF_PASSCODE;
  if (admin && safeEqual(input, admin)) return "admin";
  if (staff && safeEqual(input, staff)) return "staff";
  return null;
}

export function staffCookie(token: string) {
  return {
    name: STAFF_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(TTL_MS / 1000),
  };
}
