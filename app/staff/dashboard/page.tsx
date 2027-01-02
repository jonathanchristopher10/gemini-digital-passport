import { BOOTH_COLORS } from "@/lib/booth-colors.ts";
import { dashboard, type Dashboard } from "@/lib/queries.ts";
import { clock } from "@/lib/time.ts";

import { AutoRefresh } from "../auto-refresh.tsx";
import { CrewBar } from "../parts.tsx";
import { requireStaff } from "../session.ts";
import { boothActiveAction, tierActiveAction } from "./actions.ts";
import { Stock } from "./stock.tsx";

export const dynamic = "force-dynamic";

/** Live numbers and switches for admins. */
export default async function DashboardPage() {
  const session = await requireStaff(["admin"]);
  const d = await dashboard();
  const boothRows = d.byBooth.filter((b) => b.counts);
  const gifts = d.tiers.filter((x) => x.kind === "physical");

  return (
    <div className="dash-bg">
      <main className="dash">
        <AutoRefresh seconds={15} />
        <header>
          <CrewBar label={`${session.name}, Admin`} />
          <div className="dash-title">
            <h1>Dashboard</h1>
            <a className="btn" href="/staff/find">
              Find a guest
            </a>
          </div>
        </header>

        <div className="kpis">
          <Kpi label="Passport sign-ups" value={d.attendees} />
          <Kpi label="Stamps given" value={boothRows.reduce((n, b) => n + b.stamps, 0)} />
          <Kpi label="Prizes redeemed" value={gifts.reduce((n, x) => n + x.claimed, 0)} />
        </div>

        <div className="panels">
          <section>
            <h2>Booths</h2>
            <table>
              <thead>
                <tr>
                  <th scope="col">Booth</th>
                  <th scope="col">Stamped</th>
                  <th scope="col">Stamps</th>
                </tr>
              </thead>
              <tbody>
                {boothRows.map((b, i) => (
                  <tr key={b.id}>
                    <th scope="row">
                      <i style={{ background: BOOTH_COLORS[i % BOOTH_COLORS.length].bg }} />
                      {b.name}
                    </th>
                    <td>{b.stamps}</td>
                    <td>
                      <Switch action={boothActiveAction} id={b.id} on={b.isActive} label={`${b.name} stamps`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section>
            <h2>Prizes</h2>
            <table>
              <thead>
                <tr>
                  <th scope="col">Prize</th>
                  <th scope="col">Redeemed</th>
                  <th scope="col">Left</th>
                  <th scope="col">Redeeming</th>
                </tr>
              </thead>
              <tbody>
                {gifts.map((x) => (
                  <tr key={x.id}>
                    <th scope="row">
                      <div>
                        {x.name}
                        <small>{x.threshold} stamps</small>
                      </div>
                    </th>
                    <td>{x.claimed}</td>
                    <td>{x.stock === null ? "No limit" : <Stock id={x.id} name={x.name} left={x.stock} />}</td>
                    <td>
                      <Switch action={tierActiveAction} id={x.id} on={x.isActive} label={`${x.name} redeeming`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <section>
          <h2>Last activity</h2>
          <ul className="activity">
            {d.recent.map((e, i) => (
              <li key={i}>
                <time>{clock(e.createdAt)}</time>
                <span>{describe(e, d)}</span>
                <span>{String(e.detail.by ?? e.detail.name ?? "")}</span>
              </li>
            ))}
            {d.recent.length ? null : <li>Nothing yet</li>}
          </ul>
        </section>

        <section>
          <h2>Guests by stamps</h2>
          <table>
            <tbody>
              {Array.from({ length: boothRows.length + 1 }, (_, n) => (
                <tr key={n}>
                  <th scope="row">{n === 1 ? "1 stamp" : `${n} stamps`}</th>
                  <td>{d.histogram.find((h) => h.stamps === n)?.guests ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}

function describe({ kind, detail, guest }: Dashboard["recent"][number], d: Dashboard): string {
  const booth = d.byBooth.find((b) => b.id === detail.booth)?.name ?? "Booth";
  const prize = d.tiers.find((x) => x.id === detail.tier)?.name ?? "Prize";
  const onOff = detail.value ? "on" : "off";
  switch (kind) {
    case "staff-login":
      return "Logged in";
    case "staff-login-failed":
      return "Wrong password";
    case "manual-stamp":
      return detail.result === "created" ? `${booth} stamp added to guest ${guest}` : `Guest ${guest} already had ${booth}`;
    case "redeem":
      return detail.result === "ok"
        ? `${prize} redeemed by guest ${guest}`
        : `${prize} refused for guest ${guest} (${String(detail.result).replaceAll("_", " ")})`;
    case "booth-flag":
      return `${booth} stamps turned ${onOff}`;
    case "tier-flag":
      return `${prize} redeeming turned ${onOff}`;
    case "stock":
      return `${prize} stock set to ${detail.left}`;
    default:
      return kind;
  }
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value.toLocaleString("en-US")}</strong>
    </div>
  );
}

function Switch({
  action,
  id,
  on,
  label,
}: {
  action: (form: FormData) => Promise<void>;
  id: number;
  on: boolean;
  label: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="value" value={String(!on)} />
      <button type="submit" role="switch" aria-checked={on} aria-label={label} className="switch">
        {on ? "On" : "Off"}
        <i />
      </button>
    </form>
  );
}
