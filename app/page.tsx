import { cookies } from "next/headers";

import { t } from "@/lib/i18n.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

import { langFrom } from "./lang.ts";
import { LangSwitch } from "./lang-switch.tsx";
import { Sparkle } from "./sparkle.tsx";

export const dynamic = "force-dynamic";

/** Landing page: the event QR points here. */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const lang = langFrom(await searchParams);
  const s = t(lang);
  const pid = (await cookies()).get(PID_COOKIE)?.value;
  const hasPassport = isValidToken(pid);

  return (
    <main className="page">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <Sparkle size={36} />
        <LangSwitch lang={lang} path="/" />
      </div>

      <section className="hero">
        <h1 className="wordmark">
          <span>Gemini</span>
          <span>Digital</span>
          <span className="grad-text">Passport</span>
        </h1>
        <div className="accent-rule" />
        <p className="kicker">{s.kicker}</p>
        <p className="promise">{s.heroTitle}</p>
        <p className="muted">{s.heroBody}</p>
        <div className="hero-actions">
          {hasPassport ? (
            <a className="btn" href={`/p/${pid}`}>
              {s.openPassport}
            </a>
          ) : (
            <a className="btn" href={`/register?lang=${lang}`}>
              {s.start}
            </a>
          )}
          <p className="hero-alt">
            <a href={`/recover?lang=${lang}`}>{s.lostPassport}</a>
          </p>
        </div>
      </section>
    </main>
  );
}
