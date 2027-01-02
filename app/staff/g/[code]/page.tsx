import { BOOTH_COLORS } from "@/lib/booth-colors.ts";
import { isLive, scanPass } from "@/lib/live-code.ts";
import { findByRedeemCode, guestHistory, passport } from "@/lib/queries.ts";
import { clock, dayClock } from "@/lib/time.ts";

import { Check } from "../../../ui.tsx";
import { addStampAction, givePrizeAction } from "../../actions.ts";
import { CrewBar, Note } from "../../parts.tsx";
import { requireStaff, unitOf } from "../../session.ts";

export const dynamic = "force-dynamic";

const SOURCE: Record<string, string> = { nfc: "tap", manual: "by crew", sync: "offline tap" };

/**
 * One guest, opened by scanning their QR or typing their code. Booth and prize
 * crew see one button for their own job; admins see every stamp and prize.
 */
export default async function GuestPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ n?: string; k?: string }>;
}) {
  const session = await requireStaff();
  const code = decodeURIComponent((await params).code);
  const { n, k } = await searchParams;
  const [attendee, unit] = await Promise.all([findByRedeemCode(code), unitOf(session)]);

  if (!attendee) {
    return (
      <main className="screen crew">
        <CrewBar label={unit?.name ?? "Admin"} back="/staff/find" />
        <h1 className="h-small">Guest not found</h1>
        <p className="lede">No guest has the code {code}. They may not have signed in yet.</p>
        <a className="btn end" href="/staff/find">
          Find another guest
        </a>
      </main>
    );
  }

  if (unit && !isLive(attendee.redeemCode, k)) {
    return (
      <main className="screen crew">
        <CrewBar label={unit.name} back="/staff/find" />
        <h1 className="h-small">QR code expired</h1>
        <p className="lede">
          It changes every 30 seconds. Ask the guest to open it live on their own phone, then scan again. Don&apos;t
          accept a screenshot.
        </p>
        <a className="btn end" href="/staff/find">
          Scan again
        </a>
      </main>
    );
  }

  const [p, history] = await Promise.all([passport(attendee), guestHistory(attendee.id)]);
  const visitBy = new Map(history.visits.map((v) => [v.boothId, v]));
  const prizeBy = new Map(history.redemptions.map((x) => [x.tierId, x]));
  const tier = unit?.kind === "prize" ? p.tiers.find((x) => x.id === unit.id) : undefined;

  const used =
    unit?.kind === "booth" ? visitBy.get(unit.id) : unit?.kind === "prize" ? prizeBy.get(unit.id) : undefined;
  const problem = !unit
    ? null
    : used
      ? `Already ${tier ? "redeemed" : `stamped at ${unit.name}`}, ${clock(used.createdAt)}`
      : tier && p.done < tier.threshold
        ? `Needs ${tier.threshold} stamps for ${tier.name}`
        : unit.shut;

  const found = (
    <section className="found" role="status">
      <p className="ok">
        <Check size={20} width={2.2} />
        Guest found
      </p>
      <h2>Passport {attendee.redeemCode}</h2>
      <p className="muted">
        {p.done} of {p.total} stamps
        <br />
        Signed up {dayClock(attendee.createdAt)}
      </p>
      {problem ? <p className="problem">{problem}</p> : null}
      {tier && !problem && history.deviceFlags > 0 ? (
        <p className="muted">This passport was opened on more than one phone. Check it is open on their own.</p>
      ) : null}
    </section>
  );

  if (unit) {
    return (
      <main className="screen crew">
        <CrewBar label={unit.name} back="/staff/find" />
        <h1 className="h-small">{tier ? "Redeem prize" : "Add stamp"}</h1>
        {found}
        {tier && !problem ? (
          <p className="muted">
            Check the passport is open on their own phone. Then tap Redeem prize and hand it over.
          </p>
        ) : null}
        {problem ? (
          <a className="btn end" href="/staff/find">
            Find another guest
          </a>
        ) : (
          <form action={tier ? givePrizeAction : addStampAction} className="end">
            <input type="hidden" name="code" value={attendee.redeemCode} />
            <input type="hidden" name="pass" value={scanPass(attendee.redeemCode)} />
            <input type="hidden" name={tier ? "tier" : "booth"} value={unit.id} />
            <button className="btn" type="submit">
              {tier ? "Redeem prize" : "Add stamp"}
            </button>
          </form>
        )}
      </main>
    );
  }

  return (
    <main className="screen crew">
      <CrewBar label="Admin" back="/staff/find" />
      <h1 className="h-small">Guest</h1>
      {found}
      <Note result={n} />
      <section className="guest-list">
        <h2>Stamps</h2>
        <ul>
          {p.booths
            .filter((x) => x.counts)
            .map((booth, i) => {
              const v = visitBy.get(booth.id);
              return (
                <li key={booth.id}>
                  <i style={{ background: BOOTH_COLORS[i % BOOTH_COLORS.length].bg }} />
                  <div>
                    <strong>{booth.name}</strong>
                    {v ? <span>{[clock(v.createdAt), v.createdBy ?? SOURCE[v.source]].join(" · ")}</span> : null}
                  </div>
                  {v ? (
                    <span className="state ok">
                      <Check size={16} />
                      Stamped
                    </span>
                  ) : (
                    <form action={addStampAction}>
                      <input type="hidden" name="code" value={attendee.redeemCode} />
                      <input type="hidden" name="booth" value={booth.id} />
                      <button className="pill-btn" type="submit">
                        Add stamp
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
        </ul>
      </section>
      <section className="guest-list">
        <h2>Prizes</h2>
        <ul>
          {p.tiers
            .filter((x) => x.kind === "physical")
            .map((x) => {
              const given = prizeBy.get(x.id);
              return (
                <li key={x.id}>
                  <div>
                    <strong>{x.name}</strong>
                    <span>{given ? `${clock(given.createdAt)} · ${given.staffLabel}` : `${x.threshold} stamps`}</span>
                  </div>
                  {given ? (
                    <span className="state ok">
                      <Check size={16} />
                      Redeemed
                    </span>
                  ) : p.done < x.threshold ? (
                    <span className="state">Not yet</span>
                  ) : (
                    <form action={givePrizeAction}>
                      <input type="hidden" name="code" value={attendee.redeemCode} />
                      <input type="hidden" name="tier" value={x.id} />
                      <button className="pill-btn" type="submit">
                        Redeem
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
        </ul>
      </section>
    </main>
  );
}
