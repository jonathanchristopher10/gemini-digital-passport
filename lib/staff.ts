/**
 * Staff sessions: a shared passcode per role, signed into a cookie with HMAC.
 * Web Crypto, so it runs in middleware (Edge) and in server actions (Node).
 *
 * Roles:
 *   booth  booth crew: add a stamp for THEIR booth by scanning the guest's QR
 *          (when a tag or phone fails)
 *   prize  prize crew: hand over THEIR prize (FnB or merchandise)
 *   admin  the dashboard, and any stamp or prize for any guest
 */

export type StaffRole = "booth" | "prize" | "admin";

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

export interface StaffSession {
  role: StaffRole;
  /** The crew member's name, for the audit trail. */
  name: string;
  /** Booth crew only: the booth they stamp for. */
  boothId: number | null;
  /** Prize crew only: the prize they hand over. */
  tierId: number | null;
}

const isRole = (v: string): v is StaffRole => v === "booth" || v === "prize" || v === "admin";

/** Token format: role.name.boothId or tierId.expires.signature */
export async function signStaffToken(s: StaffSession): Promise<string> {
  const name = encodeURIComponent(s.name.slice(0, 40));
  const payload = `${s.role}.${name}.${s.boothId ?? s.tierId ?? 0}.${Date.now() + TTL_MS}`;
  const sig = await crypto.subtle.sign("HMAC", await key(), encoder.encode(payload));
  return `${payload}.${toHex(sig)}`;
}

export async function verifyStaffToken(token: string | undefined): Promise<StaffSession | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [role, name, unit, expires, sig] = parts;
  if (!isRole(role)) return null;

  const expected = await crypto.subtle.sign(
    "HMAC",
    await key(),
    encoder.encode(`${role}.${name}.${unit}.${expires}`),
  );
  if (!safeEqual(sig, toHex(expected))) return null;
  if (Number.parseInt(expires, 10) < Date.now()) return null;
  const id = Number.parseInt(unit, 10);
  if (role !== "admin" && !(id > 0)) return null; // must sign in and pick a job
  return {
    role,
    name: decodeURIComponent(name),
    boothId: role === "booth" ? id : null,
    tierId: role === "prize" ? id : null,
  };
}

export function roleForPasscode(input: string): StaffRole | null {
  const codes: [StaffRole, string | undefined][] = [
    ["admin", process.env.ADMIN_PASSCODE],
    ["prize", process.env.PRIZE_PASSCODE],
    ["booth", process.env.BOOTH_PASSCODE],
  ];
  for (const [role, code] of codes) {
    if (code && safeEqual(input, code)) return role;
  }
  return null;
}

/** Who may add a stamp at this booth. */
export const canStamp = (s: StaffSession, boothId: number) =>
  s.role === "admin" || (s.role === "booth" && s.boothId === boothId);

/** Who may mark a prize as given. */
export const canGivePrize = (s: StaffSession, tierId: number) =>
  s.role === "admin" || (s.role === "prize" && s.tierId === tierId);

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
