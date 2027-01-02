"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { booths, logEvent, tiers } from "@/lib/queries.ts";
import { roleForPasscode, signStaffToken, STAFF_COOKIE, staffCookie } from "@/lib/staff.ts";

import { staffLabel } from "../session.ts";

export interface LoginState {
  error?: string;
}

/** `job` is "booth:<id>", "prize:<id>" or "admin". The password must be that role's. */
export async function staffLoginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const [role, rawId] = String(form.get("job") ?? "").split(":");
  const name = String(form.get("name") ?? "").trim().slice(0, 40);
  const next = String(form.get("next") ?? "");

  if (role !== "booth" && role !== "prize" && role !== "admin") return { error: "Choose your booth or role." };
  if (name.length < 2) return { error: "Enter your name." };
  if (roleForPasscode(String(form.get("passcode") ?? "")) !== role) {
    await logEvent("staff-login-failed", { by: name });
    return { error: "Wrong password for this booth or role." };
  }

  const id = Number(rawId);
  const unit =
    role === "booth"
      ? (await booths()).find((b) => b.id === id && b.counts)
      : role === "prize"
        ? (await tiers()).find((x) => x.id === id && x.kind === "physical")
        : undefined;
  if (role !== "admin" && !unit) return { error: "Choose your booth or role." };

  const session = { role, name, boothId: role === "booth" ? id : null, tierId: role === "prize" ? id : null } as const;
  (await cookies()).set(staffCookie(await signStaffToken(session)));
  await logEvent("staff-login", { by: staffLabel(session, unit?.name) });
  // Only same-site staff paths, so the login can't be used as an open redirect.
  redirect(next.startsWith("/staff/") ? next : role === "admin" ? "/staff/dashboard" : "/staff");
}

export async function signOutAction(): Promise<void> {
  (await cookies()).delete(STAFF_COOKIE);
  redirect("/staff/login");
}
