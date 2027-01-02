import { redirect } from "next/navigation";

import { unitCount } from "@/lib/queries.ts";

import { AutoRefresh } from "./auto-refresh.tsx";
import { CrewBar, Note } from "./parts.tsx";
import { requireStaff, unitOf } from "./session.ts";

export const dynamic = "force-dynamic";

/** Home for booth and prize crew: their count, what just happened, and one button. */
export default async function CrewHomePage({
  searchParams,
}: {
  searchParams: Promise<{ n?: string; g?: string }>;
}) {
  const session = await requireStaff();
  const unit = await unitOf(session);
  if (!unit) redirect("/staff/dashboard");

  const { n, g } = await searchParams;
  const count = await unitCount(unit.kind === "booth" ? { boothId: unit.id } : { tierId: unit.id });
  const stock = unit.left === null ? null : unit.left + count;

  return (
    <main className="screen crew">
      <AutoRefresh seconds={8} />
      <CrewBar label={`${session.name}, crew`} />
      <h1>{unit.name}</h1>
      <div className="count" style={{ background: unit.color.bg, color: unit.color.ink }}>
        <strong>{count}</strong>
        <span>{unit.kind === "booth" ? "guests stamped" : "guests redeemed"}</span>
      </div>
      {stock !== null ? (
        <div className="stock">
          <p>
            <span>Stock left</span>
            <span>
              <b>{unit.left}</b> of {stock}
            </span>
          </p>
          <div>
            <i style={{ width: `${stock ? (unit.left! / stock) * 100 : 0}%` }} />
          </div>
        </div>
      ) : null}
      <div className="note-space">
        <Note result={n} guest={g} />
      </div>
      {unit.shut ? (
        <p className="btn big off">{unit.shut}</p>
      ) : (
        <a className="btn big" href="/staff/find">
          Find a guest
        </a>
      )}
    </main>
  );
}
