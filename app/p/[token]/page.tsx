import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { phoneFrom } from "@/lib/device.ts";
import { t } from "@/lib/i18n.ts";
import { appOrigin } from "@/lib/origin.ts";
import { qrSvg, staffGuestUrl } from "@/lib/qr.ts";
import { findByToken, passport } from "@/lib/queries.ts";
import { isValidToken, PID_COOKIE } from "@/lib/token.ts";

import { PawLogo } from "../../ui.tsx";
import { PassportBootstrap } from "./bootstrap.tsx";
import { Card } from "./card.tsx";
import { HowItWorks } from "./how-it-works.tsx";

export const dynamic = "force-dynamic";

/**
 * The guest's home screen: the paw and the rewards. Only opens in a browser
 * signed in as this guest: a copied link asks for Google sign-in instead.
 *
 *   ?welcome=1    just signed in: explain how it works first
 *   ?new=<booth>  a tap just stamped this booth: celebrate it
 *   ?again=<booth> a tap on a booth they already had
 */
export default async function PassportPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { token } = await params;
  const sp = await searchParams;

  const attendee = isValidToken(token) ? await findByToken(token) : null;
  if (!attendee) {
    const s = t("en");
    return (
      <main className="screen message">
        <PawLogo className="message-paw" line={7} />
        <h1>{s.notFound}</h1>
        <p className="lede">{s.notFoundBody}</p>
        <a className="btn" href="/register">
          {s.signIn}
        </a>
      </main>
    );
  }
  if ((await cookies()).get(PID_COOKIE)?.value !== token) redirect(`/register?lang=${attendee.lang}`);

  const p = await passport(attendee);
  if (sp.welcome && p.done === 0) {
    return (
      <>
        <PassportBootstrap />
        <HowItWorks lang={attendee.lang} href={`/p/${token}`} />
      </>
    );
  }

  const booths = p.booths.filter((b) => b.counts);
  const tapped = (id?: string) => booths.find((b) => b.stamped && b.id === Number(id))?.id ?? null;

  return (
    <>
      <PassportBootstrap />
      <Card
        token={token}
        lang={attendee.lang}
        code={attendee.redeemCode}
        qr={await qrSvg(staffGuestUrl(await appOrigin(), attendee.redeemCode))}
        phone={phoneFrom((await headers()).get("user-agent") ?? "")}
        booths={booths.map(({ id, name, location, stamped }) => ({ id, name, location, stamped }))}
        prizes={p.tiers
          .filter((x) => x.kind !== "promo_code")
          .map((x) => ({
            id: x.id,
            name: x.name,
            need: x.threshold,
            note: x.note,
            isPage: x.kind === "prompt_bank",
            claimed: x.claimed,
            soldOut: x.stock === 0 || !x.isActive,
          }))}
        claimedCount={p.tiers.filter((x) => x.claimed).length}
        fresh={tapped(sp.new)}
        again={tapped(sp.again)}
      />
    </>
  );
}
