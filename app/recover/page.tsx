import { t } from "@/lib/i18n.ts";

import { langFrom } from "../lang.ts";
import { LangSwitch } from "../lang-switch.tsx";
import { Sparkle } from "../sparkle.tsx";
import { RecoverForm } from "./form.tsx";

export default async function RecoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const lang = langFrom(sp);
  const s = t(lang);
  const expired = sp.expired === "1";

  return (
    <main className="page">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <a className="brand" href={`/?lang=${lang}`} style={{ color: "inherit", textDecoration: "none" }}>
          <Sparkle size={28} /> {s.appName}
        </a>
        <LangSwitch lang={lang} path="/recover" />
      </div>
      <h1>{s.recoverTitle}</h1>
      {expired ? <p className="error">{s.linkExpired}</p> : null}
      <section className="card">
        <p className="muted">{s.recoverBody}</p>
        <RecoverForm lang={lang} />
      </section>
    </main>
  );
}
