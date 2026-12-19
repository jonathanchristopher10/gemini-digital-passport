"use client";

import { useEffect, useRef, useState } from "react";

import { t, type Lang } from "@/lib/i18n.ts";

import { Sparkle } from "../../sparkle.tsx";
import { PromptCard } from "./prompt-card.tsx";

interface PromptItem {
  id: number;
  title: string;
  body: string;
}

export interface BoothTile {
  id: number;
  name: string;
  stamped: boolean;
  prompts: PromptItem[];
}

type Open = number | "ultimate" | null;

/**
 * The stamp grid. Each stamp is a button: tapping it opens that booth's
 * Gemini prompts in a bottom sheet. A 6th tile holds the Ultimate Prompt
 * Bank, unlocked by a full card. A tapped-in guest lands here with ?open=<booth>
 * so the new prompts are the first thing they see.
 */
export function StampBoard({
  booths,
  ultimate,
  complete,
  initialOpen,
  lang,
}: {
  booths: BoothTile[];
  ultimate: PromptItem[];
  complete: boolean;
  initialOpen: Open;
  lang: Lang;
}) {
  const text = t(lang);
  const labels = { copy: text.copy, copied: text.copied, open: text.openGemini };
  const [open, setOpen] = useState<Open>(initialOpen);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  // Drop ?open= from the address so a reload doesn't reopen the sheet.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("open")) {
      url.searchParams.delete("open");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, []);

  const booth = typeof open === "number" ? booths.find((b) => b.id === open) : undefined;
  const title = open === "ultimate" ? text.ultimate : (booth?.name ?? "");
  const items = open === "ultimate" ? (complete ? ultimate : []) : booth?.stamped ? booth.prompts : [];
  const locked =
    open === "ultimate" ? (complete ? null : text.ultimateLocked) : booth?.stamped ? null : text.boothLocked;

  return (
    <>
      <div className="stamps">
        {booths.map((b) => (
          <button
            key={b.id}
            type="button"
            className={b.stamped ? "stamp on" : "stamp"}
            aria-haspopup="dialog"
            onClick={() => setOpen(b.id)}
          >
            {b.stamped ? <Sparkle size={26} /> : null}
            <span>{b.name}</span>
            {b.stamped && b.prompts.length > 0 ? <small>{text.promptCount(b.prompts.length)}</small> : null}
          </button>
        ))}
        <button
          type="button"
          className={complete ? "stamp ultimate on" : "stamp ultimate"}
          aria-haspopup="dialog"
          onClick={() => setOpen("ultimate")}
        >
          <span aria-hidden="true" style={{ fontSize: "1.4rem", lineHeight: 1 }}>
            {complete ? "✦" : "🔒"}
          </span>
          <span>{text.ultimate}</span>
          {complete && ultimate.length > 0 ? <small>{text.promptCount(ultimate.length)}</small> : null}
        </button>
      </div>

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
          <h2>{open === "ultimate" ? <span className="grad-text">{title}</span> : title}</h2>
          <button type="button" className="sheet-close" aria-label={text.close} onClick={() => setOpen(null)}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          {locked ? <p className="muted">🔒 {locked}</p> : null}
          {items.map((x) => (
            <PromptCard key={x.id} id={x.id} title={x.title} body={x.body} labels={labels} />
          ))}
        </div>
      </dialog>
    </>
  );
}
