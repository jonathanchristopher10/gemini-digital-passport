-- Prizes at 1, 2 and 4 stamps: the prompt collection (a page) and two gifts
-- handed over by crew. Safe to run before deploying.

alter table reward_tiers drop constraint reward_tiers_kind_check;
alter table reward_tiers add constraint reward_tiers_kind_check
  check (kind in ('physical', 'promo_code', 'prompt_bank'));
alter table reward_tiers add column note text;   -- shown to guests, e.g. opening hours
