"use client";

import { useRouter } from "next/navigation";
import { Fragment, useRef, useState, useTransition } from "react";

import { t, type Lang } from "@/lib/i18n.ts";

import { voucherAction } from "./actions.ts";

/** Claim button for a gift: shows the guest's own barcode for the usher to scan. */
export function Voucher({
  token,
  tier,
  done,
  total,
  lang,
}: {
  token: string;
  tier: { id: number; name: string; note: string | null };
  done: number;
  total: number;
  lang: Lang;
}) {
  const s = t(lang);
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [voucher, setVoucher] = useState<{ code: string; svg: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, start] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const [checked, setChecked] = useState(false);

  const claim = () =>
    start(async () => {
      setFailed(false);
      setChecked(false);
      const result = voucher ?? (await voucherAction(token, tier.id).catch(() => null));
      if (!result) {
        setFailed(true);
        router.refresh(); // sold out or already collected: show that instead
        return;
      }
      setVoucher(result);
      dialog.current?.showModal();
    });

  return (
    <div className="claim">
      <button type="button" className="btn small" disabled={busy} onClick={claim}>
        {busy ? s.refreshing : s.claim}
      </button>
      {failed ? (
        <span className="small error" role="alert">
          {s.claimFailed}
        </span>
      ) : null}

      <dialog
        ref={dialog}
        className="sheet"
        aria-label={tier.name}
        onClick={(e) => {
          // A tap on the dimmed backdrop closes the sheet.
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="sheet-head">
          <div>
            <h2>{s.stampsHeading(done)}</h2>
            <p className="muted">{s.unlocked(tier.name)}</p>
          </div>
          <button type="button" className="sheet-close" aria-label={s.close} onClick={() => dialog.current?.close()}>
            ✕
          </button>
        </div>
        <div className="sheet-body voucher">
          <ol className="voucher-steps" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <Fragment key={i}>
                {i > 0 ? <li className={i < done ? "line on" : "line"} /> : null}
                <li className={i < done ? "on" : undefined}>{i + 1}</li>
              </Fragment>
            ))}
          </ol>
          {voucher ? (
            <div className="barcode">
              <div dangerouslySetInnerHTML={{ __html: voucher.svg }} />
              <p>
                CODE {voucher.code.slice(0, 4)} {voucher.code.slice(4)}
              </p>
            </div>
          ) : null}
          <p>
            {s.voucherHint} {tier.note}
          </p>
          <button
            type="button"
            className="link-button"
            disabled={refreshing}
            onClick={() => {
              setChecked(true);
              startRefresh(() => router.refresh()); // once given, this row turns into "Collected"
            }}
          >
            {refreshing ? s.refreshing : s.refreshCard}
          </button>
          {checked && !refreshing ? (
            <p className="small muted" role="status">
              {s.notScanned}
            </p>
          ) : null}
        </div>
      </dialog>
    </div>
  );
}
