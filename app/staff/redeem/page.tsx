import { findById, passport, searchAttendees } from "@/lib/queries.ts";

import { givePrizeAction, manualStampAction } from "./actions.ts";

export const dynamic = "force-dynamic";

const RESULT_TEXT: Record<string, [string, string]> = {
  ok: ["Prize given. Hand it over.", "ok"],
  already: ["Already claimed. Do NOT give a second prize.", "stop"],
  not_eligible: ["Not enough stamps for this prize.", "warn"],
  out_of_stock: ["This prize is out of stock.", "stop"],
  tier_closed: ["This prize tier is closed.", "warn"],
  no_codes: ["No codes left for this tier.", "stop"],
};

/** Prize desk: find the guest, check their email out loud, give a tier. */
export default async function RedeemPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; id?: string; r?: string; s?: string }>;
}) {
  const { q = "", id, r, s } = await searchParams;
  const results = q ? await searchAttendees(q) : [];
  const attendee = id ? await findById(Number(id)) : null;
  const p = attendee ? await passport(attendee) : null;

  return (
    <main className="page">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ fontSize: "1.6rem" }}>Prize desk</h1>
        <a className="small" href="/staff/dashboard">
          Dashboard
        </a>
      </div>

      <form method="get" className="card">
        <label>
          Prize desk code, name or email
          <input name="q" defaultValue={q} autoFocus autoCapitalize="characters" />
        </label>
        <button className="btn" type="submit">
          Search
        </button>
      </form>

      {q && !attendee ? (
        <section className="card">
          {results.length === 0 ? <p className="muted">No guest found.</p> : null}
          {results.map((a) => (
            <a key={a.id} href={`/staff/redeem?id=${a.id}`} className="tier" style={{ color: "inherit", textDecoration: "none" }}>
              <span>
                <strong>{a.name}</strong>
                <br />
                <span className="small muted">{a.email}</span>
              </span>
              <span className="code" style={{ fontSize: "1rem" }}>
                {a.redeemCode}
              </span>
            </a>
          ))}
        </section>
      ) : null}

      {attendee && p ? (
        <>
          {r && RESULT_TEXT[r] ? (
            <p className={`notice ${RESULT_TEXT[r][1]}`} style={{ fontWeight: 600 }}>
              {RESULT_TEXT[r][0]}
            </p>
          ) : null}
          {s ? <p className="notice">{s === "created" ? "Stamp added." : "They already had that stamp."}</p> : null}

          <section className="card">
            <h2>{attendee.name}</h2>
            <p>
              Ask them to <strong>say their email</strong>. It must match:{" "}
              <strong>{attendee.email}</strong>
            </p>
            <p className="small muted">
              code {attendee.redeemCode} · {p.done}/{p.total} stamps
            </p>
          </section>

          <section className="card">
            <h2>Prizes</h2>
            {p.tiers.map((tier) => {
              const eligible = p.done >= tier.threshold;
              return (
                <div className="tier" key={tier.id}>
                  <span>
                    <strong>{tier.name}</strong>
                    <br />
                    <span className="small muted">
                      at {tier.threshold} stamps
                      {tier.stock !== null ? ` · ${tier.stock} left` : ""}
                    </span>
                  </span>
                  {tier.claimed ? (
                    <span className="pill done">Claimed</span>
                  ) : !eligible ? (
                    <span className="pill">Not yet</span>
                  ) : tier.kind === "promo_code" ? (
                    <span className="pill ready">Guest reveals it on their phone</span>
                  ) : (
                    <form action={givePrizeAction}>
                      <input type="hidden" name="attendee" value={attendee.id} />
                      <input type="hidden" name="tier" value={tier.id} />
                      <button className="btn small" type="submit">
                        Give prize
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </section>

          {p.done < p.total ? (
          <section className="card">
            <h2>Add a stamp by hand</h2>
            <p className="small muted">Only when the phone has no NFC or a tag fails, and the guest did the activity.</p>
            <form action={manualStampAction} className="row">
              <input type="hidden" name="attendee" value={attendee.id} />
              <select name="booth" style={{ flex: 1 }}>
                {p.booths
                  .filter((b) => !b.stamped)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
              </select>
              <button className="btn small secondary" type="submit">
                Add stamp
              </button>
            </form>
          </section>
          ) : null}
        </>
      ) : null}
    </main>
  );
}
