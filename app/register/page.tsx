import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { brand } from "@/lib/brand.ts";
import { t } from "@/lib/i18n.ts";
import { isInAppBrowser } from "@/lib/in-app.ts";
import { appOrigin } from "@/lib/origin.ts";
import { booths, findByToken } from "@/lib/queries.ts";
import { PENDING_COOKIE, readPending, safeNext } from "@/lib/sign-in.ts";
import { testMode } from "@/lib/test-mode.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

import { ArtPage } from "../art-page.tsx";
import { langFrom } from "../lang.ts";
import { RegisterForm } from "./form.tsx";
import { SignIn } from "./sign-in.tsx";

export const dynamic = "force-dynamic";

/**
 * Sign in, for new and returning guests alike:
 *   already signed in   -> straight to the card (or the tap they came from)
 *   new Google account  -> nickname and consent
 *   everyone else       -> Continue with Google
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
  const problem = sp.e === "cancelled" ? s.errCancelled : sp.e === "expired" || sp.e === "failed" ? s.errSignIn : null;
  const pending = problem ? null : readPending(jar.get(PENDING_COOKIE)?.value);
  const isNew = pending !== null;
  const count = (await booths()).filter((b) => b.counts).length;
  const here = `${await appOrigin()}/register?${new URLSearchParams({ lang, ...(next ? { next } : {}) })}`;

  return (
    <ArtPage
      lang={lang}
      path="/register"
      next={next}
      back={`/?lang=${lang}`}
      photo={brand.heroImage}
      title={isNew ? s.almostThere : s.welcome}
      lede={isNew ? s.nicknameLede : s.registerLede(count)}
      foot={
        // Shared phone: the last person may have stopped halfway.
        isNew ? (
          <a href={`/auth/google?${new URLSearchParams({ lang, ...(pending?.next ? { next: pending.next } : {}) })}`}>
            {s.otherAccount}
          </a>
        ) : null
      }
    >
      {problem ? (
        <p className="notice stop" role="alert">
          {problem}
        </p>
      ) : null}
      {isNew ? (
        <RegisterForm lang={lang} />
      ) : (
        <SignIn
          lang={lang}
          next={next}
          inApp={isInAppBrowser((await headers()).get("user-agent") ?? "")}
          test={testMode()}
          url={here}
        />
      )}
    </ArtPage>
  );
}
