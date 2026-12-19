"use client";

import { ICON_PATHS, iconForBooth } from "@/lib/booth-icons.ts";

/**
 * The journey arc (from the earlier prototype): stations as icon nodes on a
 * dashed curve, lit when stamped. Each node is a button that opens that
 * station's coach's card. Computed SVG, so it fits any number of stations.
 */

const VIEW_W = 360;

/** Two short lines per label so 5+ nodes don't collide. */
function labelLines(name: string): string[] {
  const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return [clip(words[0], 12)];
  return [clip(words[0], 12), clip(words.slice(1).join(" "), 12)];
}

export interface ArcStation {
  id: number;
  name: string;
  stamped: boolean;
}

export function BoothArc({
  stations,
  onOpen,
}: {
  stations: ArcStation[];
  onOpen: (id: number) => void;
}) {
  const n = stations.length;
  if (n === 0) return null;

  // Nodes shrink as stations are added so the row never overflows the phone.
  const r = n <= 3 ? 36 : n === 4 ? 31 : n === 5 ? 28 : 23;
  const pad = r + 12;
  const span = VIEW_W - pad * 2;
  const baseY = 96;
  const amp = n > 1 ? Math.min(34, 16 + n * 5) : 0;

  const pos = stations.map((station, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return {
      station,
      i,
      x: n === 1 ? VIEW_W / 2 : pad + span * t,
      y: baseY - amp * Math.sin(Math.PI * t),
    };
  });

  const fontSize = n <= 3 ? 12 : n === 4 ? 10.5 : 10;
  const lineHeight = fontSize * 1.25;
  const labelY = baseY + r + 22;
  const maxLines = Math.max(...stations.map((s) => labelLines(s.name).length), 1);
  const height = labelY + lineHeight * maxLines + 6;
  const done = stations.filter((s) => s.stamped).length;

  return (
    <svg
      className="arc"
      viewBox={`0 0 ${VIEW_W} ${height}`}
      role="group"
      aria-label={`${done} of ${n} stations stamped`}
    >
      {pos.slice(0, -1).map((a, i) => {
        const b = pos[i + 1];
        const cx = (a.x + b.x) / 2;
        const cy = (a.y + b.y) / 2 - 16;
        const mx = 0.25 * a.x + 0.5 * cx + 0.25 * b.x;
        const my = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
        return (
          <g key={`link-${a.station.id}`}>
            <path d={`M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`} className="arc-link" />
            <circle cx={mx} cy={my} r={4.5} className="arc-dot" />
          </g>
        );
      })}

      {pos.map(({ station, i, x, y }) => {
        const on = station.stamped;
        const iconSize = r * 1.05;
        const scale = iconSize / 24;
        return (
          <g
            key={station.id}
            className="arc-hit"
            role="button"
            tabIndex={0}
            aria-label={`${station.name}${on ? ", stamped" : ""}`}
            onClick={() => onOpen(station.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen(station.id);
              }
            }}
          >
            {/* Bigger invisible target than the drawn circle, for thumbs. */}
            <rect x={x - r - 6} y={y - r - 6} width={2 * r + 12} height={labelY - y + r + 6 + lineHeight * 2} fill="transparent" />
            <circle cx={x} cy={y} r={r} className={`arc-node${on ? " is-on" : ""}`} />
            <g transform={`translate(${x - iconSize / 2} ${y - iconSize / 2}) scale(${scale})`}>
              <path d={ICON_PATHS[iconForBooth(station.name, i)]} className={`arc-icon${on ? " is-on" : ""}`} />
            </g>
            <text
              x={x}
              y={labelY}
              className={`arc-label${on ? " is-on" : ""}`}
              style={{ fontSize, letterSpacing: n <= 3 ? "0.16em" : "0.06em" }}
            >
              {labelLines(station.name).map((line, li) => (
                <tspan key={line} x={x} dy={li === 0 ? 0 : lineHeight}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
