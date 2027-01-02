/**
 * Every database query the app runs. Server-only.
 * The rules themselves live in SQL (supabase/migrations): app.stamp and
 * app.redeem each do their whole job in one round trip.
 */

import { db } from "./db.ts";
import type { Lang } from "./i18n.ts";
import { newRedeemCode, newToken } from "./token.ts";

export interface Attendee {
  id: number;
  token: string;
  redeemCode: string;
  /** Not asked any more; null for new guests. */
  phone: string | null;
  lang: Lang;
  createdAt: string;
}

type Row = Record<string, unknown>;

const toAttendee = (r: Row): Attendee => ({
  id: Number(r.id),
  token: String(r.token),
  redeemCode: String(r.redeem_code),
  phone: r.phone == null ? null : String(r.phone),
  lang: r.lang === "id" ? "id" : "en",
  createdAt: new Date(String(r.created_at)).toISOString(),
});

// --- guests -----------------------------------------------------------------

export interface NewAttendee {
  googleSub: string;
  lang: Lang;
}

/**
 * Create a passport for a Google account, or return the one it already has.
 */
export async function createAttendee(input: NewAttendee): Promise<Attendee> {
  const sql = db();
  for (let attempt = 0; attempt < 5; attempt++) {
    const rows = await sql`
      insert into attendees
        (token, redeem_code, google_sub, lang)
      values
        (${newToken()}, ${newRedeemCode()}, ${input.googleSub},
         ${input.lang})
      on conflict do nothing
      returning *`;
    if (rows[0]) return toAttendee(rows[0]);

    const existing = await findByGoogleSub(input.googleSub);
    if (existing) return existing;
    // Otherwise a token or redeem code collided (very rare): try again.
  }
  throw new Error("Could not create attendee");
}

export async function findByGoogleSub(sub: string): Promise<Attendee | null> {
  const rows = await db()`select * from attendees where google_sub = ${sub}`;
  return rows[0] ? toAttendee(rows[0]) : null;
}

export async function findByToken(token: string): Promise<Attendee | null> {
  const rows = await db()`select * from attendees where token = ${token}`;
  return rows[0] ? toAttendee(rows[0]) : null;
}

export async function findById(id: number): Promise<Attendee | null> {
  const rows = await db()`select * from attendees where id = ${id}`;
  return rows[0] ? toAttendee(rows[0]) : null;
}

export async function findByRedeemCode(code: string): Promise<Attendee | null> {
  const rows = await db()`select * from attendees where redeem_code = ${code.toUpperCase()}`;
  return rows[0] ? toAttendee(rows[0]) : null;
}

/** Soft device check: remember the first device; report a different one. */
export async function noteDevice(id: number, did: string): Promise<boolean> {
  const rows = await db()`
    update attendees set first_did = coalesce(first_did, ${did})
    where id = ${id} returning first_did`;
  return rows[0] ? rows[0].first_did !== did : false;
}

// --- stamping ---------------------------------------------------------------

export type StampStatus =
  | "created"
  | "duplicate"
  | "unknown_attendee"
  | "unknown_tag"
  | "tag_disabled"
  | "booth_inactive"
  | "not_open"
  | "closed";

export interface StampResult {
  status: StampStatus;
  attendee?: { id: number; lang: Lang };
  booth?: { id: number; name: string };
  progress?: { done: number; total: number; remaining: string[] };
}

export async function stamp(
  token: string,
  code: string,
  source: "nfc" | "sync" = "nfc",
  at: Date = new Date(),
): Promise<StampResult> {
  const rows = await db()`
    select app.stamp(${token}, ${code}, ${source}, ${at.toISOString()}::timestamptz) as r`;
  return rows[0].r as StampResult;
}

/** Staff adds a stamp by hand (phone without NFC, dead tag). */
export async function manualStamp(
  attendeeId: number,
  boothId: number,
  staff: string,
): Promise<"created" | "duplicate"> {
  const rows = await db()`
    insert into visits (attendee_id, booth_id, source, created_by)
    values (${attendeeId}, ${boothId}, 'manual', ${staff})
    on conflict (attendee_id, booth_id) do nothing
    returning id`;
  return rows.length > 0 ? "created" : "duplicate";
}

// --- passport ---------------------------------------------------------------

export interface Booth {
  id: number;
  name: string;
  /** Where it is in the venue, in words (the blurb column). Null: not known yet. */
  location: string | null;
  sort: number;
  isActive: boolean;
  counts: boolean;
}

export interface Tier {
  id: number;
  threshold: number;
  name: string;
  /** physical: handed over by crew. prompt_bank: a page. promo_code: a digital code. */
  kind: "physical" | "promo_code" | "prompt_bank";
  /** Shown to guests with the prize, e.g. opening hours. */
  note: string | null;
  stock: number | null;
  isActive: boolean;
}

export interface Passport {
  attendee: Attendee;
  booths: (Booth & { stamped: boolean })[];
  done: number;
  total: number;
  complete: boolean;
  tiers: (Tier & { claimed: boolean; code: string | null })[];
}

const toBooth = (r: Row): Booth => ({
  id: Number(r.id),
  name: String(r.name),
  location: r.blurb == null ? null : String(r.blurb),
  sort: Number(r.sort),
  isActive: Boolean(r.is_active),
  counts: Boolean(r.counts),
});

const toTier = (r: Row): Tier => ({
  id: Number(r.id),
  threshold: Number(r.threshold),
  name: String(r.name),
  kind: r.kind as Tier["kind"],
  note: r.note == null ? null : String(r.note),
  stock: r.stock == null ? null : Number(r.stock),
  isActive: Boolean(r.is_active),
});

export async function booths(): Promise<Booth[]> {
  const rows = await db()`select * from booths order by sort, id`;
  return rows.map(toBooth);
}

export async function tiers(): Promise<Tier[]> {
  const rows = await db()`select * from reward_tiers order by threshold`;
  return rows.map(toTier);
}

export async function passport(attendee: Attendee): Promise<Passport> {
  const sql = db();
  const [boothRows, visitRows, tierRows, redemptionRows] = await Promise.all([
    booths(),
    sql`select booth_id from visits where attendee_id = ${attendee.id}`,
    tiers(),
    sql`select r.tier_id, pc.code from redemptions r
        left join promo_codes pc on pc.id = r.promo_code_id
        where r.attendee_id = ${attendee.id}`,
  ]);

  const stamped = new Set(visitRows.map((r) => Number(r.booth_id)));
  const counted = boothRows.filter((b) => b.counts);
  const done = counted.filter((b) => stamped.has(b.id)).length;
  const complete = counted.length > 0 && done === counted.length;

  const claimed = new Map(
    redemptionRows.map((r) => [Number(r.tier_id), r.code == null ? null : String(r.code)]),
  );

  return {
    attendee,
    booths: boothRows.map((b) => ({ ...b, stamped: stamped.has(b.id) })),
    done,
    total: counted.length,
    complete,
    tiers: tierRows.map((t) => ({
      ...t,
      claimed: claimed.has(t.id),
      code: claimed.get(t.id) ?? null,
    })),
  };
}

// --- prizes -----------------------------------------------------------------

export type RedeemStatus =
  | "ok"
  | "already"
  | "not_eligible"
  | "tier_closed"
  | "out_of_stock"
  | "no_codes";

export async function redeem(
  attendeeId: number,
  tierId: number,
  staff: string,
): Promise<{ status: RedeemStatus; code?: string | null }> {
  const rows = await db()`select app.redeem(${attendeeId}, ${tierId}, ${staff}) as r`;
  return rows[0].r as { status: RedeemStatus; code?: string | null };
}

// --- prompt count -----------------------------------------------------------

export async function logPromptEvent(
  attendeeId: number,
  promptId: number,
  kind: "view" | "copy" | "open",
): Promise<void> {
  // Only for prompts that exist; a forged id is dropped, not an error.
  await db()`
    insert into prompt_events (attendee_id, prompt_id, kind)
    select ${attendeeId}, id, ${kind} from prompts where id = ${promptId}`;
}

// --- log --------------------------------------------------------------------

export async function logEvent(
  kind: string,
  detail: Record<string, unknown> | null,
  attendeeId: number | null = null,
): Promise<void> {
  await db()`
    insert into events_log (attendee_id, kind, detail)
    values (${attendeeId}, ${kind}, ${detail ? db().json(detail as never) : null})`;
}

// --- staff ------------------------------------------------------------------

export interface GuestHistory {
  visits: { boothId: number; createdAt: string; source: string; createdBy: string | null }[];
  redemptions: { tierId: number; staffLabel: string; createdAt: string }[];
  deviceFlags: number;
}

/** What crew see on a guest: when each stamp came in, and who gave which prize. */
export async function guestHistory(attendeeId: number): Promise<GuestHistory> {
  const sql = db();
  const [visits, redemptions, flags] = await Promise.all([
    sql`select booth_id, created_at, source, created_by from visits
        where attendee_id = ${attendeeId} order by created_at`,
    sql`select tier_id, staff_label, created_at from redemptions
        where attendee_id = ${attendeeId} order by created_at`,
    sql`select count(*)::int as n from events_log
        where attendee_id = ${attendeeId} and kind = 'device-mismatch'`,
  ]);
  return {
    visits: visits.map((r) => ({
      boothId: Number(r.booth_id),
      createdAt: new Date(String(r.created_at)).toISOString(),
      source: String(r.source),
      createdBy: r.created_by == null ? null : String(r.created_by),
    })),
    redemptions: redemptions.map((r) => ({
      tierId: Number(r.tier_id),
      staffLabel: String(r.staff_label),
      createdAt: new Date(String(r.created_at)).toISOString(),
    })),
    deviceFlags: Number(flags[0].n),
  };
}

export async function setBoothActive(id: number, isActive: boolean): Promise<void> {
  await db()`update booths set is_active = ${isActive} where id = ${id}`;
}

export async function setTierActive(id: number, isActive: boolean): Promise<void> {
  await db()`update reward_tiers set is_active = ${isActive} where id = ${id}`;
}

/** Adds to or takes from the stock, so gifts handed over meanwhile still count. */
export async function adjustStock(id: number, by: number): Promise<number | null> {
  const rows = await db()`
    update reward_tiers set stock = greatest(0, stock + ${by}::integer)
    where id = ${id} and stock is not null returning stock`;
  return rows[0] ? Number(rows[0].stock) : null;
}

/** How many guests this booth has stamped, or this prize has gone to. */
export async function unitCount(unit: { boothId: number } | { tierId: number }): Promise<number> {
  const rows =
    "boothId" in unit
      ? await db()`select count(*)::int as n from visits where booth_id = ${unit.boothId}`
      : await db()`select count(*)::int as n from redemptions where tier_id = ${unit.tierId}`;
  return Number(rows[0].n);
}

/** Enough to draw the guest's QR and notice an usher's stamp or gift. */
export async function cardCounts(token: string): Promise<{ code: string; stamps: number; claimed: number } | null> {
  const rows = await db()`
    select a.redeem_code,
           (select count(*)::int from visits v join booths b on b.id = v.booth_id and b.counts
            where v.attendee_id = a.id) as stamps,
           (select count(*)::int from redemptions r where r.attendee_id = a.id) as claimed
    from attendees a where a.token = ${token}`;
  return rows[0] ? { code: String(rows[0].redeem_code), stamps: Number(rows[0].stamps), claimed: Number(rows[0].claimed) } : null;
}

export interface Dashboard {
  attendees: number;
  byBooth: { id: number; name: string; stamps: number; isActive: boolean; counts: boolean }[];
  histogram: { stamps: number; guests: number }[];
  tiers: (Tier & { claimed: number })[];
  recent: { kind: string; detail: Record<string, unknown>; guest: string | null; createdAt: string }[];
}

export async function dashboard(): Promise<Dashboard> {
  const sql = db();
  const [att, byBooth, hist, tierRows, recent] = await Promise.all([
    sql`select count(*)::int as n from attendees`,
    sql`select b.id, b.name, b.is_active, b.counts, count(v.id)::int as n
        from booths b left join visits v on v.booth_id = b.id
        group by b.id order by b.sort, b.id`,
    sql`select coalesce(s.n, 0)::int as stamps, count(*)::int as guests
        from attendees a
        left join (select v.attendee_id, count(*) as n from visits v
                   join booths b on b.id = v.booth_id and b.counts
                   group by v.attendee_id) s on s.attendee_id = a.id
        group by 1 order by 1`,
    sql`select t.*,
          (select count(*)::int from redemptions r where r.tier_id = t.id) as claimed
        from reward_tiers t order by t.threshold`,
    sql`select e.kind, e.detail, e.created_at, a.redeem_code
        from events_log e left join attendees a on a.id = e.attendee_id
        where e.kind in ('staff-login', 'staff-login-failed', 'manual-stamp', 'redeem',
                         'booth-flag', 'tier-flag', 'stock')
        order by e.id desc limit 30`,
  ]);

  return {
    attendees: Number(att[0].n),
    byBooth: byBooth.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      stamps: Number(r.n),
      isActive: Boolean(r.is_active),
      counts: Boolean(r.counts),
    })),
    histogram: hist.map((r) => ({ stamps: Number(r.stamps), guests: Number(r.guests) })),
    tiers: tierRows.map((r) => ({ ...toTier(r), claimed: Number(r.claimed) })),
    recent: recent.map((r) => ({
      kind: String(r.kind),
      detail: (r.detail ?? {}) as Record<string, unknown>,
      guest: r.redeem_code == null ? null : String(r.redeem_code),
      createdAt: new Date(String(r.created_at)).toISOString(),
    })),
  };
}
