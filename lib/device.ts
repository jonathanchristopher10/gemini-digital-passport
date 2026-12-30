export type Phone = "android" | "ios";

/** Which NFC guide to show first. Guests can switch if this guesses wrong. */
export const phoneFrom = (userAgent: string): Phone => (/Android/i.test(userAgent) ? "android" : "ios");
