import { BOOTH_COLORS } from "@/lib/booth-colors.ts";
import { t, type Lang } from "@/lib/i18n.ts";

const art = {
  width: 68,
  height: 68,
  viewBox: "0 0 84 84",
  fill: "none",
  stroke: "#1F1F1F",
  strokeWidth: 4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/** Shown once, right after signing in. */
export function HowItWorks({ lang, href }: { lang: Lang; href: string }) {
  const s = t(lang);
  return (
    <main className="screen how" lang={lang}>
      <h1>{s.howItWorks}</h1>
      <p className="lede">{s.howLede}</p>
      <ol className="how-steps">
        <li>
          <span className="num">1</span>
          <span>{s.how1}</span>
          <svg {...art}>
            <path d="M12 34L18 14H66L72 34M12 34a10 10 0 0 0 20 0a10 10 0 0 0 20 0a10 10 0 0 0 20 0M18 46V72H66V46M34 72V56H50V72" />
          </svg>
        </li>
        <li>
          <span className="num">2</span>
          <span>{s.how2}</span>
          <svg {...art}>
            <rect x="10" y="10" width="34" height="62" rx="8" />
            <path d="M24 62h6M54 32q8 10 0 20M64 24q15 18 0 36" />
          </svg>
        </li>
        <li>
          <span className="num">3</span>
          <span>{s.how3}</span>
          <svg {...art}>
            {[[13, 34], [31, 17], [53, 17], [71, 34]].map(([x, y], i) => (
              <circle key={x} cx={x} cy={y} r="8" fill={BOOTH_COLORS[i].bg} stroke="none" />
            ))}
            <path
              d="M42 34c13 0 17 10 21 17c5 8 5 21-8 21c-6 0-8-2-13-2s-7 2-13 2c-13 0-13-13-8-21c4-7 8-17 21-17z"
              fill="#F1F3F4"
              strokeWidth="3"
            />
          </svg>
        </li>
      </ol>
      <a className="btn" href={href}>
        {s.explore}
      </a>
    </main>
  );
}
