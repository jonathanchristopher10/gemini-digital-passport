import type { Lang } from "@/lib/i18n.ts";

export function LangSwitch({ lang, path, next }: { lang: Lang; path: string; next?: string | null }) {
  const keep = next ? `&next=${encodeURIComponent(next)}` : "";
  return (
    <nav className="lang-switch" aria-label="Language">
      <a href={`${path}?lang=en${keep}`} aria-current={lang === "en"}>
        EN
      </a>
      <a href={`${path}?lang=id${keep}`} aria-current={lang === "id"}>
        ID
      </a>
    </nav>
  );
}
