"use server";

import { revalidatePath } from "next/cache";

import { adjustStock, logEvent, setBoothActive, setTierActive } from "@/lib/queries.ts";

import { requireStaff, staffLabel } from "../session.ts";

export async function boothActiveAction(form: FormData): Promise<void> {
  const session = await requireStaff(["admin"]);
  const id = Number(form.get("id"));
  const value = form.get("value") === "true";
  await setBoothActive(id, value);
  await logEvent("booth-flag", { booth: id, value, by: staffLabel(session) });
  revalidatePath("/staff/dashboard");
}

export async function tierActiveAction(form: FormData): Promise<void> {
  const session = await requireStaff(["admin"]);
  const id = Number(form.get("id"));
  const value = form.get("value") === "true";
  await setTierActive(id, value);
  await logEvent("tier-flag", { tier: id, value, by: staffLabel(session) });
  revalidatePath("/staff/dashboard");
}

/** Saves the difference from what the admin saw, not the number itself. */
export async function stockAction(form: FormData): Promise<void> {
  const session = await requireStaff(["admin"]);
  const id = Number(form.get("id"));
  const by = Number(form.get("left")) - Number(form.get("was"));
  if (!Number.isInteger(by) || Math.abs(by) > 99_999 || by === 0) return;
  const left = await adjustStock(id, by);
  await logEvent("stock", { tier: id, left, by: staffLabel(session) });
  revalidatePath("/staff/dashboard");
}
