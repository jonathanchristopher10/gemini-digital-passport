import { dashboard } from "@/lib/queries.ts";

import { boothFlagAction, tierActiveAction } from "./actions.ts";

export const dynamic = "force-dynamic";

/** Live numbers for the coordinator. Refreshes every 20 seconds. */
export default async function DashboardPage() {
  const d = await dashboard();
  const promptsPerGuest = d.attendees ? (d.prompt.opens / d.attendees).toFixed(2) : "0";

  return (
    <main className="page wide">
      <meta httpEquiv="refresh" content="20" />
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ fontSize: "1.7rem" }}>Dashboard</h1>
        <a href="/staff/redeem">Prize desk</a>
      </div>

      <div className="grid">
        <Stat label="Guests registered" value={d.attendees} />
        <Stat label="Stamps given" value={d.stamps} />
        <Stat label="Prompts opened in Gemini" value={d.prompt.opens} />
        <Stat label="Prompt copies / views" value={`${d.prompt.copies} / ${d.prompt.views}`} />
        <Stat label="Guests who opened a prompt" value={d.prompt.guestsWhoOpened} />
        <Stat label="Opens per guest" value={promptsPerGuest} />
      </div>

      <section className="card">
        <h2>Booths</h2>
        <table>
          <thead>
            <tr>
              <th>Booth</th>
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
          Off: the booth stops giving stamps. Dropped: it no longer counts for anyone, so nobody is stuck one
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
        <h2>Top prompts</h2>
        <table>
          <thead>
            <tr>
              <th>Prompt</th>
              <th>Booth</th>
              <th>Opens</th>
              <th>Copies</th>
            </tr>
          </thead>
          <tbody>
            {d.topPrompts.map((p, i) => (
              <tr key={i}>
                <td>{p.title}</td>
                <td>{p.booth}</td>
                <td>{p.opens}</td>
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
                <td className="small muted">{new Date(e.createdAt).toLocaleTimeString()}</td>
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
