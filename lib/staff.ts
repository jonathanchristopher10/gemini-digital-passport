/**
 * Staff sessions: a shared passcode per role, signed into a cookie with HMAC.
 * Web Crypto, so it runs in middleware (Edge) and in server actions (Node).
 *
 * Roles:
 *   booth  station crew: look up guests, add a stamp for THEIR station
 *          (QR fallback when a tag or phone fails)
 *   prize  prize crew: look up guests, mark prizes as given
 *   admin  everything above for any station, plus the dashboard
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
  /** Station crew only: the station they stamp for. */
  boothId: number | null;
}

const isRole = (v: string): v is StaffRole => v === "booth" || v === "prize" || v === "admin";

/** Token format: role.name.boothId.expires.signature */
export async function signStaffToken(s: StaffSession): Promise<string> {
  const name = encodeURIComponent(s.name.slice(0, 40));
  const payload = `${s.role}.${name}.${s.boothId ?? 0}.${Date.now() + TTL_MS}`;
  const sig = await crypto.subtle.sign("HMAC", await key(), encoder.encode(payload));
  return `${payload}.${toHex(sig)}`;
}

export async function verifyStaffToken(token: string | undefined): Promise<StaffSession | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [role, name, booth, expires, sig] = parts;
  if (!isRole(role)) return null;

  const expected = await crypto.subtle.sign(
    "HMAC",
    await key(),
    encoder.encode(`${role}.${name}.${booth}.${expires}`),
  );
  if (!safeEqual(sig, toHex(expected))) return null;
  if (Number.parseInt(expires, 10) < Date.now()) return null;
  const boothId = Number.parseInt(booth, 10);
  return {
    role,
    name: decodeURIComponent(name),
    boothId: role === "booth" && boothId > 0 ? boothId : null,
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

export const ROLE_LABEL: Record<StaffRole, string> = {
  booth: "Station crew",
  prize: "Prize crew",
  admin: "Admin",
};

/** Who may add a stamp at this station. */
export const canStamp = (s: StaffSession, boothId: number) =>
  s.role === "admin" || (s.role === "booth" && s.boothId === boothId);

/** Who may mark a prize as given. */
export const canGivePrize = (s: StaffSession) => s.role === "admin" || s.role === "prize";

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
