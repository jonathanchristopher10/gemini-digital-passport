"use server";

import { cookies } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";

import { isLang, type Lang, t } from "@/lib/i18n.ts";
import { checkLinkLimits, emailLoginLink, recordLinkAttempt, testLoginLinks } from "@/lib/login.ts";
import { sendWelcome } from "@/lib/email.ts";
import { appOrigin } from "@/lib/origin.ts";
import { maskEmail } from "@/lib/phone.ts";
import { createAttendee, logEvent } from "@/lib/queries.ts";
import { sessionCookie } from "@/lib/token.ts";

/** Bump when the consent text changes; stored with each guest. */
const CONSENT_VERSION = "2026-12-v4"; // v2: no phone. v3: welcome + recap emails. v4: HYROX wording

/** "Your HYROX goal", stored in the interest column. */
const INTERESTS = new Set(["first", "faster", "curious"]);

export interface RegisterState {
  error?: string;
  field?: "name" | "email" | "consent";
  /** Set when the email already has a passport. */
  sentTo?: string;
  /** Test mode only: the login link, shown on screen. */
  devLink?: string;
}

export async function registerAction(
  _prev: RegisterState,
  form: FormData,
): Promise<RegisterState> {
  const langRaw = String(form.get("lang") ?? "en");
  const lang: Lang = isLang(langRaw) ? langRaw : "en";
  const s = t(lang);

  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const interestRaw = String(form.get("interest") ?? "");
  const interest = INTERESTS.has(interestRaw) ? interestRaw : null;
  const did = String(form.get("did") ?? "").slice(0, 64) || null;

  if (name.length < 2 || name.length > 80) return { error: s.errName, field: "name" };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) {
    return { error: s.errEmail, field: "email" };
  }
  if (form.get("consent") !== "yes") return { error: s.errConsent, field: "consent" };

  const result = await createAttendee({
    name,
    email,
    lang,
    interest,
    consentVersion: CONSENT_VERSION,
    did,
  });

  if ("existing" in result) {
    // Never hand over an existing passport here. Send a login link to the
    // email on file instead; only its owner can open it.
    const existing = result.existing;
    if (!(await checkLinkLimits(existing.email, did))) return { error: s.errBusy };
    await recordLinkAttempt(existing.email, did);
    const link = await emailLoginLink(existing, await appOrigin());
    await logEvent("re-registration", null, existing.id);
    return { sentTo: maskEmail(existing.email), devLink: testLoginLinks() ? link : undefined };
  }

  const created = result.created;
  const origin = (await appOrigin()).replace(/\/$/, "");
  // Welcome email after the response is sent, so the redirect never waits
  // on the email service. A failure is logged, never shown to the guest.
  after(async () => {
    try {
      await sendWelcome(
        created.email,
        { name: created.name, passportUrl: `${origin}/p/${created.token}`, redeemCode: created.redeemCode },
        created.lang,
      );
      await logEvent("welcome-sent", null, created.id);
    } catch (err) {
      console.error("[email] welcome failed", err);
    }
  });

  (await cookies()).set(sessionCookie(created.token));
  redirect(`/p/${created.token}`);
}
