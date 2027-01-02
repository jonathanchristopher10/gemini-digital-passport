/** Short-lived signed values: sign-in cookies and crew scans. Server-only. */

import { createHmac, timingSafeEqual } from "node:crypto";

export function mac(purpose: string, body: string): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return createHmac("sha256", secret).update(`${purpose}:${body}`).digest();
}

/** `purpose` keeps a cookie made for one step from being used in another. */
export function seal(purpose: string, data: object, ttlSeconds: number): string {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + ttlSeconds * 1000 })).toString("base64url");
  return `${body}.${mac(purpose, body).toString("base64url")}`;
}

export function unseal<T>(purpose: string, value: string | undefined): T | null {
  const [body, sig, extra] = (value ?? "").split(".");
  if (!body || !sig || extra !== undefined) return null;
  const given = Buffer.from(sig, "base64url");
  const expected = mac(purpose, body);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & { exp: number };
  return data.exp > Date.now() ? data : null;
}
