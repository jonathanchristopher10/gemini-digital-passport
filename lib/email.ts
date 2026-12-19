/**
 * Login-link emails through Resend's HTTP API (no SDK needed).
 * Without RESEND_API_KEY (development), the link is printed to the server
 * log instead, so the whole flow can be tested without sending anything.
 */

import type { Lang } from "./i18n.ts";

/** Sends through Resend, or prints to the server log when there's no key. */
async function sendEmail(to: string, subject: string, text: string, devNote: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email:dev] to=${to.replace(/(.{2}).*@/, "$1•••@")} ${devNote}`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "HYROX Stamp Challenge <onboarding@resend.dev>",
      to,
      subject,
      text,
    }),
  });
  if (!res.ok) {
    // Logged, not thrown: the guest still sees "check your email", and the
    // help desk can look them up.
    console.error(`[email] Resend failed: ${res.status} ${await res.text()}`);
  }
}

export async function sendLoginLink(to: string, url: string, lang: Lang): Promise<void> {
  const subject = lang === "id" ? "Link masuk kartu stempel HYROX" : "Your HYROX stamp card login link";
  const text =
    lang === "id"
      ? `Buka link ini untuk kembali ke kartu stempelmu (berlaku 15 menit, sekali pakai):\n\n${url}`
      : `Open this link to get back to your stamp card (works once, expires in 15 minutes):\n\n${url}`;
  await sendEmail(to, subject, text, `link=${url}`);
}

/**
 * Sent once, right after registering: proof the guest registered, and their
 * card link, so clearing cookies never locks them out. Keep the link
 * private: anyone with it can open the card.
 */
export async function sendWelcome(
  to: string,
  guest: { name: string; passportUrl: string; redeemCode: string },
  lang: Lang,
): Promise<void> {
  const first = guest.name.split(/\s+/)[0];
  const subject = lang === "id" ? "Kartu stempel HYROX kamu sudah siap" : "Your HYROX stamp card is ready";
  const text =
    lang === "id"
      ? `Hai ${first},

Kamu sudah terdaftar. Simpan email ini: link di bawah selalu membuka kartu stempelmu, juga kalau kamu ganti browser atau cookie terhapus.

Kartu stempel kamu: ${guest.passportUrl}
Kode kartu: ${guest.redeemCode}

Selesaikan setiap station, tempelkan ponsel di tag-nya untuk dapat stempel, dan buka kartu pelatih di tiap stempel.

Jangan bagikan link ini: siapa pun yang memilikinya bisa membuka kartumu.`
      : `Hi ${first},

You're registered. Keep this email: the link below always opens your stamp card, even on another browser or after cookies are cleared.

Your stamp card: ${guest.passportUrl}
Card code: ${guest.redeemCode}

Finish each station, tap its tag to collect a stamp, and open the coach's card behind each stamp.

Don't share this link: anyone who has it can open your card.`;
  await sendEmail(to, subject, text, `welcome passport=${guest.passportUrl}`);
}
