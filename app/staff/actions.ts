"use server";

import { redirect } from "next/navigation";

import { booths, findByRedeemCode, logEvent, manualStamp, redeem } from "@/lib/queries.ts";
import { canGivePrize, canStamp } from "@/lib/staff.ts";

import { requireStaff, staffLabel } from "./session.ts";

/** QR fallback: crew add a stamp for their own station (admins: any station). */
export async function addStampAction(form: FormData): Promise<void> {
  const session = await requireStaff();
  const code = String(form.get("code") ?? "");
  const boothId = Number(form.get("booth"));
  const attendee = await findByRedeemCode(code);
  if (!attendee) redirect("/staff");

  const station = (await booths()).find((b) => b.id === boothId);
  if (!station || !canStamp(session, boothId)) redirect(`/staff/g/${attendee.redeemCode}?s=forbidden`);

  const label = staffLabel(session, station.name);
  const result = await manualStamp(attendee.id, boothId, label);
  await logEvent("manual-stamp", { booth: boothId, by: label, result }, attendee.id);
  redirect(`/staff/g/${attendee.redeemCode}?s=${result}&b=${boothId}`);
}

/** Prize crew mark a prize as given. The database refuses a second one. */
export async function givePrizeAction(form: FormData): Promise<void> {
  const session = await requireStaff();
  const code = String(form.get("code") ?? "");
  const tierId = Number(form.get("tier"));
  const attendee = await findByRedeemCode(code);
  if (!attendee) redirect("/staff");
  if (!canGivePrize(session)) redirect(`/staff/g/${attendee.redeemCode}?r=forbidden`);

  const r = await redeem(attendee.id, tierId, staffLabel(session));
  redirect(`/staff/g/${attendee.redeemCode}?r=${r.status}`);
}
