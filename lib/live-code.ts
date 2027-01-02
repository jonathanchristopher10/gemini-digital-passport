/**
 * The guest's QR lives 30 seconds, so a screenshot is useless soon after.
 * It holds the passport code plus 4 digits that change every 30 seconds; the
 * same digits are printed under it for crew to type when a camera fails.
 * Server-only: the guest's phone fetches each new code, its clock never counts.
 */

import { mac, seal, unseal } from "./signed.ts";

const LIFE_MS = 30_000;

const digits = (code: string, period: number): string =>
  String(mac("live-code", `${code}:${period}`).readUInt32BE(0) % 10_000).padStart(4, "0");

/** The digits for right now, and how long until they change. */
export function liveDigits(code: string): { digits: string; left: number } {
  const now = Date.now();
  return { digits: digits(code, Math.floor(now / LIFE_MS)), left: LIFE_MS - (now % LIFE_MS) };
}

/** The previous code still works too, so a scan right at the change isn't refused. */
export function isLive(code: string, given: string | undefined): boolean {
  const period = Math.floor(Date.now() / LIFE_MS);
  return given === digits(code, period) || given === digits(code, period - 1);
}

/** After a fresh scan, crew have 5 minutes to press the button for this guest. */
export const scanPass = (code: string): string => seal("scan-pass", { code }, 300);
export const hasScanPass = (code: string, pass: string): boolean => unseal<{ code: string }>("scan-pass", pass)?.code === code;
