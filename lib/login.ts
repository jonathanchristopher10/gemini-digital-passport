/**
 * Send a guest a login link, rate-limited per email and per device.
 * Used by /recover and by /register when the email already exists.
 * Never by IP: venue Wi-Fi puts thousands of phones behind one address.
 */

import { sendLoginLink } from "./email.ts";
import { addRate, countRate, createLoginLink, logEvent, type Attendee } from "./queries.ts";
import { newLinkSecret, sha256 } from "./token.ts";

const PER_EMAIL = { max: 3, windowMs: 15 * 60 * 1000 };
const PER_DEVICE = { max: 10, windowMs: 60 * 60 * 1000 };

/**
 * Test mode: show login links on screen so testers don't wait for email, and
 * skip the rate limits. Never on in Vercel production, even if the variable
 * is set there by mistake.
 */
export function testLoginLinks(): boolean {
  return process.env.SHOW_LOGIN_LINKS === "1" && process.env.VERCEL_ENV !== "production";
}

const salted = (v: string) => sha256(`${process.env.SESSION_SECRET ?? ""}:${v}`).slice(0, 32);

/** Returns false when a limit is hit. */
export async function checkLinkLimits(email: string, did: string | null): Promise<boolean> {
  if (testLoginLinks()) return true;
  const emailKey = `link:email:${salted(email.toLowerCase())}`;
  if ((await countRate(emailKey, PER_EMAIL.windowMs)) >= PER_EMAIL.max) return false;
  if (did) {
    const deviceKey = `link:did:${salted(did)}`;
    if ((await countRate(deviceKey, PER_DEVICE.windowMs)) >= PER_DEVICE.max) return false;
  }
  return true;
}

export async function recordLinkAttempt(email: string, did: string | null): Promise<void> {
  await addRate(`link:email:${salted(email.toLowerCase())}`);
  if (did) await addRate(`link:did:${salted(did)}`);
}

/** Emails the link and returns it (shown on screen only in test mode). */
export async function emailLoginLink(attendee: Attendee, origin: string): Promise<string> {
  const secret = newLinkSecret();
  const url = `${origin.replace(/\/$/, "")}/login/${secret}`;
  await createLoginLink(attendee.id, secret);
  await sendLoginLink(attendee.email, url, attendee.lang);
  await logEvent("login-link-sent", null, attendee.id);
  return url;
}
