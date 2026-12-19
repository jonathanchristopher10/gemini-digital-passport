-- Indexes on foreign keys flagged by the Supabase performance advisor.
-- Mostly they keep deletes fast (db:reset, removing a guest on request).
create index if not exists events_log_attendee_idx on events_log (attendee_id);
create index if not exists redemptions_promo_code_idx on redemptions (promo_code_id);
create index if not exists tags_booth_idx on tags (booth_id);
create index if not exists visits_tag_idx on visits (tag_id);
