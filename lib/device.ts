export type Phone = "android" | "ios";

/**
 * Which NFC guide to show. Android browsers in "desktop site" mode say Linux
 * instead of Android; iPhones in that mode say Mac, so everything else is iOS.
 */
export const phoneFrom = (userAgent: string): Phone => (/Android|Linux/i.test(userAgent) ? "android" : "ios");
