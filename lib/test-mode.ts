/**
 * Test mode (TEST_MODE=1): sign in with a made-up name instead of Google, so
 * testers can be several guests. Never on in Vercel production, even if the
 * variable is set there by mistake.
 */
export function testMode(): boolean {
  return process.env.TEST_MODE === "1" && process.env.VERCEL_ENV !== "production";
}
