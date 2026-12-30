import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { t } from "@/lib/i18n.ts";
import { appOrigin } from "@/lib/origin.ts";
import { qrSvg, staffGuestUrl } from "@/lib/qr.ts";
import { findByToken, passport } from "@/lib/queries.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

import { BrandMark } from "../../ui.tsx";
import { claimCodeAction } from "./actions.ts";
import { PassportBootstrap } from "./bootstrap.tsx";
import { StampBoard } from "./stamp-board.tsx";
import { SignOut } from "./sign-out.tsx";

export const dynamic = "force-dynamic";

/**
 * The stamp card: the guest's home screen, so it has no back link.
 * Only opens in a browser signed in as this guest: a copied link asks for
 * Google sign-in instead.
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
    const s = t("en");
    return (
      <div className="progress-page">
        <div className="progress-head">
          <BrandMark href="/" />
          <h1 className="display-md">{s.notFound}</h1>
          <div className="accent-rule centered-rule small-rule" />
        </div>
        <p className="muted">{s.notFoundBody}</p>
        <a className="btn" href="/register">
          {s.signIn}
        </a>
      </div>
    );
  }

  if ((await cookies()).get(PID_COOKIE)?.value !== token) redirect(`/register?lang=${attendee.lang}`);

  const s = t(attendee.lang);
  const p = await passport(attendee);
  const firstName = attendee.name.split(/\s+/)[0];
  const counted = p.booths.filter((b) => b.counts);

  const stations = counted.map((b) => ({
    id: b.id,
    name: b.name,
    blurb: b.blurb,
    stamped: b.stamped,
    tips: p.prompts
      .filter((x) => x.boothId === b.id)
      .map((x) => ({ id: x.id, title: x.title, body: x.body })),
  }));
  const plan = p.prompts
    .filter((x) => x.boothId === null)
    .map((x) => ({ id: x.id, title: x.title, body: x.body }));
  // ?open=<station id> or ?open=plan, set by the stamp page's button.
  const initialOpen =
    openParam === "plan"
      ? ("plan" as const)
      : stations.some((b) => b.id === Number(openParam))
        ? Number(openParam)
        : null;

  // A physical prize waiting to be handed over: the QR is for the prize booth.
  const prizeWaiting = p.tiers.some(
    (tier) => tier.kind === "physical" && !tier.claimed && p.done >= tier.threshold && tier.isActive && tier.stock !== 0,
  );
  const qr = await qrSvg(staffGuestUrl(await appOrigin(), attendee.redeemCode));

  return (
    <div className="progress-page">
      <PassportBootstrap />

      <header className="progress-head">
        <BrandMark />
        <h1 className="display-md">{p.complete ? s.challengeComplete : s.yourProgress}</h1>
        <div className="accent-rule centered-rule" />
        <p className="whose">{firstName}</p>
      </header>

      <StampBoard
        stations={stations}
        plan={plan}
        done={p.done}
        total={p.total}
        complete={p.complete}
        initialOpen={initialOpen}
        lang={attendee.lang}
      />

      <section className="closing">
        <h2 className="closing-title">{s.prizes}</h2>
        <div className="accent-rule centered-rule small-rule" />
        {problem ? <p className="error">{problemText(problem)}</p> : null}
        <div className="tiers">
          {p.tiers.map((tier) => {
            const eligible = p.done >= tier.threshold;
            const soldOut = tier.stock === 0 || !tier.isActive;
            return (
              <div className="tier" key={tier.id}>
                <div>
                  <strong>{tier.name}</strong>
                  <span className="small muted">{s.tierAt(tier.threshold)}</span>
                  {tier.claimed && tier.code ? (
                    <div style={{ marginTop: 6 }}>
                      <span className="small muted">{s.yourCode}</span>
                      <div className="code">{tier.code}</div>
                    </div>
                  ) : null}
                </div>
                {tier.claimed ? (
                  <span className="pill done">{s.tierClaimed}</span>
                ) : !eligible ? (
                  <span className="pill" aria-label="locked">
                    🔒
                  </span>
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
      </section>

      <section className="closing" aria-label={s.qrTitle}>
        <h2 className="closing-title">{s.qrTitle}</h2>
        <p className="closing-sub">{prizeWaiting ? s.qrPrize : s.qrStation}</p>
        {/* SVG generated server-side by the qrcode library from our own URL. */}
        <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="redeem-code" aria-label={s.cardCode}>
          {attendee.redeemCode}
        </p>
        <p className="small muted">{s.cardCode}</p>
      </section>

      <footer className="progress-foot">
        {s.footSignIn}
        <SignOut label={s.signOut} />
      </footer>

    </div>
  );
}

function problemText(code: string): string {
  switch (code) {
    case "no_codes":
      return "All codes have been given out. Please ask the prize booth.";
    case "out_of_stock":
      return "This prize has run out.";
    case "not_eligible":
      return "You need more stamps for this prize.";
    default:
      return "Something went wrong. Please try again.";
  }
}
