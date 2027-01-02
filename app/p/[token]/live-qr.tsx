"use client";

import { useEffect, useState } from "react";

import type { Dict } from "@/lib/i18n.ts";

export interface LiveCode {
  svg: string;
  digits: string;
  /** When it changes, on this phone's clock. */
  until: number;
}

const LIFE = 30;

/** The QR with its countdown. Blanked once crew would refuse it. */
export function LiveQr({ live, code, s }: { live: LiveCode | null; code: string; s: Dict }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  const left = live ? Math.ceil((live.until - now) / 1000) : 0;
  // Crew accept a code for one more round after it changes.
  const usable = live && left > -LIFE + 3;

  return (
    <div className="qr">
      {usable ? (
        <>
          <div role="img" aria-label={s.qrLabel} dangerouslySetInnerHTML={{ __html: live.svg }} />
          <p>{s.passportCode(`${code} ${live.digits}`)}</p>
          <div className="qr-left" aria-hidden="true">
            <i style={{ width: `${(Math.min(LIFE, Math.max(0, left)) / LIFE) * 100}%` }} />
          </div>
          <small>{left > 0 ? s.newCodeIn(left) : s.newCodeSoon}</small>
        </>
      ) : (
        <div className="qr-wait" role="status">
          {live ? s.qrOffline : s.qrLoading}
        </div>
      )}
    </div>
  );
}
