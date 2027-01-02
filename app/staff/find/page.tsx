import { redirect } from "next/navigation";

import { findByRedeemCode } from "@/lib/queries.ts";
import { isValidRedeemCode } from "@/lib/token.ts";

import { CrewBar } from "../parts.tsx";
import { requireStaff, unitOf } from "../session.ts";
import { Scanner } from "./scanner.tsx";

export const dynamic = "force-dynamic";

/** Scan the guest's QR, or type the passport code under it. */
export default async function FindGuestPage({
  searchParams,
}: {
  searchParams: Promise<{ by?: string; q?: string }>;
}) {
  const session = await requireStaff();
  const unit = await unitOf(session);
  if (unit?.shut) redirect("/staff");

  const { by, q = "" } = await searchParams;
  const typing = by === "code";
  const code = q.toUpperCase().replace(/\s+/g, "");
  if (isValidRedeemCode(code) && (await findByRedeemCode(code))) redirect(`/staff/g/${code}`);

  return (
    <main className="screen crew">
      <CrewBar label={unit?.name ?? "Admin"} back="/staff" />
      <h1 className="h-small">Find a guest</h1>
      <nav className="segments" aria-label="How to find the guest">
        <a href="/staff/find" aria-current={typing ? undefined : "page"}>
          Scan QR code
        </a>
        <a href="/staff/find?by=code" aria-current={typing ? "page" : undefined}>
          Passport code
        </a>
      </nav>
      {typing ? (
        <form method="get" className="form">
          <p className="muted">Use the 6 characters under the guest&apos;s QR code</p>
          <input type="hidden" name="by" value="code" />
          <label>
            Passport code
            <input
              name="q"
              defaultValue={q}
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="e.g. K7M4RX"
              required
            />
          </label>
          {q ? (
            <p className="error" role="alert">
              No guest has the code {q}. Check it and try again.
            </p>
          ) : null}
          <button className="btn end" type="submit">
            Verify code
          </button>
        </form>
      ) : (
        <Scanner boothId={unit?.kind === "booth" ? unit.id : null} />
      )}
    </main>
  );
}
