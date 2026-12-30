/** Test mode only: sign in as a made-up account. Same name = same account. */

import { NextResponse, type NextRequest } from "next/server";

import { isLang } from "@/lib/i18n.ts";
import { appOrigin } from "@/lib/origin.ts";
import { finishSignIn, safeNext } from "@/lib/sign-in.ts";
import { testMode } from "@/lib/test-mode.ts";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!testMode()) return new NextResponse("Not found", { status: 404 });
  const form = await req.formData();
  const who = String(form.get("who") ?? "").trim().toLowerCase().slice(0, 40);
  const lang = form.get("lang");
  return finishSignIn(await appOrigin(), `test:${who || "guest"}`, safeNext(form.get("next")), isLang(lang) ? lang : "en");
}
