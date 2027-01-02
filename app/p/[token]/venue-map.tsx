import { BOOTH_COLORS } from "@/lib/booth-colors.ts";
import type { Dict } from "@/lib/i18n.ts";

/** Placeholder spots from the design, in booth order. Replace with the real map. */
const PINS = [[55, 68], [178, 68], [178, 180], [294, 180]];
const BLOCKS = [[14, 14, 82, 80], [144, 14, 68, 80], [260, 14, 68, 80], [14, 142, 82, 74], [144, 142, 68, 74], [260, 142, 68, 74]];

export function VenueMap({ index, s }: { index: number; s: Dict }) {
  return (
    <div className="map" role="img" aria-label={s.mapLabel}>
      <svg viewBox="0 0 342 230" aria-hidden="true">
        {BLOCKS.map(([x, y, w, h]) => (
          <rect key={`${x},${y}`} x={x} y={y} width={w} height={h} rx="10" fill="#DEE0E3" />
        ))}
        {PINS.map(([x, y], i) => {
          const scale = i === index ? 1.3 : 0.65;
          return (
            <g key={i} transform={`translate(${x} ${y + 8}) scale(${scale}) translate(-20 -50)`} opacity={i === index ? 1 : 0.55}>
              <path d="M20 48C10 36 2 29 2 19a18 18 0 0 1 36 0c0 10-8 17-18 29z" fill={BOOTH_COLORS[i].bg} stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="20" cy="19" r="6.5" fill="#FFFFFF" />
            </g>
          );
        })}
      </svg>
      <span>{s.sampleMap}</span>
    </div>
  );
}
