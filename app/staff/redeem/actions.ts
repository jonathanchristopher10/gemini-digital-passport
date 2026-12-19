"use server";

import { redirect } from "next/navigation";

import { logEvent, manualStamp, redeem } from "@/lib/queries.ts";

import { requireStaff } from "../session.ts";

export async function givePrizeAction(form: FormData): Promise<void> {
  const session = await requireStaff();
  const attendeeId = Number(form.get("attendee"));
  const tierId = Number(form.get("tier"));
  const r = await redeem(attendeeId, tierId, session.label);
  redirect(`/staff/redeem?id=${attendeeId}&r=${r.status}`);
}

export async function manualStampAction(form: FormData): Promise<void> {
  const session = await requireStaff();
  const attendeeId = Number(form.get("attendee"));
  const boothId = Number(form.get("booth"));
  const result = await manualStamp(attendeeId, boothId, session.label);
  await logEvent("manual-stamp", { booth: boothId, by: session.label, result }, attendeeId);
  redirect(`/staff/redeem?id=${attendeeId}&s=${result}`);
}
