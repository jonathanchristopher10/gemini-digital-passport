import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { t } from "@/lib/i18n.ts";
import { findByToken, passport } from "@/lib/queries.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

export const dynamic = "force-dynamic";

/** The first prize. Placeholder cards until the client sends the prompts. */
export default async function PromptBankPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const signedIn = isValidToken(token) && (await cookies()).get(PID_COOKIE)?.value === token;
  const attendee = signedIn ? await findByToken(token) : null;
  if (!attendee) redirect("/register");

  const p = await passport(attendee);
  const prize = p.tiers.find((x) => x.kind === "prompt_bank" && x.isActive && p.done >= x.threshold);
  if (!prize) redirect(`/p/${token}`);

  const s = t(attendee.lang);
  return (
    <main className="screen prompts" lang={attendee.lang}>
      <div className="bar">
        <span>{s.appName}</span>
        <a className="text-btn" href={`/p/${token}`}>
          {s.back}
        </a>
      </div>
      <h1>{prize.name}</h1>
      <p className="lede">{s.promptsSoon}</p>
      <ul>
        {[1, 2, 3].map((n) => (
          <li key={n}>
            <strong>{s.promptN(n)}</strong>
            <span>{s.comingSoon}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
