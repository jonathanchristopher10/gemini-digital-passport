/**
 * Event branding in one place. Colours and fonts live in app/globals.css
 * (BRAND block); the stamp page (lib/html.ts) mirrors them.
 *
 * For now this is the HYROX version. The PUMA logo is deliberately not used;
 * the wordmark is plain text. The hero photo is cropped to the arena ceiling
 * so no sponsor marks show.
 */
export const brand = {
  /** Wordmark on the welcome screen; one word per line. */
  name: "HYROX",
  /** Browser tab title. */
  title: "HYROX Stamp Challenge",
  /** Full-bleed photo behind the registration header ("" for none). */
  heroImage: "/hero.jpg",
  /** Where staff and emails say the prize is collected. */
  prizePlace: "prize booth",
} as const;

/** "Five stations. One stronger you." -> one line per sentence. */
export function sentenceLines(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}
