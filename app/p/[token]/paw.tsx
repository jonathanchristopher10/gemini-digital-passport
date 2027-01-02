"use client";

import { BOOTH_COLORS } from "@/lib/booth-colors.ts";
import type { Dict } from "@/lib/i18n.ts";

import { Check, PAD, TOES } from "../../ui.tsx";

export interface BoothStamp {
  id: number;
  name: string;
  /** Where it is, in words. Null until we know. */
  location: string | null;
  stamped: boolean;
}

/** Eight dots around a ring, drawn when a stamp lands. */
const SPLASH = [[66, 0, 8], [53, 39, 5], [20, 63, 8], [-20, 63, 5], [-53, 39, 8], [-66, 0, 5], [-53, -39, 8], [-20, -63, 5], [20, -63, 8], [53, -39, 5]];

/** The paw: one toe per booth, coloured in once stamped. The cat appears at the end. */
export function Paw({
  booths,
  selected,
  fresh,
  calm,
  s,
  onBooth,
  onPad,
}: {
  booths: BoothStamp[];
  selected: number | null;
  /** The booth stamped a moment ago. */
  fresh: number | null;
  /** Nothing else is happening: pulse the pad to invite a tap. */
  calm: boolean;
  s: Dict;
  onBooth: (id: number) => void;
  onPad: () => void;
}) {
  const complete = booths.length > 0 && booths.every((b) => b.stamped);
  const freshAt = booths.findIndex((b) => b.id === fresh);

  return (
    <div className="paw">
      <svg className="paw-art" viewBox="0 0 342 336" aria-hidden="true">
        <defs>
          <clipPath id="padclip">
            <path d={PAD} />
          </clipPath>
        </defs>
        {calm && !complete ? (
          <g fill="none" stroke="#2B6BDD" strokeWidth="3">
            <path d={PAD} className="pad-ripple" />
            <path d={PAD} className="pad-ripple late" />
          </g>
        ) : null}
        <path d={PAD} fill={complete ? "#E3E6E9" : "#F1F3F4"} stroke="#1F1F1F" strokeWidth="2.5" />
        {complete ? <Cat /> : null}
        {TOES[freshAt] ? (
          <g transform={`translate(${TOES[freshAt].x} ${TOES[freshAt].y})`}>
            <g className="splash" fill={BOOTH_COLORS[freshAt].bg} stroke={BOOTH_COLORS[freshAt].bg}>
              <circle r="52" fill="none" strokeWidth="5" />
              {SPLASH.map(([x, y, r]) => (
                <circle key={`${x},${y}`} cx={x} cy={y} r={r} stroke="none" />
              ))}
            </g>
          </g>
        ) : null}
      </svg>

      {complete ? null : (
        <button type="button" className="pad" onClick={onPad}>
          {s.padText}
        </button>
      )}

      {/* The drawing has four toes, so at most four booths show. */}
      {booths.slice(0, TOES.length).map((b, i) => (
        <button
          key={b.id}
          type="button"
          className={`toe${b.stamped ? " on" : ""}${b.id === fresh ? " slam" : ""}${b.id === selected ? " picked" : ""}`}
          style={{
            left: `calc(var(--u) * ${TOES[i].x - 44})`,
            top: `calc(var(--u) * ${TOES[i].y - 44})`,
            ...(b.stamped ? { background: BOOTH_COLORS[i].bg, color: BOOTH_COLORS[i].ink } : {}),
          }}
          aria-label={s.stampLabel(b.name, b.stamped)}
          onClick={() => onBooth(b.id)}
        >
          {b.name.split(" ").map((word) => (
            <span key={word}>{word}</span>
          ))}
          {b.stamped ? (
            <span className="tick">
              <Check />
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

function Cat() {
  return (
    <g clipPath="url(#padclip)">
      <g className="cat" stroke="#1F1F1F" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M112 250L116 178Q118 170 126 176L156 200H186L216 176Q224 170 226 178L230 250Z" fill="#FFFFFF" />
        <path d="M190 200L216 176Q224 170 226 178L229 236Q200 236 190 200Z" fill="#FBC02D" />
        <path d="M112 236L116 178Q118 170 126 176L146 192Q140 214 112 236Z" fill="#BF4E2B" />
        <ellipse cx="171" cy="254" rx="66" ry="54" fill="#FFFFFF" />
        <path d="M184 201Q236 212 237 254Q204 258 190 236Q182 220 184 201Z" fill="#FBC02D" stroke="none" />
        <g stroke="none">
          <g className="eyes">
            <ellipse cx="147" cy="246" rx="8" ry="11" fill="#1F1F1F" />
            <ellipse cx="197" cy="246" rx="8" ry="11" fill="#1F1F1F" />
            <circle cx="150" cy="242" r="3" fill="#FFFFFF" />
            <circle cx="200" cy="242" r="3" fill="#FFFFFF" />
          </g>
          <path d="M165 262H179L172 270Z" fill="#BF4E2B" />
        </g>
        <path
          d="M172 270Q172 279 162 279M172 270Q172 279 182 279M122 262L90 257M122 270L91 274M221 262L254 257M221 270L253 274"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="110" cy="314" rx="24" ry="17" fill="#FFFFFF" />
        <ellipse className="wave" cx="232" cy="314" rx="24" ry="17" fill="#FFFFFF" />
      </g>
    </g>
  );
}
