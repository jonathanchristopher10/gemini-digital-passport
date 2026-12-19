"use server";

import { revalidatePath } from "next/cache";

import { logEvent, setBoothFlags, setTierActive } from "@/lib/queries.ts";

import { requireStaff, staffLabel } from "../session.ts";

export async function boothFlagAction(form: FormData): Promise<void> {
  const session = await requireStaff(["admin"]);
  const id = Number(form.get("booth"));
  const flag = String(form.get("flag"));
  const value = form.get("value") === "true";
  if (flag === "active") await setBoothFlags(id, { isActive: value });
  if (flag === "counts") await setBoothFlags(id, { counts: value });
  await logEvent("booth-flag", { booth: id, flag, value, by: staffLabel(session) });
  revalidatePath("/staff/dashboard");
}

export async function tierActiveAction(form: FormData): Promise<void> {
  const session = await requireStaff(["admin"]);
  const id = Number(form.get("tier"));
  const value = form.get("value") === "true";
  await setTierActive(id, value);
  await logEvent("tier-flag", { tier: id, value, by: staffLabel(session) });
  revalidatePath("/staff/dashboard");
}
