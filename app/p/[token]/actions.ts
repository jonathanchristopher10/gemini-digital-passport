"use server";

import { redirect } from "next/navigation";

import { findByToken, redeem, tiers } from "@/lib/queries.ts";
import { isValidToken } from "@/lib/token.ts";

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
