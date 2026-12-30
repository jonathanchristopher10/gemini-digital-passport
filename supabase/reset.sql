-- Clear guests and everything they did, between dry runs.
-- Keeps booths, tags (so written NFC tags stay valid), tiers, codes and prompts.
-- Gives back prize stock that was taken and frees promo codes.

update reward_tiers t
set stock = t.stock + r.n
from (select tier_id, count(*)::int as n from redemptions group by tier_id) r
where r.tier_id = t.id and t.stock is not null;

update promo_codes set attendee_id = null, assigned_at = null where attendee_id is not null;

truncate vouchers, redemptions, prompt_events, login_links, visits, events_log, rate_events;

-- delete, not truncate: promo_codes still references attendees (all nulls now).
delete from attendees;
