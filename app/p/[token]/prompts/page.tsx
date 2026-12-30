import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { t } from "@/lib/i18n.ts";
import { findByToken, passport } from "@/lib/queries.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

import { BackLink } from "../../../ui.tsx";

export const dynamic = "force-dynamic";

/** The first prize. Placeholder cards until the client sends the prompts. */
export default async function PromptBankPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const signedIn = isValidToken(token) && (await cookies()).get(PID_COOKIE)?.value === token;
  const attendee = signedIn ? await findByToken(token) : null;
  if (!attendee) redirect("/register");

  const p = await passport(attendee);
  const unlocked = p.tiers.some((x) => x.kind === "prompt_bank" && x.isActive && p.done >= x.threshold);
  if (!unlocked) redirect(`/p/${token}`);

  const s = t(attendee.lang);
  return (
    <div className="progress-page">
      <div className="top-row">
        <BackLink href={`/p/${token}`}>{s.back}</BackLink>
      </div>
      <header className="progress-head">
        <h1 className="display-md">{s.promptBank}</h1>
        <div className="accent-rule centered-rule" />
        <p className="muted">{s.promptBankSoon}</p>
      </header>
      {[1, 2, 3].map((n) => (
        <section key={n} className="prompt-placeholder">
          <strong>{s.promptN(n)}</strong>
          <p className="muted">{s.promptPlaceholder}</p>
        </section>
      ))}
    </div>
  );
}
