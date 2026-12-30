"use client";

import { useEffect, useRef, useState } from "react";

import { t, type Lang } from "@/lib/i18n.ts";

import { BoothArc } from "./booth-arc.tsx";

export interface StampTile {
  id: number;
  name: string;
  /** Where the booth is, in words. Null until we know: shows the placeholder. */
  location: string | null;
  stamped: boolean;
}

/** The stamps and the tally. Tapping a stamp shows where its booth is. */
export function StampBoard({
  stamps,
  done,
  total,
  lang,
}: {
  stamps: StampTile[];
  done: number;
  total: number;
  lang: Lang;
}) {
  const s = t(lang);
  const [openId, setOpenId] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const booth = stamps.find((b) => b.id === openId);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (openId !== null && !d.open) d.showModal();
    if (openId === null && d.open) d.close();
  }, [openId]);

  return (
    <>
      <BoothArc stamps={stamps} onOpen={setOpenId} />

      <div className="tally">
        <p className="tally-count">
          {done}
          <span className="tally-slash">/</span>
          {total}
        </p>
        <p className="tally-label">{s.stampsCollected(done)}</p>
      </div>

      <p className="hint">
        {s.tapStampHint}
        {done === 0 ? (
          <>
            <br />
            {s.firstStampHint} {s.nfcHelp}
          </>
        ) : null}
      </p>

      <dialog
        ref={dialog}
        className="sheet"
        aria-label={booth ? `${booth.name}: ${s.boothLocation}` : undefined}
        onClose={() => setOpenId(null)}
        onClick={(e) => {
          // A tap on the dimmed backdrop closes the sheet.
          if (e.target === e.currentTarget) setOpenId(null);
        }}
      >
        <div className="sheet-head">
          <div>
            <p className="eyebrow">{s.boothLocation}</p>
            <h2>{booth?.name}</h2>
          </div>
          <button type="button" className="sheet-close" aria-label={s.close} onClick={() => setOpenId(null)}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          {/* Placeholder: swap for the venue map once we have it. */}
          <div className="map-placeholder">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 21.5s7-6.6 7-11.8a7 7 0 1 0-14 0c0 5.2 7 11.8 7 11.8z" />
              <circle cx="12" cy="9.7" r="2.6" />
            </svg>
            <span>{s.mapSoon}</span>
          </div>
          <p>{booth?.location ?? s.locationSoon}</p>
          {booth?.stamped ? <p className="small muted">{s.alreadyStamped}</p> : null}
        </div>
      </dialog>
    </>
  );
}
