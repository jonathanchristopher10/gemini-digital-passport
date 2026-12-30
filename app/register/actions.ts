"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { isLang, type Lang, t } from "@/lib/i18n.ts";
import { createAttendee } from "@/lib/queries.ts";
import { PENDING_COOKIE, readPending, safeNext } from "@/lib/sign-in.ts";
import { sessionCookie } from "@/lib/token.ts";

/** Bump when the consent text changes; stored with each guest. */
const CONSENT_VERSION = "2026-12-v5"; // v5: Google account ID and nickname, no email

/** "Your HYROX goal", stored in the interest column. */
const INTERESTS = new Set(["first", "faster", "curious"]);

export interface RegisterState {
  error?: string;
  field?: "name" | "consent";
}

/** Second step for a new guest: Google has said who they are, now a nickname. */
export async function registerAction(_prev: RegisterState, form: FormData): Promise<RegisterState> {
  const langRaw = String(form.get("lang") ?? "en");
  const lang: Lang = isLang(langRaw) ? langRaw : "en";
  const s = t(lang);

  const jar = await cookies();
  const pending = readPending(jar.get(PENDING_COOKIE)?.value);
  if (!pending) redirect(`/register?lang=${lang}&e=expired`);

  const name = String(form.get("name") ?? "").trim();
  const interestRaw = String(form.get("interest") ?? "");
  if (name.length < 2 || name.length > 40) return { error: s.errName, field: "name" };
  if (form.get("consent") !== "yes") return { error: s.errConsent, field: "consent" };

  // If the account already has a card (a double tap on the button), this
  // returns that card. Safe: Google has confirmed the account is theirs.
  const attendee = await createAttendee({
    googleSub: pending.sub,
    name,
    lang,
    interest: INTERESTS.has(interestRaw) ? interestRaw : null,
    consentVersion: CONSENT_VERSION,
    did: String(form.get("did") ?? "").slice(0, 64) || null,
  });

  jar.set(sessionCookie(attendee.token));
  jar.delete(PENDING_COOKIE);
  redirect(safeNext(pending.next) ?? `/p/${attendee.token}`);
}
