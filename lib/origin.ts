import { headers } from "next/headers";

/**
 * The public origin: APP_ORIGIN, else the request host. Vercel previews always
 * use their own address, so testing one never lands on the live site.
 */
export async function appOrigin(): Promise<string> {
  if (process.env.APP_ORIGIN && process.env.VERCEL_ENV !== "preview") {
    return process.env.APP_ORIGIN.replace(/\/$/, "");
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}
