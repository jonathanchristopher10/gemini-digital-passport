/**
 * Browsers built into other apps (Instagram, TikTok, LINE…). Google refuses
 * sign-in inside them, so the guest has to switch to Safari or Chrome.
 */
export function isInAppBrowser(userAgent: string): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|musical_ly|TikTok|Bytedance|MicroMessenger|; wv\)/i.test(userAgent);
}
