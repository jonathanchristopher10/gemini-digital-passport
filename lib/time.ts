/**
 * Times on staff screens, in the event's time zone (servers run on UTC).
 * EVENT_TZ defaults to Jakarta.
 */
const TZ = process.env.EVENT_TZ || "Asia/Jakarta";

export function clock(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function dayClock(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
