"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { booths, logEvent } from "@/lib/queries.ts";
import { roleForPasscode, signStaffToken, staffCookie } from "@/lib/staff.ts";

export interface LoginState {
  error?: string;
}

export async function staffLoginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const passcode = String(form.get("passcode") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const boothRaw = Number(form.get("booth") ?? 0);
  const next = String(form.get("next") ?? "");

  if (name.length < 2) return { error: "Enter your name, so the log shows who did what." };
  const role = roleForPasscode(passcode);
  if (!role) {
    await logEvent("staff-login-failed", { name: name.slice(0, 40) });
    return { error: "Wrong passcode." };
  }

  let boothId: number | null = null;
  if (role === "booth") {
    const station = (await booths()).find((b) => b.id === boothRaw);
    if (!station) return { error: "Station crew: pick the station you are working at." };
    boothId = station.id;
  }

  (await cookies()).set(staffCookie(await signStaffToken({ role, name, boothId })));
  // Only same-site staff paths, so the login can't be used as an open redirect.
  const safeNext = next.startsWith("/staff/") && !next.startsWith("//") ? next : "/staff";
  redirect(safeNext);
}

export async function signOutAction(): Promise<void> {
  (await cookies()).delete("staff");
  redirect("/staff/login");
}
