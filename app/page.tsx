import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { sentenceLines } from "@/lib/brand.ts";
import { t } from "@/lib/i18n.ts";
import { booths, findByToken } from "@/lib/queries.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

import { langFrom } from "./lang.ts";
import { LangSwitch } from "./lang-switch.tsx";

export const dynamic = "force-dynamic";

/**
 * The welcome screen: what the registration QR points at. One job on the
 * first screen; the detail waits below the fold. Someone who already has a
 * card goes straight to it, so nobody registers twice.
 */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const pid = (await cookies()).get(PID_COOKIE)?.value;
  if (isValidToken(pid) && (await findByToken(pid))) redirect(`/p/${pid}`);

  const lang = langFrom(await searchParams);
  const s = t(lang);
  const count = (await booths()).filter((b) => b.counts).length;

  return (
    <div className="hero-page">
      <section className="hero">
        <div className="top-row" style={{ justifyContent: "flex-end" }}>
          <LangSwitch lang={lang} path="/" />
        </div>

        <div className="hero-main">
          <h1 className="wordmark-lockup">
            <span>HYROX</span>
          </h1>
          <div className="accent-rule" aria-hidden="true" />
          <p className="kicker">{s.kicker}</p>
          <p className="promise">
            {sentenceLines(s.headline(count)).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
        </div>

        <div className="hero-actions">
          <a className="btn btn-hero" href={`/register?lang=${lang}`}>
            {s.cta}
          </a>
          <p className="hero-alt">
            {s.alreadyStarted} <a href={`/recover?lang=${lang}`}>{s.findCard}</a>
          </p>
        </div>
      </section>

      <section className="hero-detail">
        <h2>{s.howItWorks}</h2>
        <ol className="steps">
          <li>
            <span className="step-n">1</span>
            <div>
              <strong>{s.step1}</strong>
              <p>{s.step1Body}</p>
            </div>
          </li>
          <li>
            <span className="step-n">2</span>
            <div>
              <strong>{s.step2}</strong>
              <p>{s.step2Body(count)}</p>
            </div>
          </li>
          <li>
            <span className="step-n">3</span>
            <div>
              <strong>{s.step3}</strong>
              <p>{s.step3Body}</p>
            </div>
          </li>
        </ol>
      </section>
    </div>
  );
}
