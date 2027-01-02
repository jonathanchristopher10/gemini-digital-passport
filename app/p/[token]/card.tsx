"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

import { BOOTH_COLORS } from "@/lib/booth-colors.ts";
import type { Phone } from "@/lib/device.ts";
import { t, type Lang, type Step } from "@/lib/i18n.ts";

import { Check } from "../../ui.tsx";
import { LiveQr, type LiveCode } from "./live-qr.tsx";
import { Paw, type BoothStamp } from "./paw.tsx";
import { SignOut } from "./sign-out.tsx";
import { VenueMap } from "./venue-map.tsx";

export interface Prize {
  id: number;
  name: string;
  need: number;
  note: string | null;
  /** The prompt collection: opens a page instead of being handed over. */
  isPage: boolean;
  claimed: boolean;
  soldOut: boolean;
}

type Sheet =
  | { kind: "booth"; id: number }
  | { kind: "again"; id: number }
  | { kind: "help" }
  | { kind: "qr"; fromPad: boolean }
  | { kind: "claim"; id: number }
  | { kind: "reward" };

/**
 * A new stamp plays in order: it lands on the paw, a sheet says what it
 * unlocked, then that reward's padlock opens.
 */
type Moment = "none" | "landing" | "telling" | "unlocking";

export function Card({
  token,
  lang,
  code,
  phone,
  booths,
  prizes,
  claimedCount,
  fresh,
  again,
}: {
  token: string;
  lang: Lang;
  code: string;
  phone: Phone;
  booths: BoothStamp[];
  prizes: Prize[];
  claimedCount: number;
  fresh: number | null;
  again: number | null;
}) {
  const s = t(lang);
  const router = useRouter();
  const done = booths.filter((b) => b.stamped).length;
  const total = booths.length;
  const complete = total > 0 && done === total;

  const [sheet, setSheet] = useState<Sheet | null>(again ? { kind: "again", id: again } : null);
  const [last, setLast] = useState(fresh);
  const [moment, setMoment] = useState<Moment>(fresh ? "landing" : "none");

  // The address keeps no trace of the tap, so a reload doesn't celebrate again.
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  // A stamp added by an usher arrives through a refresh.
  const seen = useRef(booths.filter((b) => b.stamped).map((b) => b.id));
  useEffect(() => {
    const now = booths.filter((b) => b.stamped).map((b) => b.id);
    const added = now.filter((x) => !seen.current.includes(x));
    seen.current = now;
    if (added.length) {
      setSheet(null);
      setLast(added[added.length - 1]);
      setMoment("landing");
    }
  }, [booths]);

  useEffect(() => {
    if (moment !== "landing") return;
    navigator.vibrate?.(60);
    const timer = setTimeout(
      () => {
        setMoment(complete ? "unlocking" : "telling");
        if (!complete) setSheet({ kind: "reward" });
      },
      complete ? 1400 : 1000,
    );
    return () => clearTimeout(timer);
  }, [moment, last, complete]);

  // While the QR is on screen, keep it fresh and watch for the usher's scan.
  const [live, setLive] = useState<LiveCode | null>(null);
  const have = useRef("");
  const shown = sheet?.kind === "claim" ? prizes.find((p) => p.id === sheet.id) : undefined;
  const reached = prizes.find((p) => p.need === done);
  const showsQr =
    sheet?.kind === "qr" ||
    (shown && !shown.claimed) ||
    (sheet?.kind === "reward" && reached && !reached.isPage && !reached.claimed && !reached.soldOut);
  useEffect(() => {
    if (!showsQr) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      let wait = 4000;
      if (document.hidden) wait = 500;
      else {
        try {
          const res = await fetch(`/api/card?have=${have.current}`);
          const c = res.ok ? await res.json() : null;
          if (stopped) return;
          if (c) {
            have.current = c.digits;
            const until = Date.now() + c.left;
            setLive((old) => ({ svg: c.svg ?? old?.svg ?? "", digits: c.digits, until }));
            wait = Math.min(wait, c.left + 150);
            if (c.stamps !== done || c.claimed !== claimedCount) router.refresh();
          }
        } catch {
          // no signal: the next round tries again
        }
      }
      if (!stopped) timer = setTimeout(ask, wait);
    };
    void ask();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [showsQr, done, claimedCount, router]);

  // Coming back to this tab: a tap may have opened in another one.
  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  const close = () => {
    setSheet(null);
    setMoment((m) => (m === "telling" ? "unlocking" : m));
  };

  const next = prizes.find((p) => p.need > done);
  const waiting = moment === "landing" || moment === "telling";
  const steps = <Steps done={done} total={total} animate={moment !== "none"} />;

  return (
    <main className="screen card-page" lang={lang}>
      <p className="eyebrow">{s.appName}</p>
      <h1>{complete ? s.pawComplete : s.fillPaw}</h1>
      <p className="lede">{s.progress(done, total)}</p>

      <Paw
        booths={booths}
        selected={sheet?.kind === "booth" ? sheet.id : null}
        fresh={moment === "none" ? null : last}
        calm={!sheet && moment !== "landing"}
        s={s}
        onBooth={(id) => setSheet({ kind: "booth", id })}
        onPad={() => setSheet({ kind: "qr", fromPad: true })}
      />

      <div className="under-paw">
        {complete ? (
          <p>{s.completeHint}</p>
        ) : (
          <button type="button" className="text-btn" onClick={() => setSheet({ kind: "help" })}>
            {s.tapNotWorking}
          </button>
        )}
      </div>

      <section className="rewards" aria-labelledby="rewards-title">
        <div>
          <h2 id="rewards-title">{s.rewards}</h2>
          <p className="fine">{next ? s.nextReward(next.need - done, next.name) : s.allUnlocked}</p>
        </div>
        {steps}
        <ul>
          {prizes.map((p) => {
            const isNew = p.need === done;
            const open = done >= p.need && !(waiting && isNew);
            const usable = open && !p.claimed && !p.soldOut;
            const unlocking = usable && isNew && moment === "unlocking";
            return (
              <li key={p.id} className={`${usable ? "open" : open ? "used" : ""}${unlocking ? " unlocking" : ""}`}>
                <div>
                  <strong>{p.name}</strong>
                  <span>
                    {s.atStamps(p.need)}
                    {p.note ? ` · ${p.note.replace(/\.$/, "")}` : ""}
                  </span>
                </div>
                {!open ? (
                  <span className="state">
                    <Lock />
                    {s.locked}
                  </span>
                ) : p.claimed ? (
                  <span className="state ok">
                    <Check size={16} width={2.2} />
                    {s.claimed}
                  </span>
                ) : p.soldOut ? (
                  <span className="state">{s.soldOut}</span>
                ) : (
                  <>
                    {unlocking ? <Lock opening /> : null}
                    {p.isPage ? (
                      <a className="pill-btn" href={`/p/${token}/prompts`}>
                        {s.open}
                      </a>
                    ) : (
                      <button type="button" className="pill-btn" onClick={() => setSheet({ kind: "claim", id: p.id })}>
                        {s.claim}
                      </button>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <p className="fine">{s.whileStocksLast}</p>
      </section>

      <footer className="card-foot">
        <SignOut label={s.signOut} />
      </footer>

      {complete && moment !== "none" ? <Confetti /> : null}

      <BottomSheet open={sheet !== null} onClose={close}>
        {sheet ? sheetBody() : null}
      </BottomSheet>
    </main>
  );

  function sheetBody(): ReactNode {
    const ok = (label: string) => (
      <button type="button" className="btn" onClick={close}>
        {label}
      </button>
    );
    switch (sheet!.kind) {
      case "booth": {
        const at = booths.findIndex((b) => b.id === (sheet as { id: number }).id);
        return (
          <>
            <SheetHead title={`${booths[at].name} Banget`} sub={booths[at].location ?? s.locationSoon} />
            <VenueMap index={at} s={s} />
            {ok(s.gotIt)}
          </>
        );
      }
      case "again": {
        const booth = booths.find((b) => b.id === (sheet as { id: number }).id);
        return (
          <>
            <SheetHead title={s.alreadyTitle} sub={s.alreadyBody(booth?.name ?? "")} />
            {steps}
            {ok(s.keepExploring)}
          </>
        );
      }
      case "help":
        return (
          <>
            <SheetHead title={phone === "ios" ? s.iosTitle : s.androidTitle} />
            <Guide steps={phone === "ios" ? s.iosSteps : s.androidSteps} />
            <div className="stack tight">
              {ok(s.tryAgain)}
              <button type="button" className="text-btn" onClick={() => setSheet({ kind: "qr", fromPad: false })}>
                {s.noNfc}
              </button>
            </div>
          </>
        );
      case "qr":
        return (
          <>
            <SheetHead title={(sheet as { fromPad: boolean }).fromPad ? s.yourQr : s.noNfc} />
            <LiveQr live={live} code={code} s={s} />
            <Guide steps={s.qrSteps} />
            {ok(s.done)}
          </>
        );
      case "claim":
        return (
          <>
            <SheetHead title={shown!.name} sub={s.stampsReward(shown!.need)} />
            <Gift prize={shown!} />
            {ok(s.done)}
          </>
        );
      case "reward": {
        const title = s.stampsCollected(done);
        if (!reached) {
          return (
            <>
              <SheetHead title={title} sub={next ? s.nextReward(next.need - done, next.name) : undefined} />
              {steps}
              {ok(s.keepExploring)}
            </>
          );
        }
        return (
          <>
            <SheetHead title={title} sub={reached.soldOut ? s.soldOutBody(reached.name) : s.unlocked(reached.name)} />
            {steps}
            {reached.isPage && !reached.soldOut ? (
              <div className="stack tight">
                <a className="btn" href={`/p/${token}/prompts`}>
                  {s.openPrompts}
                </a>
                <button type="button" className="btn light" onClick={close}>
                  {s.keepExploring}
                </button>
              </div>
            ) : (
              <>
                {reached.soldOut ? null : <Gift prize={reached} />}
                {ok(s.keepExploring)}
              </>
            )}
          </>
        );
      }
    }
  }

  /** The guest's QR with instructions, or a tick once the usher has handed it over. */
  function Gift({ prize }: { prize: Prize }) {
    if (prize.claimed) {
      return (
        <div className="claimed-panel" role="status">
          <span>
            <Check size={32} width={2.2} />
          </span>
          {s.claimed}
        </div>
      );
    }
    return (
      <>
        <div className="qr-box">
          <LiveQr live={live} code={code} s={s} />
        </div>
        <p className="sheet-note">
          {s.claimNote} {prize.note}
        </p>
      </>
    );
  }
}

function BottomSheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.focus(); // otherwise the first button opens with a focus ring
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className="sheet"
      tabIndex={-1}
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => {
        // A tap on the dimmed backdrop closes the sheet.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}

function SheetHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <header>
      <h2 id="sheet-title">{title}</h2>
      {sub ? <p>{sub}</p> : null}
    </header>
  );
}

function Guide({ steps }: { steps: Step[] }) {
  return (
    <ol className="guide">
      {steps.map(([before, bold, after], i) => (
        <li key={i}>
          <span className="num">{i + 1}</span>
          <span>
            {before}
            {bold ? <b>{bold}</b> : null}
            {after}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** 1 - 2 - 3 - 4, filled up to the last stamp. */
function Steps({ done, total, animate }: { done: number; total: number; animate: boolean }) {
  return (
    <div className="steps" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const cls = `${n <= done ? "on" : ""}${animate && n === done ? " new" : ""}`;
        return (
          <Fragment key={n}>
            {i > 0 ? <i className={cls} /> : null}
            <span className={cls}>{n}</span>
          </Fragment>
        );
      })}
    </div>
  );
}

function Lock({ opening = false }: { opening?: boolean }) {
  return (
    <svg className={opening ? "lock-opening" : undefined} width={opening ? 20 : 16} height={opening ? 20 : 16} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7h10v7H3z" />
      <path className="shackle" d="M5 7V5a3 3 0 0 1 6 0v2" />
    </svg>
  );
}

function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            width: 7 + (i % 3) * 3,
            height: i % 4 === 0 ? 10 : 14,
            borderRadius: i % 4 === 0 ? 5 : 2,
            background: BOOTH_COLORS[i % 4].bg,
            animationDuration: `${(1.7 + (i % 5) * 0.25).toFixed(2)}s`,
            animationDelay: `${(((i * 7) % 10) * 0.08).toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  );
}
