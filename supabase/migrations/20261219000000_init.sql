-- Gemini Digital Passport: schema.
--
-- The rules live in the database, not in app code. Two identical requests
-- arriving together (a phone retrying on bad Wi-Fi) beat any app-level check;
-- a constraint never loses. Runs on Supabase and on plain Postgres 15+.

-- ---------------------------------------------------------------- tables --

create table attendees (
  id              bigint generated always as identity primary key,
  token           text not null unique,          -- the passport link; a bearer token
  redeem_code     text not null unique,          -- 6 chars, read aloud at the prize desk
  name            text not null,
  phone           text not null unique,          -- E.164
  email           text not null,
  lang            text not null default 'en' check (lang in ('en', 'id')),
  interest        text,                          -- "what should Gemini help you with?"
  consent_version text not null,
  consent_at      timestamptz not null,
  first_did       text,                          -- first device id seen (soft check only)
  created_at      timestamptz not null default now()
);
create unique index attendees_email_key on attendees (lower(email));

create table booths (
  id         integer generated always as identity primary key,
  name       text not null,
  blurb      text,
  sort       integer not null default 0,
  is_active  boolean not null default true,      -- off = no new stamps
  counts     boolean not null default true,      -- false = dropped from the card
  opens_at   timestamptz,
  closes_at  timestamptz
);

-- One row per physical tag. NTAG 215: a fixed code in the URL.
-- NTAG 424 DNA later: add uid and last_counter here; nothing else moves.
create table tags (
  id       integer generated always as identity primary key,
  booth_id integer not null references booths (id),
  code     text not null unique,
  label    text not null,
  status   text not null default 'active' check (status in ('active', 'disabled'))
);

create table visits (
  id          bigint generated always as identity primary key,
  attendee_id bigint not null references attendees (id),
  booth_id    integer not null references booths (id),
  tag_id      integer references tags (id),
  source      text not null default 'nfc' check (source in ('nfc', 'manual', 'sync')),
  created_by  text,                               -- staff label for manual stamps
  created_at  timestamptz not null default now(),
  unique (attendee_id, booth_id)                  -- one stamp per booth
);
create index visits_booth_idx on visits (booth_id);
create index visits_created_idx on visits (created_at);

create table reward_tiers (
  id        integer generated always as identity primary key,
  threshold integer not null unique check (threshold > 0),   -- stamps needed
  name      text not null,
  kind      text not null check (kind in ('physical', 'promo_code')),
  stock     integer check (stock >= 0),                      -- null = unlimited
  is_active boolean not null default true
);

create table promo_codes (
  id          bigint generated always as identity primary key,
  tier_id     integer not null references reward_tiers (id),
  code        text not null unique,
  attendee_id bigint unique references attendees (id),       -- one code per guest
  assigned_at timestamptz
);
create index promo_codes_free_idx on promo_codes (tier_id) where attendee_id is null;

create table redemptions (
  id            bigint generated always as identity primary key,
  attendee_id   bigint not null references attendees (id),
  tier_id       integer not null references reward_tiers (id),
  promo_code_id bigint references promo_codes (id),
  staff_label   text not null,
  created_at    timestamptz not null default now(),
  unique (attendee_id, tier_id)                   -- one prize per tier per guest
);
create index redemptions_tier_idx on redemptions (tier_id);

-- booth_id null = the Ultimate Prompt Bank (unlocks on a full card).
create table prompts (
  id       integer generated always as identity primary key,
  booth_id integer references booths (id),
  lang     text not null check (lang in ('en', 'id')),
  title    text not null,
  body     text not null,
  sort     integer not null default 0
);
create index prompts_booth_idx on prompts (booth_id, lang);

-- The prompt-count metric: every view, copy and open in Gemini.
create table prompt_events (
  id          bigint generated always as identity primary key,
  attendee_id bigint not null references attendees (id),
  prompt_id   integer not null references prompts (id),
  kind        text not null check (kind in ('view', 'copy', 'open')),
  created_at  timestamptz not null default now()
);
create index prompt_events_prompt_idx on prompt_events (prompt_id, kind);
create index prompt_events_attendee_idx on prompt_events (attendee_id);

-- Email login links. Only a hash is stored; single use; short expiry.
create table login_links (
  id          bigint generated always as identity primary key,
  attendee_id bigint not null references attendees (id),
  token_hash  text not null unique,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index login_links_attendee_idx on login_links (attendee_id);

-- Rate limiting by hashed key (email, device). Never by IP: venue Wi-Fi puts
-- thousands of phones behind one address.
create table rate_events (
  id         bigint generated always as identity primary key,
  key        text not null,
  created_at timestamptz not null default now()
);
create index rate_events_key_idx on rate_events (key, created_at);

create table events_log (
  id          bigint generated always as identity primary key,
  attendee_id bigint references attendees (id),
  kind        text not null,
  detail      jsonb,
  created_at  timestamptz not null default now()
);
create index events_log_created_idx on events_log (created_at);

-- Row-level security on, no policies: the browser never talks to the
-- database. Only the server (table owner) reads and writes.
alter table attendees     enable row level security;
alter table booths        enable row level security;
alter table tags          enable row level security;
alter table visits        enable row level security;
alter table reward_tiers  enable row level security;
alter table promo_codes   enable row level security;
alter table redemptions   enable row level security;
alter table prompts       enable row level security;
alter table prompt_events enable row level security;
alter table login_links   enable row level security;
alter table rate_events   enable row level security;
alter table events_log    enable row level security;

-- ------------------------------------------------------------- functions --
-- In their own schema, which Supabase's public API does not expose.

create schema app;

-- Stamps that count, total booths that count, and what is still missing.
create function app.progress(p_attendee bigint)
returns jsonb
language sql stable
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'done', (select count(*) from visits v join booths b on b.id = v.booth_id
             where v.attendee_id = p_attendee and b.counts),
    'total', (select count(*) from booths where counts),
    'remaining', coalesce((
      select jsonb_agg(b.name order by b.sort)
      from booths b
      where b.counts
        and not exists (select 1 from visits v
                        where v.attendee_id = p_attendee and v.booth_id = b.id)
    ), '[]'::jsonb)
  );
$$;

-- The whole stamp in one round trip: find guest, find tag, check booth,
-- insert (the UNIQUE constraint decides), return progress.
create function app.stamp(
  p_token  text,
  p_code   text,
  p_source text default 'nfc',
  p_at     timestamptz default now()
)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_attendee attendees%rowtype;
  v_tag      tags%rowtype;
  v_booth    booths%rowtype;
  v_visit    bigint;
  v_status   text;
begin
  select * into v_attendee from attendees where token = p_token;
  if not found then
    return jsonb_build_object('status', 'unknown_attendee');
  end if;

  select * into v_tag from tags where code = p_code;
  if not found then
    insert into events_log (attendee_id, kind, detail)
    values (v_attendee.id, 'unknown-tag', jsonb_build_object('code', p_code));
    return jsonb_build_object('status', 'unknown_tag');
  end if;

  select * into v_booth from booths where id = v_tag.booth_id;

  if v_tag.status <> 'active' then
    v_status := 'tag_disabled';
  elsif not v_booth.is_active then
    v_status := 'booth_inactive';
  elsif v_booth.opens_at is not null and p_at < v_booth.opens_at then
    v_status := 'not_open';
  elsif v_booth.closes_at is not null and p_at > v_booth.closes_at then
    v_status := 'closed';
  else
    insert into visits (attendee_id, booth_id, tag_id, source)
    values (v_attendee.id, v_booth.id, v_tag.id, p_source)
    on conflict (attendee_id, booth_id) do nothing
    returning id into v_visit;
    v_status := case when v_visit is null then 'duplicate' else 'created' end;
  end if;

  return jsonb_build_object(
    'status', v_status,
    'attendee', jsonb_build_object('id', v_attendee.id, 'lang', v_attendee.lang),
    'booth', jsonb_build_object('id', v_booth.id, 'name', v_booth.name),
    'progress', app.progress(v_attendee.id)
  );
end;
$$;

-- Give one prize tier to one guest. All or nothing:
--   eligible? -> insert redemption (UNIQUE decides) -> take stock -> take code.
-- If stock or codes run out, the inner block rolls the redemption back.
create function app.redeem(p_attendee bigint, p_tier integer, p_staff text)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_tier       reward_tiers%rowtype;
  v_done       integer;
  v_redemption bigint;
  v_code_id    bigint;
  v_code       text;
begin
  select * into v_tier from reward_tiers where id = p_tier;
  if not found or not v_tier.is_active then
    return jsonb_build_object('status', 'tier_closed');
  end if;

  v_done := (app.progress(p_attendee) ->> 'done')::integer;
  if v_done < v_tier.threshold then
    return jsonb_build_object('status', 'not_eligible', 'done', v_done);
  end if;

  begin
    insert into redemptions (attendee_id, tier_id, staff_label)
    values (p_attendee, p_tier, p_staff)
    on conflict (attendee_id, tier_id) do nothing
    returning id into v_redemption;

    if v_redemption is null then
      select pc.code into v_code
      from redemptions r left join promo_codes pc on pc.id = r.promo_code_id
      where r.attendee_id = p_attendee and r.tier_id = p_tier;
      return jsonb_build_object('status', 'already', 'code', v_code);
    end if;

    if v_tier.stock is not null then
      update reward_tiers set stock = stock - 1
      where id = p_tier and stock > 0;
      if not found then
        raise exception 'out_of_stock';
      end if;
    end if;

    if v_tier.kind = 'promo_code' then
      update promo_codes
      set attendee_id = p_attendee, assigned_at = now()
      where id = (
        select id from promo_codes
        where tier_id = p_tier and attendee_id is null
        order by id
        limit 1
        for update skip locked
      )
      returning id, code into v_code_id, v_code;
      if v_code_id is null then
        raise exception 'no_codes';
      end if;
      update redemptions set promo_code_id = v_code_id where id = v_redemption;
    end if;
  exception
    when raise_exception then
      return jsonb_build_object('status', sqlerrm);
  end;

  return jsonb_build_object('status', 'ok', 'code', v_code);
end;
$$;

-- Keep the functions away from Supabase's API roles.
revoke all on schema app from public;
revoke execute on all functions in schema app from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema app from anon, authenticated';
    execute 'revoke execute on all functions in schema app from anon, authenticated';
  end if;
end;
$$;
