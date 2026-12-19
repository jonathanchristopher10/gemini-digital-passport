"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { roleForPasscode, signStaffToken, staffCookie } from "@/lib/staff.ts";

export interface LoginState {
  error?: string;
}

export async function staffLoginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const passcode = String(form.get("passcode") ?? "");
  const label = String(form.get("label") ?? "").trim();
  const next = String(form.get("next") ?? "");

  if (label.length < 2) return { error: "Enter your desk or name, e.g. Prize desk 1." };
  const role = roleForPasscode(passcode);
  if (!role) return { error: "Wrong passcode." };

  (await cookies()).set(staffCookie(await signStaffToken(role, label)));
  const safeNext = next.startsWith("/staff/") ? next : null;
  redirect(safeNext ?? (role === "admin" ? "/staff/dashboard" : "/staff/redeem"));
}
