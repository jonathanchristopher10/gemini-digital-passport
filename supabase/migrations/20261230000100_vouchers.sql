-- Prizes at 1, 2 and 4 stamps: the prompt bank (a page) and two gifts handed
-- over against a barcode. Safe to run before deploying.

alter table reward_tiers drop constraint reward_tiers_kind_check;
alter table reward_tiers add constraint reward_tiers_kind_check
  check (kind in ('physical', 'promo_code', 'prompt_bank'));
alter table reward_tiers add column note text;   -- shown under the barcode, e.g. opening hours

-- One barcode per guest per prize. Showing it does not use it up: the prize
-- is only taken when crew mark it as given (redemptions).
create table vouchers (
  code        text primary key check (code ~ '^[0-9]{8}$'),
  attendee_id bigint not null references attendees (id),
  tier_id     integer not null references reward_tiers (id),
  created_at  timestamptz not null default now(),
  unique (attendee_id, tier_id)
);
create index vouchers_tier_idx on vouchers (tier_id);
alter table vouchers enable row level security;

-- The guest taps Claim: check they have earned it, then return their barcode.
create function app.voucher(p_attendee bigint, p_tier integer)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_tier reward_tiers%rowtype;
  v_code text;
begin
  select * into v_tier from reward_tiers where id = p_tier;
  if not found or not v_tier.is_active or v_tier.kind <> 'physical' then
    return jsonb_build_object('status', 'tier_closed');
  end if;
  if (app.progress(p_attendee) ->> 'done')::integer < v_tier.threshold then
    return jsonb_build_object('status', 'not_eligible');
  end if;
  if exists (select 1 from redemptions where attendee_id = p_attendee and tier_id = p_tier) then
    return jsonb_build_object('status', 'already');
  end if;
  if v_tier.stock = 0 then
    return jsonb_build_object('status', 'out_of_stock');
  end if;

  loop
    select code into v_code from vouchers where attendee_id = p_attendee and tier_id = p_tier;
    exit when found;
    -- Random, so nobody can guess the next one. A clash just tries again.
    insert into vouchers (code, attendee_id, tier_id)
    values (lpad(((('x' || left(md5(gen_random_uuid()::text), 8))::bit(32)::bigint) % 100000000)::text, 8, '0'),
            p_attendee, p_tier)
    on conflict do nothing;
  end loop;
  return jsonb_build_object('status', 'ok', 'code', v_code);
end;
$$;

revoke execute on function app.voucher(bigint, integer) from public;
