import { dashboard } from "@/lib/queries.ts";
import { clock } from "@/lib/time.ts";

import { requireStaff } from "../session.ts";
import { StaffBar } from "../staff-bar.tsx";
import { boothFlagAction, tierActiveAction } from "./actions.ts";

export const dynamic = "force-dynamic";

/** Live numbers for admins. Refreshes every 20 seconds. */
export default async function DashboardPage() {
  const session = await requireStaff(["admin"]);
  const d = await dashboard();
  const complete = d.histogram.filter((h) => h.stamps >= d.byBooth.filter((b) => b.counts).length).reduce((n, h) => n + h.guests, 0);

  return (
    <main className="page wide">
      <meta httpEquiv="refresh" content="20" />
      <StaffBar session={session} current="dashboard" />
      <h1 style={{ fontSize: "2rem" }}>Dashboard</h1>

      <div className="grid">
        <Stat label="Guests registered" value={d.attendees} />
        <Stat label="Stamps given" value={d.stamps} />
        <Stat label="Cards complete" value={complete} />
        <Stat label="Prizes given" value={d.tiers.reduce((n, t) => n + t.claimed, 0)} />
        <Stat label="Coach's card tips viewed" value={d.prompt.views} />
        <Stat label="Guests who opened a card" value={d.prompt.guestsWhoViewed} />
      </div>

      <section className="card">
        <h2>Stations</h2>
        <table>
          <thead>
            <tr>
              <th>Station</th>
              <th>Stamps</th>
              <th>Giving stamps</th>
              <th>Counts toward card</th>
            </tr>
          </thead>
          <tbody>
            {d.byBooth.map((b) => (
              <tr key={b.id}>
                <td>{b.name}</td>
                <td>{b.stamps}</td>
                <td>
                  <Toggle action={boothFlagAction} id={b.id} flag="active" on={b.isActive} onText="On" offText="Off" />
                </td>
                <td>
                  <Toggle action={boothFlagAction} id={b.id} flag="counts" on={b.counts} onText="Yes" offText="Dropped" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small muted">
          Off: the station stops giving stamps. Dropped: it no longer counts for anyone, so nobody is stuck one
          stamp short.
        </p>
      </section>

      <div className="grid">
        <section className="card">
          <h2>Prizes</h2>
          <table>
            <thead>
              <tr>
                <th>Tier</th>
                <th>Claimed</th>
                <th>Left</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {d.tiers.map((t) => (
                <tr key={t.id}>
                  <td>
                    {t.name} <span className="muted">({t.threshold})</span>
                  </td>
                  <td>{t.claimed}</td>
                  <td>{t.kind === "promo_code" ? `${t.codesLeft} codes` : t.stock ?? "∞"}</td>
                  <td>
                    <form action={tierActiveAction}>
                      <input type="hidden" name="tier" value={t.id} />
                      <input type="hidden" name="value" value={String(!t.isActive)} />
                      <button className={`btn small ${t.isActive ? "danger" : "secondary"}`} type="submit">
                        {t.isActive ? "Close" : "Open"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Guests by stamp count</h2>
          <table>
            <tbody>
              {d.histogram.map((h) => (
                <tr key={h.stamps}>
                  <td>{h.stamps} stamps</td>
                  <td>{h.guests} guests</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card">
        <h2>Most-read tips</h2>
        <table>
          <thead>
            <tr>
              <th>Tip</th>
              <th>Station</th>
              <th>Views</th>
              <th>Copies</th>
            </tr>
          </thead>
          <tbody>
            {d.topPrompts.map((p, i) => (
              <tr key={i}>
                <td>{p.title}</td>
                <td>{p.booth}</td>
                <td>{p.views}</td>
                <td>{p.copies}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Recent events</h2>
        <table>
          <tbody>
            {d.recent.map((e, i) => (
              <tr key={i}>
                <td className="small muted">{clock(e.createdAt)}</td>
                <td>{e.kind}</td>
                <td className="small muted">{e.detail ? JSON.stringify(e.detail) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card">
      <span className="small muted">{label}</span>
      <span className="stat">{value}</span>
    </div>
  );
}

function Toggle({
  action,
  id,
  flag,
  on,
  onText,
  offText,
}: {
  action: (f: FormData) => Promise<void>;
  id: number;
  flag: string;
  on: boolean;
  onText: string;
  offText: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="booth" value={id} />
      <input type="hidden" name="flag" value={flag} />
      <input type="hidden" name="value" value={String(!on)} />
      <button className={`btn small ${on ? "secondary" : "danger"}`} type="submit">
        {on ? onText : offText}
      </button>
    </form>
  );
}
