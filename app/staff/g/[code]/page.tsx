import { booths, findByRedeemCode, guestHistory, passport } from "@/lib/queries.ts";
import { canGivePrize, canStamp } from "@/lib/staff.ts";
import { clock, dayClock } from "@/lib/time.ts";

import { BackLink } from "../../../ui.tsx";
import { addStampAction, givePrizeAction } from "../../actions.ts";
import { requireStaff } from "../../session.ts";
import { StaffBar } from "../../staff-bar.tsx";

export const dynamic = "force-dynamic";

const PRIZE_RESULT: Record<string, [string, string]> = {
  ok: ["Marked as given. Hand the prize over.", "ok"],
  already: ["Already given earlier. Do NOT give a second one.", "stop"],
  not_eligible: ["Not enough stamps for this prize yet.", "warn"],
  out_of_stock: ["This prize is out of stock.", "stop"],
  tier_closed: ["This prize is closed.", "warn"],
  no_codes: ["No codes left for this prize.", "stop"],
  forbidden: ["Only prize crew and admins can mark prizes.", "stop"],
};

const SOURCE: Record<string, string> = { nfc: "tag", manual: "by crew", sync: "offline tap" };

/**
 * One guest, as crew see them. Every role sees whether they're registered and
 * their stamps. Station crew can add their own station's stamp (QR fallback);
 * prize crew can mark prizes as given; admins can do both for anything.
 */
export default async function GuestPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ r?: string; s?: string; b?: string }>;
}) {
  const session = await requireStaff();
  const { code } = await params;
  const { r, s, b } = await searchParams;
  const [attendee, allBooths] = await Promise.all([findByRedeemCode(decodeURIComponent(code)), booths()]);
  const myStation = allBooths.find((x) => x.id === session.boothId);

  if (!attendee) {
    return (
      <main className="page">
        <StaffBar session={session} current={null} stationName={myStation?.name} />
        <div className="top-row">
          <BackLink href="/staff">Find guest</BackLink>
        </div>
        <section className="notice stop">
          <strong>No guest with code {decodeURIComponent(code)}.</strong>
          <span>They may not be registered. Send them to the registration QR.</span>
        </section>
      </main>
    );
  }

  const [p, history] = await Promise.all([passport(attendee), guestHistory(attendee.id)]);
  const visitBy = new Map(history.visits.map((v) => [v.boothId, v]));
  const prizeBy = new Map(history.redemptions.map((x) => [x.tierId, x]));
  const counted = p.booths.filter((x) => x.counts);
  const latest = history.visits.at(-1);
  const latestBooth = latest ? allBooths.find((x) => x.id === latest.boothId) : undefined;
  const stampedBooth = allBooths.find((x) => x.id === Number(b));
  const showPrizes = canGivePrize(session);

  return (
    <main className="page">
      <StaffBar session={session} current={null} stationName={myStation?.name} />
      <div className="top-row">
        <BackLink href="/staff">Find guest</BackLink>
      </div>

      {s === "created" ? (
        <p className="notice" style={{ fontWeight: 600 }}>
          {stampedBooth?.name ?? "Stamp"} stamp added.
        </p>
      ) : s === "duplicate" ? (
        <p className="notice warn">They already had the {stampedBooth?.name ?? ""} stamp. Nothing changed.</p>
      ) : s === "forbidden" ? (
        <p className="notice stop">You can only add your own station&apos;s stamp.</p>
      ) : null}
      {r && PRIZE_RESULT[r] ? (
        <p className={`notice ${PRIZE_RESULT[r][1]}`} style={{ fontWeight: 600 }}>
          {PRIZE_RESULT[r][0]}
        </p>
      ) : null}

      <section className="card">
        <h2>{attendee.name}</h2>
        <dl className="facts">
          <dt>Email</dt>
          <dd>{attendee.email}</dd>
          <dt>Code</dt>
          <dd className="code" style={{ fontSize: "1.05rem" }}>
            {attendee.redeemCode}
          </dd>
          <dt>Registered</dt>
          <dd>{dayClock(attendee.createdAt)}</dd>
          <dt>Latest</dt>
          <dd>
            {latest && latestBooth
              ? `${latestBooth.name} at ${clock(latest.createdAt)} (${SOURCE[latest.source] ?? latest.source})`
              : "No stamps yet"}
          </dd>
        </dl>
        <div className={`verdict${p.complete ? " ok" : ""}`}>
          {p.done} of {p.total} stations{p.complete ? " · complete" : ""}
        </div>
        {history.deviceFlags > 0 ? (
          <p className="notice warn small">
            This card was opened on more than one phone. Not proof of anything on its own; just check the email
            carefully before giving a prize.
          </p>
        ) : null}
      </section>

      {session.role === "booth" && myStation ? (
        <section className="card">
          <h2>{myStation.name}</h2>
          {visitBy.has(myStation.id) ? (
            <p className="verdict ok">
              Stamped at {clock(visitBy.get(myStation.id)!.createdAt)}
            </p>
          ) : (
            <>
              <p className="small muted">Only if they finished the station and their tag or phone didn&apos;t work.</p>
              <form action={addStampAction}>
                <input type="hidden" name="code" value={attendee.redeemCode} />
                <input type="hidden" name="booth" value={myStation.id} />
                <button className="btn" type="submit">
                  Add {myStation.name} stamp
                </button>
              </form>
            </>
          )}
        </section>
      ) : null}

      <section className="card">
        <h2>Stamps</h2>
        <ul className="station-list">
          {counted.map((booth) => {
            const v = visitBy.get(booth.id);
            return (
              <li key={booth.id}>
                <span>
                  {v ? "✅" : "⬜"} {booth.name}
                  {v ? (
                    <span className="when">
                      <br />
                      {clock(v.createdAt)} · {SOURCE[v.source] ?? v.source}
                      {v.createdBy ? ` · ${v.createdBy}` : ""}
                    </span>
                  ) : null}
                </span>
                {!v && session.role === "admin" && canStamp(session, booth.id) ? (
                  <form action={addStampAction}>
                    <input type="hidden" name="code" value={attendee.redeemCode} />
                    <input type="hidden" name="booth" value={booth.id} />
                    <button className="btn small secondary" type="submit">
                      Add
                    </button>
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2>Prizes</h2>
        {showPrizes ? (
          <p className="verify">
            Ask them to <strong>say their email</strong>, then check it matches the one above. Don&apos;t read it
            out to them.
          </p>
        ) : null}
        <div className="tiers">
          {p.tiers.map((tier) => {
            const eligible = p.done >= tier.threshold;
            const given = prizeBy.get(tier.id);
            return (
              <div className="tier" key={tier.id}>
                <div>
                  <strong>{tier.name}</strong>
                  <span className="small muted">
                    at {tier.threshold} stamps
                    {tier.stock !== null ? ` · ${tier.stock} left` : ""}
                    {given ? ` · ${given.staffLabel === "self" ? "guest revealed it" : given.staffLabel}, ${clock(given.createdAt)}` : ""}
                  </span>
                  {tier.code ? <div className="code" style={{ fontSize: "1rem" }}>{tier.code}</div> : null}
                </div>
                {given ? (
                  <span className="pill done">Given</span>
                ) : !eligible ? (
                  <span className="pill">Not yet</span>
                ) : !showPrizes ? (
                  <span className="pill ready">Ready</span>
                ) : (
                  <form action={givePrizeAction}>
                    <input type="hidden" name="code" value={attendee.redeemCode} />
                    <input type="hidden" name="tier" value={tier.id} />
                    <button className="btn small" type="submit">
                      Mark as given
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
        {!showPrizes ? <p className="small muted">Prizes are given at the prize booth.</p> : null}
      </section>
    </main>
  );
}
