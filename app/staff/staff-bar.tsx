import { ROLE_LABEL, type StaffSession } from "@/lib/staff.ts";

import { BrandMark } from "../ui.tsx";
import { signOutAction } from "./login/actions.ts";

/**
 * Top bar on every staff page: who is signed in, and the same few links.
 * This is the staff "back button": Find guest is always one tap away.
 */
export function StaffBar({
  session,
  current,
  stationName,
}: {
  session: StaffSession;
  current: "find" | "dashboard" | null;
  stationName?: string;
}) {
  const role =
    session.role === "booth" ? `${stationName ?? "Station"} crew` : ROLE_LABEL[session.role];
  return (
    <header className="staff-bar">
      <div className="staff-bar-top">
        <BrandMark href="/staff" />
        <span className="role-chip" title={`${session.name} · ${role}`}>
          {session.name} · {role}
        </span>
      </div>
      <nav className="staff-nav" aria-label="Staff">
        <a href="/staff" aria-current={current === "find" ? "page" : undefined}>
          Find guest
        </a>
        {session.role === "admin" ? (
          <a href="/staff/dashboard" aria-current={current === "dashboard" ? "page" : undefined}>
            Dashboard
          </a>
        ) : null}
        <form action={signOutAction}>
          <button type="submit" className="signout">
            Sign out
          </button>
        </form>
      </nav>
    </header>
  );
}
