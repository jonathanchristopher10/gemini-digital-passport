"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import type { Phone } from "@/lib/device.ts";
import { t, type Lang } from "@/lib/i18n.ts";

/**
 * "How to collect a stamp": one guide for Android, one for iPhone. If NFC
 * can't work, a second view shows the guest's QR for the usher to scan.
 */
export function CollectHelp({
  phone: detected,
  qr,
  cardCode,
  done,
  lang,
}: {
  phone: Phone;
  /** SVG made on the server from our own URL. */
  qr: string;
  cardCode: string;
  done: number;
  lang: Lang;
}) {
  const s = t(lang);
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [phone, setPhone] = useState(detected);
  const [view, setView] = useState<"guide" | "qr">("guide");
  const [refreshing, startRefresh] = useTransition();
  const [checked, setChecked] = useState(false);

  // The usher's stamp has arrived: close, so the guest sees it on the card.
  const before = useRef(done);
  useEffect(() => {
    if (done > before.current) dialog.current?.close();
    before.current = done;
  }, [done]);

  const show = (next: "guide" | "qr") => {
    setView(next);
    setChecked(false);
    dialog.current?.scrollTo(0, 0);
  };

  const title = view === "qr" ? s.showQrTitle : phone === "android" ? s.androidTitle : s.iosTitle;
  const steps = view === "qr" ? s.qrSteps : phone === "android" ? s.androidSteps : s.iosSteps;

  return (
    <>
      <button
        type="button"
        className="btn secondary"
        aria-haspopup="dialog"
        onClick={() => {
          show("guide");
          dialog.current?.showModal();
        }}
      >
        {s.howToCollect}
      </button>

      <dialog
        ref={dialog}
        className="sheet"
        aria-label={title}
        onClick={(e) => {
          // A tap on the dimmed backdrop closes the sheet.
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="sheet-head">
          <div>
            <p className="eyebrow">{s.howToCollect}</p>
            <h2>{title}</h2>
          </div>
          <button type="button" className="sheet-close" aria-label={s.close} onClick={() => dialog.current?.close()}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          {view === "qr" ? (
            <div className="sheet-qr">
              <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
              <p className="redeem-code" aria-label={s.cardCode}>
                {cardCode}
              </p>
            </div>
          ) : null}

          <ol className="steps">
            {steps.map((step, i) => (
              <li key={step}>
                <span className="step-n">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          {view === "qr" ? (
            <>
              <button
                type="button"
                className="btn"
                disabled={refreshing}
                onClick={() => {
                  setChecked(true);
                  startRefresh(() => router.refresh());
                }}
              >
                {refreshing ? s.refreshing : s.refreshCard}
              </button>
              {checked && !refreshing ? (
                <p className="small muted" role="status">
                  {s.noNewStamp}
                </p>
              ) : null}
              <button type="button" className="link-button" onClick={() => show("guide")}>
                {s.backToGuide}
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn secondary" onClick={() => show("qr")}>
                {s.noNfc}
              </button>
              <button
                type="button"
                className="link-button"
                onClick={() => setPhone(phone === "android" ? "ios" : "android")}
              >
                {phone === "android" ? s.useIos : s.useAndroid}
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
