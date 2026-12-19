/**
 * Shuffle a list the same way every time for the same guest, so each guest
 * sees the remaining booths in a different order and the crowd spreads out.
 * (Borrowed from the earlier prototype.)
 */
export function shuffleForGuest<T>(items: T[], token: string): T[] {
  const out = [...items];
  let seed = 0;
  for (let i = 0; i < token.length; i++) seed = (seed * 31 + token.charCodeAt(i)) >>> 0;
  const next = () => {
    seed ^= seed << 13;
    seed >>>= 0;
    seed ^= seed >> 17;
    seed ^= seed << 5;
    seed >>>= 0;
    return seed / 0x100000000;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
