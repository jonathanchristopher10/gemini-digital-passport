import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { STAFF_COOKIE, verifyStaffToken, type StaffSession } from "@/lib/staff.ts";

/**
 * Re-check the staff cookie inside server actions. Middleware guards page
 * loads, but a server action is a POST that must check for itself.
 */
export async function requireStaff(role: "staff" | "admin" = "staff"): Promise<StaffSession> {
  const session = await verifyStaffToken((await cookies()).get(STAFF_COOKIE)?.value);
  if (!session) redirect("/staff/login");
  if (role === "admin" && session.role !== "admin") redirect("/staff/redeem");
  return session;
}
