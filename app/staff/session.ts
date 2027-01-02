import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { BOOTH_COLORS } from "@/lib/booth-colors.ts";
import { booths, tiers } from "@/lib/queries.ts";
import { STAFF_COOKIE, verifyStaffToken, type StaffRole, type StaffSession } from "@/lib/staff.ts";

/**
 * Re-check the staff cookie inside pages and server actions. Middleware
 * guards page loads, but a server action is a POST that must check for itself.
 */
export async function requireStaff(roles?: StaffRole[]): Promise<StaffSession> {
  const session = await verifyStaffToken((await cookies()).get(STAFF_COOKIE)?.value);
  if (!session) redirect("/staff/login");
  if (roles && !roles.includes(session.role)) redirect("/staff");
  return session;
}

/** "Budi, Studio Niat", stored with stamps and prizes so the trail shows who did what. */
export const staffLabel = (session: StaffSession, unitName = "Admin"): string => `${session.name}, ${unitName}`;

/** The one booth or prize this crew member works on. */
export interface Unit {
  kind: "booth" | "prize";
  id: number;
  name: string;
  color: { bg: string; ink: string };
  /** Why nothing can be given right now, or null when it's open. */
  shut: string | null;
  /** Prizes with a limited stock only. */
  left: number | null;
}

/** Null for admins, who work on all of them. */
export async function unitOf(session: StaffSession): Promise<Unit | null> {
  if (session.role === "booth") {
    const all = (await booths()).filter((b) => b.counts);
    const at = all.findIndex((b) => b.id === session.boothId);
    if (at < 0) redirect("/staff/login"); // the booth is gone: pick again
    return {
      kind: "booth",
      id: all[at].id,
      name: all[at].name,
      color: BOOTH_COLORS[at % BOOTH_COLORS.length],
      shut: all[at].isActive ? null : "Turned off by admin",
      left: null,
    };
  }
  if (session.role === "prize") {
    const tier = (await tiers()).find((x) => x.id === session.tierId);
    if (!tier) redirect("/staff/login");
    return {
      kind: "prize",
      id: tier.id,
      name: tier.name,
      color: { bg: "#E8F0FE", ink: "#1F1F1F" },
      shut: !tier.isActive ? "Turned off by admin" : tier.stock === 0 ? "Out of stock" : null,
      left: tier.stock,
    };
  }
  return null;
}
