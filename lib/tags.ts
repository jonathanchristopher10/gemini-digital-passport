/**
 * Everything about what an NFC tag carries, in one file.
 *
 * NTAG 215 (now): a fixed URL, /b/<code>, with a 16-char hex code.
 * NTAG 424 DNA (later): the tag appends signed data to the URL on every tap.
 * The SUN check (decrypt, verify the CMAC, check the counter is new) goes
 * here, and the stamp route keeps calling the same functions.
 */

const CODE_RE = /^[0-9a-f]{16}$/;

export function isValidTagCode(value: unknown): value is string {
  return typeof value === "string" && CODE_RE.test(value);
}

/** The exact string written to the tag. */
export function tagUrl(origin: string, code: string): string {
  return `${origin.replace(/\/$/, "")}/b/${code}`;
}
