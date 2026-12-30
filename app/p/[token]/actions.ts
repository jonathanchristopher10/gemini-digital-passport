"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { barcodeSvg } from "@/lib/barcode.ts";
import { findByToken, redeem, tiers, voucherFor } from "@/lib/queries.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

/**
 * The guest reveals their own digital code (e.g. a race discount). Physical
 * prizes are only marked as given by prize crew, never here.
 */
export async function claimCodeAction(form: FormData): Promise<void> {
  const token = String(form.get("token") ?? "");
  const tierId = Number(form.get("tier"));
  if (!isValidToken(token) || !Number.isInteger(tierId)) redirect("/");

  const attendee = await findByToken(token);
  if (!attendee) redirect("/register");

  const tier = (await tiers()).find((x) => x.id === tierId);
  if (!tier || tier.kind !== "promo_code") redirect(`/p/${token}`);

  const r = await redeem(attendee.id, tierId, "self");
  const problem = r.status === "ok" || r.status === "already" ? "" : `?e=${r.status}`;
  redirect(`/p/${token}${problem}`);
}

/** The guest taps Claim on a gift. Null: not earned, sold out or already given. */
export async function voucherAction(token: string, tierId: number): Promise<{ code: string; svg: string } | null> {
  if (!isValidToken(token) || !Number.isInteger(tierId)) return null;
  if ((await cookies()).get(PID_COOKIE)?.value !== token) return null;
  const attendee = await findByToken(token);
  const code = attendee ? await voucherFor(attendee.id, tierId) : null;
  return code ? { code, svg: barcodeSvg(code) } : null;
}
