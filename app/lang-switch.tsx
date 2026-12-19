import type { Lang } from "@/lib/i18n.ts";

export function LangSwitch({ lang, path }: { lang: Lang; path: string }) {
  return (
    <nav className="lang-switch" aria-label="Language">
      <a href={`${path}?lang=en`} aria-current={lang === "en"}>
        EN
      </a>
      <a href={`${path}?lang=id`} aria-current={lang === "id"}>
        ID
      </a>
    </nav>
  );
}
