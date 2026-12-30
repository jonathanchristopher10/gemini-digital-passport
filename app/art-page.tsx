import type { CSSProperties, ReactNode } from "react";

import { t, type Lang } from "@/lib/i18n.ts";

import { LangSwitch } from "./lang-switch.tsx";
import { BackLink } from "./ui.tsx";

/**
 * Full-bleed art layout shared by signing in: event photo
 * fading into black, back link and language switch on top, a big headline,
 * then the form card.
 */
export function ArtPage({
  lang,
  path,
  next,
  back,
  photo,
  title,
  lede,
  foot,
  children,
}: {
  lang: Lang;
  path: string;
  /** Kept when the language changes: the station tap to finish after signing in. */
  next?: string | null;
  back: string;
  photo: string;
  title: string;
  lede?: string;
  foot?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className="art-page"
      style={photo ? ({ "--hero-image": `url(${photo})` } as CSSProperties) : undefined}
    >
      <div className={`art-bg${photo ? " has-photo" : ""}`} aria-hidden="true" />
      <div className="art-body">
        <div className="top-row">
          <BackLink href={back}>{t(lang).back}</BackLink>
          <LangSwitch lang={lang} path={path} next={next} />
        </div>
        <header className="art-head">
          <div className="accent-rule" />
          <h1 className="display-xl">{title}</h1>
          {lede ? <p className="art-lede">{lede}</p> : null}
        </header>
        {children}
        {foot ? <footer className="art-foot">{foot}</footer> : null}
      </div>
    </div>
  );
}
