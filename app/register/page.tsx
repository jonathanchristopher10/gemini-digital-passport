import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { t } from "@/lib/i18n.ts";
import { isInAppBrowser } from "@/lib/in-app.ts";
import { appOrigin } from "@/lib/origin.ts";
import { findByToken } from "@/lib/queries.ts";
import { safeNext } from "@/lib/sign-in.ts";
import { testMode } from "@/lib/test-mode.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

import { langFrom } from "../lang.ts";
import { LangSwitch } from "../lang-switch.tsx";
import { PawLogo } from "../ui.tsx";
import { SignIn } from "./sign-in.tsx";

export const dynamic = "force-dynamic";

/**
 * Sign in, for new and returning guests alike:
 *   already signed in   -> straight to the card (or the tap they came from)
 *   everyone else       -> Sign in with Google
 */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const jar = await cookies();

  const pid = jar.get(PID_COOKIE)?.value;
  if (isValidToken(pid) && (await findByToken(pid))) redirect(next ?? `/p/${pid}`);

  const lang = langFrom(sp);
  const s = t(lang);
  const problem = sp.e === "cancelled" ? s.errCancelled : sp.e === "failed" ? s.errSignIn : null;
  const here = `${await appOrigin()}/register?${new URLSearchParams({ lang, ...(next ? { next } : {}) })}`;

  return (
    <main className="screen welcome" lang={lang}>
      <div className="welcome-top">
        {/* Placeholder from the design: swap for the official Gemini lockup. */}
        <div className="lockup">[GEMINI LOCKUP]</div>
        <LangSwitch lang={lang} path="/register" next={next} />
      </div>
      <h1>{s.appName}</h1>
      <p className="lede">{s.signInLede}</p>
      <div className="welcome-art">
        <PawLogo className="breathe" />
      </div>
      {problem ? (
        <p className="error" role="alert">
          {problem}
        </p>
      ) : null}
      <SignIn
        lang={lang}
        next={next}
        inApp={isInAppBrowser((await headers()).get("user-agent") ?? "")}
        test={testMode()}
        url={here}
      />
    </main>
  );
}
