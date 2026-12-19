"use server";

import { isLang, t, type Lang } from "@/lib/i18n.ts";
import { checkLinkLimits, emailLoginLink, recordLinkAttempt, testLoginLinks } from "@/lib/login.ts";
import { appOrigin } from "@/lib/origin.ts";
import { findByEmail } from "@/lib/queries.ts";

export interface RecoverState {
  error?: string;
  sent?: boolean;
  /** Test mode only: the link itself, or null when no guest has that email. */
  devLink?: string | null;
}

/**
 * Always answers "if that email is registered, a link is on its way", so the
 * form can't be used to check who registered.
 */
export async function recoverAction(_prev: RecoverState, form: FormData): Promise<RecoverState> {
  const langRaw = String(form.get("lang") ?? "en");
  const lang: Lang = isLang(langRaw) ? langRaw : "en";
  const s = t(lang);

  const email = String(form.get("email") ?? "").trim();
  const did = String(form.get("did") ?? "").slice(0, 64) || null;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: s.errEmail };

  if (!(await checkLinkLimits(email, did))) return { error: s.errBusy };
  await recordLinkAttempt(email, did);

  const attendee = await findByEmail(email);
  const link = attendee ? await emailLoginLink(attendee, await appOrigin()) : null;
  return testLoginLinks() ? { sent: true, devLink: link } : { sent: true };
}
