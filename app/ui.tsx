import type { ReactNode } from "react";

/** The back link: same place and look on every guest and staff page. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="back-link" href={href}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19 12H6M11 6l-6 6 6 6" />
      </svg>
      {children}
    </a>
  );
}

/** Text wordmark, used where the prototype had a logo image. */
export function BrandMark({ href }: { href?: string }) {
  const inner = (
    <>
      HYRO<span>X</span>
    </>
  );
  return href ? (
    <a className="brand-mark" href={href} aria-label="HYROX">
      {inner}
    </a>
  ) : (
    <span className="brand-mark" aria-label="HYROX">
      {inner}
    </span>
  );
}

export function ArrowIcon() {
  return (
    <svg className="btn-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
