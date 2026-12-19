import { isLang, type Lang } from "@/lib/i18n.ts";

/** Language from ?lang=, defaulting to English. */
export function langFrom(searchParams: Record<string, string | string[] | undefined>): Lang {
  const v = searchParams.lang;
  return isLang(v) ? v : "en";
}
