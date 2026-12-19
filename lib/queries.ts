/**
 * Every database query the app runs. Server-only.
 * The rules themselves live in SQL (supabase/migrations): app.stamp and
 * app.redeem each do their whole job in one round trip.
 */

import { db } from "./db.ts";
import type { Lang } from "./i18n.ts";
import { newRedeemCode, newToken, sha256 } from "./token.ts";

export interface Attendee {
  id: number;
  token: string;
  redeemCode: string;
  name: string;
  /** Not asked any more; null for new guests. */
  phone: string | null;
  email: string;
  lang: Lang;
  interest: string | null;
  createdAt: string;
}

type Row = Record<string, unknown>;

const toAttendee = (r: Row): Attendee => ({
  id: Number(r.id),
  token: String(r.token),
  redeemCode: String(r.redeem_code),
  name: String(r.name),
  phone: r.phone == null ? null : String(r.phone),
  email: String(r.email),
  lang: r.lang === "id" ? "id" : "en",
  interest: r.interest == null ? null : String(r.interest),
  createdAt: new Date(String(r.created_at)).toISOString(),
});

// --- guests -----------------------------------------------------------------

export interface NewAttendee {
  name: string;
  email: string;
  lang: Lang;
  interest: string | null;
  consentVersion: string;
  did: string | null;
}

/**
 * Create a passport. If the email is already registered, return the
 * existing guest instead (the caller sends them a login link, never the
 * passport itself).
 */
export async function createAttendee(
  input: NewAttendee,
): Promise<{ created: Attendee } | { existing: Attendee }> {
  const sql = db();
  for (let attempt = 0; attempt < 5; attempt++) {
    const rows = await sql`
      insert into attendees
        (token, redeem_code, name, email, lang, interest,
         consent_version, consent_at, first_did)
      values
        (${newToken()}, ${newRedeemCode()}, ${input.name},
         ${input.email}, ${input.lang}, ${input.interest},
         ${input.consentVersion}, now(), ${input.did})
      on conflict do nothing
      returning *`;
    if (rows[0]) return { created: toAttendee(rows[0]) };

    const existing = await sql`
      select * from attendees
      where lower(email) = lower(${input.email})
      order by id limit 1`;
    if (existing[0]) return { existing: toAttendee(existing[0]) };
    // Otherwise a token or redeem code collided (very rare): try again.
  }
  throw new Error("Could not create attendee");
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

export async function findByEmail(email: string): Promise<Attendee | null> {
  const rows = await db()`
    select * from attendees where lower(email) = lower(${email}) order by id limit 1`;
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
  blurb: string | null;
  sort: number;
  isActive: boolean;
  counts: boolean;
}

export interface Tier {
  id: number;
  threshold: number;
  name: string;
  kind: "physical" | "promo_code";
  stock: number | null;
  isActive: boolean;
}

export interface Prompt {
  id: number;
  boothId: number | null;
  title: string;
  body: string;
}

export interface Passport {
  attendee: Attendee;
  booths: (Booth & { stamped: boolean })[];
  done: number;
  total: number;
  complete: boolean;
  tiers: (Tier & { claimed: boolean; code: string | null })[];
  prompts: Prompt[];
}

const toBooth = (r: Row): Booth => ({
  id: Number(r.id),
  name: String(r.name),
  blurb: r.blurb == null ? null : String(r.blurb),
  sort: Number(r.sort),
  isActive: Boolean(r.is_active),
  counts: Boolean(r.counts),
});

const toTier = (r: Row): Tier => ({
  id: Number(r.id),
  threshold: Number(r.threshold),
  name: String(r.name),
  kind: r.kind === "promo_code" ? "promo_code" : "physical",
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

  // Prompts unlock per stamped booth; the Ultimate bank (booth_id null)
  // unlocks on a full card.
  const unlockedBooths = [...stamped];
  const promptRows = await sql`
    select id, booth_id, title, body from prompts
    where lang = ${attendee.lang}
      and (booth_id = any(${unlockedBooths}::int[])
           or (booth_id is null and ${complete}))
    order by booth_id nulls last, sort, id`;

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
    prompts: promptRows.map((r) => ({
      id: Number(r.id),
      boothId: r.booth_id == null ? null : Number(r.booth_id),
      title: String(r.title),
      body: String(r.body),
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

// --- email login links ------------------------------------------------------

const LINK_TTL_MINUTES = 15;

export async function createLoginLink(attendeeId: number, secret: string): Promise<void> {
  await db()`
    insert into login_links (attendee_id, token_hash, expires_at)
    values (${attendeeId}, ${sha256(secret)},
            now() + make_interval(mins => ${LINK_TTL_MINUTES}))`;
}

/** Use a link once. Returns the guest's passport token, or null. */
export async function consumeLoginLink(secret: string): Promise<string | null> {
  const rows = await db()`
    with used as (
      update login_links set used_at = now()
      where token_hash = ${sha256(secret)} and used_at is null and expires_at > now()
      returning attendee_id
    )
    select a.token from used join attendees a on a.id = used.attendee_id`;
  return rows[0] ? String(rows[0].token) : null;
}

// --- rate limits and log ----------------------------------------------------

export async function countRate(key: string, windowMs: number): Promise<number> {
  const rows = await db()`
    select count(*)::int as n from rate_events
    where key = ${key} and created_at > now() - make_interval(secs => ${windowMs / 1000})`;
  return Number(rows[0].n);
}

export async function addRate(key: string): Promise<void> {
  await db()`insert into rate_events (key) values (${key})`;
}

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

export async function searchAttendees(query: string, limit = 20): Promise<Attendee[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const digits = q.replace(/\D/g, "");
  const rows = await db()`
    select * from attendees
    where redeem_code = ${q.toUpperCase()}
       or name ilike ${"%" + q + "%"}
       or lower(email) like lower(${"%" + q + "%"})
       or (${digits.length >= 4} and replace(phone, '+', '') like ${"%" + digits + "%"})
    order by id desc limit ${limit}`;
  return rows.map(toAttendee);
}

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

export async function setBoothFlags(
  id: number,
  flags: { isActive?: boolean; counts?: boolean },
): Promise<void> {
  const sql = db();
  if (flags.isActive !== undefined) {
    await sql`update booths set is_active = ${flags.isActive} where id = ${id}`;
  }
  if (flags.counts !== undefined) {
    await sql`update booths set counts = ${flags.counts} where id = ${id}`;
  }
}

export async function setTierActive(id: number, isActive: boolean): Promise<void> {
  await db()`update reward_tiers set is_active = ${isActive} where id = ${id}`;
}

export interface Dashboard {
  attendees: number;
  stamps: number;
  byBooth: { id: number; name: string; stamps: number; isActive: boolean; counts: boolean }[];
  histogram: { stamps: number; guests: number }[];
  tiers: (Tier & { claimed: number; codesLeft: number | null })[];
  /** Coach's card engagement (prompts table = card tips). */
  prompt: { views: number; copies: number; guestsWhoViewed: number };
  topPrompts: { title: string; booth: string; views: number; copies: number }[];
  recent: { kind: string; detail: unknown; createdAt: string }[];
}

export async function dashboard(): Promise<Dashboard> {
  const sql = db();
  const [att, byBooth, hist, tierRows, promptTotals, top, recent] = await Promise.all([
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
          (select count(*)::int from redemptions r where r.tier_id = t.id) as claimed,
          case when t.kind = 'promo_code' then
            (select count(*)::int from promo_codes p
             where p.tier_id = t.id and p.attendee_id is null) end as codes_left
        from reward_tiers t order by t.threshold`,
    sql`select
          count(*) filter (where kind = 'view')::int as views,
          count(*) filter (where kind = 'copy')::int as copies,
          count(distinct attendee_id)::int as guests
        from prompt_events`,
    sql`select p.title, coalesce(b.name, 'Race-day plan') as booth,
          count(*) filter (where e.kind = 'view')::int as views,
          count(*) filter (where e.kind = 'copy')::int as copies
        from prompt_events e join prompts p on p.id = e.prompt_id
        left join booths b on b.id = p.booth_id
        group by p.id, b.name order by views desc, copies desc limit 10`,
    sql`select kind, detail, created_at from events_log order by id desc limit 30`,
  ]);

  return {
    attendees: Number(att[0].n),
    stamps: byBooth.reduce((s, r) => s + Number(r.n), 0),
    byBooth: byBooth.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      stamps: Number(r.n),
      isActive: Boolean(r.is_active),
      counts: Boolean(r.counts),
    })),
    histogram: hist.map((r) => ({ stamps: Number(r.stamps), guests: Number(r.guests) })),
    tiers: tierRows.map((r) => ({
      ...toTier(r),
      claimed: Number(r.claimed),
      codesLeft: r.codes_left == null ? null : Number(r.codes_left),
    })),
    prompt: {
      views: Number(promptTotals[0].views),
      copies: Number(promptTotals[0].copies),
      guestsWhoViewed: Number(promptTotals[0].guests),
    },
    topPrompts: top.map((r) => ({
      title: String(r.title),
      booth: String(r.booth),
      views: Number(r.views),
      copies: Number(r.copies),
    })),
    recent: recent.map((r) => ({
      kind: String(r.kind),
      detail: r.detail,
      createdAt: new Date(String(r.created_at)).toISOString(),
    })),
  };
}
