import { t } from "@/lib/i18n.ts";

import { langFrom } from "../lang.ts";
import { LangSwitch } from "../lang-switch.tsx";
import { Sparkle } from "../sparkle.tsx";
import { RegisterForm } from "./form.tsx";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const lang = langFrom(await searchParams);
  const s = t(lang);
  return (
    <main className="page">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <a className="brand" href={`/?lang=${lang}`} style={{ color: "inherit", textDecoration: "none" }}>
          <Sparkle size={28} /> {s.appName}
        </a>
        <LangSwitch lang={lang} path="/register" />
      </div>
      <h1>{s.registerTitle}</h1>
      <section className="card">
        <RegisterForm lang={lang} />
      </section>
      <a className="small" href={`/recover?lang=${lang}`}>
        {s.lostPassport}
      </a>
    </main>
  );
}
