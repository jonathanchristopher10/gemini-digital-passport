import { t } from "@/lib/i18n.ts";
import { testLoginLinks } from "@/lib/login.ts";
import { findByToken, passport } from "@/lib/queries.ts";
import { shuffleForGuest } from "@/lib/shuffle.ts";
import { isValidToken } from "@/lib/token.ts";

import { Sparkle } from "../../sparkle.tsx";
import { claimCodeAction } from "./actions.ts";
import { PassportBootstrap } from "./bootstrap.tsx";
import { StampBoard } from "./stamp-board.tsx";
import { StartOver } from "./start-over.tsx";

export const dynamic = "force-dynamic";

/**
 * The passport. The URL is a bearer token, so the page shows the first
 * name only; phone and email appear on staff screens only.
 */
export default async function PassportPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { token } = await params;
  const { e: problem, open: openParam } = await searchParams;

  const attendee = isValidToken(token) ? await findByToken(token) : null;
  if (!attendee) {
    return (
      <main className="page">
        <h1>Passport not found</h1>
        <p className="muted">This link doesn't match a passport.</p>
        <a className="btn" href="/recover">
          Find my passport
        </a>
      </main>
    );
  }

  const s = t(attendee.lang);
  const p = await passport(attendee);
  const firstName = attendee.name.split(/\s+/)[0];
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
  const counted = p.booths.filter((b) => b.counts);
  const remaining = shuffleForGuest(
    counted.filter((b) => !b.stamped),
    attendee.token,
  );

  const tiles = counted.map((b) => ({
    id: b.id,
    name: b.name,
    stamped: b.stamped,
    prompts: p.prompts
      .filter((x) => x.boothId === b.id)
      .map((x) => ({ id: x.id, title: x.title, body: x.body })),
  }));
  const ultimate = p.prompts
    .filter((x) => x.boothId === null)
    .map((x) => ({ id: x.id, title: x.title, body: x.body }));
  // ?open=<booth id> or ?open=ultimate, set by the stamp page's button.
  const initialOpen =
    openParam === "ultimate"
      ? ("ultimate" as const)
      : tiles.some((b) => b.id === Number(openParam))
        ? Number(openParam)
        : null;

  return (
    <main className="page">
      <PassportBootstrap />

      <div className="brand">
        <Sparkle size={28} /> {s.appName}
      </div>

      <section className="card">
        <h1 style={{ fontSize: "1.8rem" }}>{s.hi(firstName)}</h1>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <span className="tally">
            {p.done}
            <span className="muted">/{p.total}</span>
          </span>
          <span className="muted">{p.complete ? s.allDone : s.progress(p.done, p.total)}</span>
        </div>
        <div className="bar">
          <i style={{ width: `${pct}%` }} />
        </div>
        <StampBoard
          booths={tiles}
          ultimate={ultimate}
          complete={p.complete}
          initialOpen={initialOpen}
          lang={attendee.lang}
        />
        <p className="small muted">{p.done > 0 ? s.tapStampHint : s.promptsEmpty}</p>
        {remaining.length > 0 ? (
          <>
            <p className="small">
              <strong>{s.nextBooths}:</strong> {remaining.map((b) => b.name).join(" · ")}
            </p>
            <p className="small muted">
              {s.howToTap} {s.nfcOffHint}
            </p>
          </>
        ) : null}
      </section>

      <section className="card">
        <h2>{s.rewards}</h2>
        {problem ? <p className="error">{problemText(problem)}</p> : null}
        <div>
          {p.tiers.map((tier) => {
            const eligible = p.done >= tier.threshold;
            const soldOut = tier.stock === 0 || !tier.isActive;
            return (
              <div className="tier" key={tier.id}>
                <div>
                  <strong>{tier.name}</strong>
                  <div className="small muted">{s.tierLocked(tier.threshold)}</div>
                  {tier.claimed && tier.code ? (
                    <div style={{ marginTop: 6 }}>
                      <div className="small muted">{s.yourCode}</div>
                      <div className="code">{tier.code}</div>
                    </div>
                  ) : null}
                </div>
                {tier.claimed ? (
                  <span className="pill done">{s.tierClaimed}</span>
                ) : !eligible ? (
                  <span className="pill">🔒</span>
                ) : soldOut ? (
                  <span className="pill out">{s.tierSoldOut}</span>
                ) : tier.kind === "promo_code" ? (
                  <form action={claimCodeAction}>
                    <input type="hidden" name="token" value={attendee.token} />
                    <input type="hidden" name="tier" value={tier.id} />
                    <button className="btn small" type="submit">
                      {s.revealCode}
                    </button>
                  </form>
                ) : (
                  <span className="pill ready">{s.tierReady}</span>
                )}
              </div>
            );
          })}
        </div>
        <p className="small muted">
          {s.redeemCodeLabel}: <span className="code" style={{ fontSize: "1.1rem" }}>{attendee.redeemCode}</span>
        </p>
      </section>

      {testLoginLinks() ? <StartOver /> : null}
    </main>
  );
}

function problemText(code: string): string {
  switch (code) {
    case "no_codes":
      return "All codes have been given out. Please ask the help desk.";
    case "out_of_stock":
      return "This prize has run out.";
    case "not_eligible":
      return "You need more stamps for this prize.";
    default:
      return "Something went wrong. Please try again.";
  }
}
