import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { brand } from "@/lib/brand.ts";
import { t } from "@/lib/i18n.ts";
import { booths, findByToken } from "@/lib/queries.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

import { ArtPage } from "../art-page.tsx";
import { langFrom } from "../lang.ts";
import { RegisterForm } from "./form.tsx";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Someone who already has a card lands on it, not on an empty form.
  const pid = (await cookies()).get(PID_COOKIE)?.value;
  if (isValidToken(pid) && (await findByToken(pid))) redirect(`/p/${pid}`);

  const lang = langFrom(await searchParams);
  const s = t(lang);
  const count = (await booths()).filter((b) => b.counts).length;

  return (
    <ArtPage
      lang={lang}
      path="/register"
      back={`/?lang=${lang}`}
      photo={brand.heroImage}
      title={s.welcome}
      lede={s.registerLede(count)}
      foot={
        <>
          {s.haveCard} <a href={`/recover?lang=${lang}`}>{s.findWithEmail}</a>
        </>
      }
    >
      <RegisterForm lang={lang} />
    </ArtPage>
  );
}
