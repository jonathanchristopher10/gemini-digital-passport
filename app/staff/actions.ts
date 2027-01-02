"use server";

import { redirect } from "next/navigation";

import { hasScanPass, isLive } from "@/lib/live-code.ts";
import { booths, findByRedeemCode, logEvent, manualStamp, redeem, tiers } from "@/lib/queries.ts";
import { canGivePrize, canStamp, type StaffSession } from "@/lib/staff.ts";

import { requireStaff, staffLabel } from "./session.ts";

/** Crew go back to their home screen for the next guest; admins stay on this guest. */
function finish(session: StaffSession, code: string, result: string): never {
  redirect(session.role === "admin" ? `/staff/g/${code}?n=${result}` : `/staff?n=${result}&g=${code}`);
}

/** Crew need the guest's QR as it is right now, or a scan of it from the last 5 minutes. */
function scanned(session: StaffSession, code: string, form: FormData): boolean {
  return (
    session.role === "admin" ||
    isLive(code, String(form.get("k") ?? "")) ||
    hasScanPass(code, String(form.get("pass") ?? ""))
  );
}

/** Crew add a stamp for their own booth (admins: any booth). */
export async function addStampAction(form: FormData): Promise<void> {
  const session = await requireStaff();
  const attendee = await findByRedeemCode(String(form.get("code") ?? ""));
  if (!attendee) redirect("/staff?n=unknown");

  if (!scanned(session, attendee.redeemCode, form)) finish(session, attendee.redeemCode, "expired");

  const boothId = Number(form.get("booth"));
  const booth = (await booths()).find((b) => b.id === boothId);
  if (!booth || !canStamp(session, boothId)) finish(session, attendee.redeemCode, "forbidden");
  if (!booth.isActive && session.role !== "admin") finish(session, attendee.redeemCode, "off");

  const by = staffLabel(session, session.role === "admin" ? undefined : booth.name);
  const result = await manualStamp(attendee.id, boothId, by);
  await logEvent("manual-stamp", { booth: boothId, by, result }, attendee.id);
  finish(session, attendee.redeemCode, result);
}

/** Prize crew mark their prize as given. The database refuses a second one. */
export async function givePrizeAction(form: FormData): Promise<void> {
  const session = await requireStaff();
  const attendee = await findByRedeemCode(String(form.get("code") ?? ""));
  if (!attendee) redirect("/staff?n=unknown");

  if (!scanned(session, attendee.redeemCode, form)) finish(session, attendee.redeemCode, "expired");

  const tierId = Number(form.get("tier"));
  const tier = (await tiers()).find((x) => x.id === tierId);
  if (tier?.kind !== "physical" || !canGivePrize(session, tierId)) finish(session, attendee.redeemCode, "forbidden");

  const by = staffLabel(session, session.role === "admin" ? undefined : tier.name);
  const { status } = await redeem(attendee.id, tierId, by);
  await logEvent("redeem", { tier: tierId, by, result: status }, attendee.id);
  finish(session, attendee.redeemCode, status);
}
