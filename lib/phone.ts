/**
 * Phone numbers to E.164, so "0812-3456-789" and "+62 812 3456 789" match.
 * (Borrowed from the earlier prototype.)
 */

const DEFAULT_CC = process.env.DEFAULT_COUNTRY_CODE ?? "62";

export function normalisePhone(input: string, countryCode = DEFAULT_CC): string | null {
  const digits = input.replace(/[^\d+]/g, "");
  if (digits.length === 0) return null;

  let national: string;
  if (digits.startsWith("+")) national = digits.slice(1);
  else if (digits.startsWith("00")) national = digits.slice(2);
  else if (digits.startsWith("0")) national = countryCode + digits.slice(1);
  else if (digits.startsWith(countryCode)) national = digits;
  else national = countryCode + digits;

  if (national.length < 8 || national.length > 15 || !/^\d+$/.test(national)) return null;
  return `+${national}`;
}

/** +628123456789 -> +62 812-3456-789 (staff screens only). */
export function formatPhone(e164: string): string {
  const d = e164.replace(/^\+/, "");
  if (d.length < 9) return e164;
  return `+${d.slice(0, 2)} ${d.slice(2, 5)}-${d.slice(5, 9)}-${d.slice(9)}`;
}

/** jonathan@gmail.com -> jo•••@gmail.com, to say where a link went. */
export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return "•••";
  return `${user.slice(0, 2)}•••@${domain}`;
}
