import { brand } from "@/lib/brand.ts";
import { t } from "@/lib/i18n.ts";

import { ArtPage } from "../art-page.tsx";
import { langFrom } from "../lang.ts";
import { RecoverForm } from "./form.tsx";

export default async function RecoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const lang = langFrom(sp);
  const s = t(lang);
  const expired = sp.expired === "1";

  return (
    <ArtPage
      lang={lang}
      path="/recover"
      back={`/?lang=${lang}`}
      photo={brand.heroImage}
      title={s.recoverTitle}
      lede={s.recoverBody}
    >
      {expired ? (
        <p className="notice stop" role="alert">
          {s.linkExpired}
        </p>
      ) : null}
      <RecoverForm lang={lang} />
    </ArtPage>
  );
}
