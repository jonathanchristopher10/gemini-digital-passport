import { BOOTH_COLORS } from "@/lib/booth-colors.ts";

/** The big pad of the paw, in the 342 x 336 drawing. */
export const PAD =
  "M171 140C205 140 232 160 250 190C266 216 294 242 294 282C294 312 272 328 244 326C216 324 196 315 171 315C146 315 126 324 98 326C70 328 48 312 48 282C48 242 76 216 92 190C110 160 137 140 171 140Z";

/** Where each toe's centre is, in the same drawing. */
export const TOES = [
  { x: 44, y: 120 },
  { x: 122, y: 48 },
  { x: 220, y: 48 },
  { x: 298, y: 120 },
] as const;

/** The paw with all four toes coloured in. */
export function PawLogo({ className, line = 2.5 }: { className?: string; line?: number }) {
  return (
    <svg className={className} viewBox="0 0 342 336" aria-hidden="true">
      {TOES.map((toe, i) => (
        <circle key={i} cx={toe.x} cy={toe.y} r="44" fill={BOOTH_COLORS[i].bg} />
      ))}
      <path d={PAD} fill="#F1F3F4" stroke="#1F1F1F" strokeWidth={line} />
    </svg>
  );
}

export function Check({ size = 14, width = 2.4 }: { size?: number; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 7.5l3 3l6-7" />
    </svg>
  );
}

export function Cross({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M3 3l8 8M11 3l-8 8" />
    </svg>
  );
}
