import { redirect } from "next/navigation";

import { booths, findByRedeemCode } from "@/lib/queries.ts";
import { isValidRedeemCode } from "@/lib/token.ts";

import { requireStaff } from "./session.ts";
import { StaffBar } from "./staff-bar.tsx";

export const dynamic = "force-dynamic";

/**
 * Staff home, for every role: find a guest by QR or card code.
 * Scanning a guest's QR with the phone camera skips this page and opens the
 * guest directly.
 */
export default async function FindGuestPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireStaff();
  const { q = "" } = await searchParams;
  const query = q.trim();

  // An exact card code goes straight to the guest.
  const code = query.toUpperCase().replace(/\s+/g, "");
  if (isValidRedeemCode(code) && (await findByRedeemCode(code))) redirect(`/staff/g/${code}`);

  const allBooths = await booths();
  const station = allBooths.find((b) => b.id === session.boothId);

  return (
    <main className="page">
      <StaffBar session={session} current="find" stationName={station?.name} />

      <h1 style={{ fontSize: "2rem" }}>Find guest</h1>

      <section className="notice">
        {session.role === "booth" ? (
          <span>
            <strong>Tag not working?</strong> Open your phone camera and scan the QR on the guest&apos;s
            stamp card, or type the code under it. Then tap <strong>Add {station?.name ?? "your"} stamp</strong>.
          </span>
        ) : session.role === "prize" ? (
          <span>
            Scan the QR on the guest&apos;s stamp card with your phone camera, or type the code under it.
            Check it opens on their own phone, then mark each prize as given.
          </span>
        ) : (
          <span>
            Scan a guest&apos;s QR with your phone camera, or search below. Admins can add any stamp and mark
            any prize.
          </span>
        )}
      </section>

      <form method="get" className="card">
        <label>
          Card code
          <input
            name="q"
            defaultValue={query}
            autoFocus={!query}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="e.g. K7M4RX"
          />
        </label>
        <button className="btn" type="submit">
          Search
        </button>
      </form>

      {query ? (
        <section className="card">
          <p className="muted">
            No guest has the code &ldquo;{query}&rdquo;. Check it, or ask them to sign in with Google to see their
            code.
          </p>
        </section>
      ) : null}
    </main>
  );
}
