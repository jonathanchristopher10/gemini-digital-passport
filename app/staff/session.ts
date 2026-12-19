import { cookies } from "next/headers";
import { redirect } from "next/navigation";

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

/** "Budi · SkiErg crew", stored with stamps and prizes so the trail shows who did what. */
export function staffLabel(session: StaffSession, boothName?: string): string {
  if (session.role === "booth") return `${session.name} · ${boothName ?? "station"} crew`;
  if (session.role === "prize") return `${session.name} · prize crew`;
  return `${session.name} · admin`;
}
