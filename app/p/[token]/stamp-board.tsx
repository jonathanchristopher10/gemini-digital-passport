"use client";

import { useEffect, useRef, useState } from "react";

import { t, type Lang } from "@/lib/i18n.ts";

import { LockIcon } from "../../ui.tsx";
import { BoothArc } from "./booth-arc.tsx";

interface Tip {
  id: number;
  title: string;
  body: string;
}

export interface StationTile {
  id: number;
  name: string;
  blurb: string | null;
  stamped: boolean;
  tips: Tip[];
}

type Open = number | "plan" | null;

/** Views and copies are counted (content engagement). sendBeacon survives navigation. */
function track(promptId: number, kind: "view" | "copy") {
  const body = JSON.stringify({ promptId, kind });
  try {
    if (navigator.sendBeacon?.("/api/prompt-event", body)) return;
  } catch {
    // fall through to fetch
  }
  void fetch("/api/prompt-event", { method: "POST", body, keepalive: true }).catch(() => {});
}

/**
 * Progress arc + tally + race-day plan, and the bottom sheet that shows a
 * station's coach's card. A guest who just tapped a tag lands here with
 * ?open=<station> so the new card is the first thing they see.
 */
export function StampBoard({
  stations,
  plan,
  done,
  total,
  complete,
  initialOpen,
  lang,
}: {
  stations: StationTile[];
  plan: Tip[];
  done: number;
  total: number;
  complete: boolean;
  initialOpen: Open;
  lang: Lang;
}) {
  const s = t(lang);
  const [open, setOpen] = useState<Open>(initialOpen);
  const dialog = useRef<HTMLDialogElement>(null);
  const viewed = useRef(new Set<number>());

  const station = typeof open === "number" ? stations.find((b) => b.id === open) : undefined;
  const title = open === "plan" ? s.racePlan : (station?.name ?? "");
  const items = open === "plan" ? (complete ? plan : []) : station?.stamped ? station.tips : [];
  const locked =
    open === "plan" ? (complete ? null : s.racePlanLocked) : station?.stamped ? null : s.stationLocked;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  // Count each tip once per page view, when its sheet is shown.
  useEffect(() => {
    for (const item of items) {
      if (!viewed.current.has(item.id)) {
        viewed.current.add(item.id);
        track(item.id, "view");
      }
    }
  }, [items]);

  // Drop ?open= from the address so a reload doesn't reopen the sheet.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("open")) {
      url.searchParams.delete("open");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, []);

  return (
    <>
      <BoothArc stations={stations} onOpen={setOpen} />

      <div className="tally">
        <p className="tally-count">
          {done}
          <span className="tally-slash">/</span>
          {total}
        </p>
        <p className="tally-label">{s.stationsCompleted(done)}</p>
      </div>

      <p className="hint">
        {done > 0 ? s.tapStationHint : s.firstStampHint}
        {complete ? null : (
          <>
            <br />
            {s.nfcHelp}
          </>
        )}
      </p>

      <button
        type="button"
        className={complete ? "plan-btn on" : "plan-btn"}
        aria-haspopup="dialog"
        onClick={() => setOpen("plan")}
      >
        <span>
          {s.racePlan}
          <small>{complete ? s.cardCount(plan.length) : s.racePlanLocked}</small>
        </span>
        {complete ? <span aria-hidden="true">→</span> : <LockIcon />}
      </button>

      <dialog
        ref={dialog}
        className="sheet"
        aria-label={title}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          // A tap on the dimmed backdrop closes the sheet.
          if (e.target === e.currentTarget) setOpen(null);
        }}
      >
        <div className="sheet-head">
          <div>
            <p className="eyebrow">{open === "plan" ? s.challengeComplete : s.coachCard}</p>
            <h2>{title}</h2>
            {station?.blurb ? <p className="small muted">{station.blurb}</p> : null}
          </div>
          <button type="button" className="sheet-close" aria-label={s.close} onClick={() => setOpen(null)}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          {locked ? (
            <p className="notice warn">
              <span className="row">
                <LockIcon /> {locked}
              </span>
            </p>
          ) : null}
          {items.map((x) => (
            <TipCard key={x.id} tip={x} copy={s.copy} copied={s.copied} />
          ))}
        </div>
      </dialog>
    </>
  );
}

function TipCard({ tip, copy, copied }: { tip: Tip; copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  return (
    <article className="tip">
      <div className="tip-head">
        <span className="tip-title">{tip.title}</span>
        <button
          type="button"
          className="tip-copy"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(`${tip.title}: ${tip.body}`);
              setDone(true);
              setTimeout(() => setDone(false), 1800);
            } catch {
              // Clipboard blocked: nothing to do.
            }
            track(tip.id, "copy");
          }}
        >
          {done ? copied : copy}
        </button>
      </div>
      <p>{tip.body}</p>
    </article>
  );
}
