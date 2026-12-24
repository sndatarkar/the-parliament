-- 1. Vyapaar RLS: the member/player policies queried their own table, so Postgres
-- rejected every client read with 42P17 "infinite recursion detected in policy".
-- The realtime.messages gates read these tables, so private match/room channel
-- subscribes failed too and the game ran on its polling fallback.
-- Own-row access is all those gates (and the match/room policies) need.
-- Guarded: local/test Postgres has no auth schema or authenticated role.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    DROP POLICY IF EXISTS "vyapaar_match_player_select_own_match" ON "vyapaar_match_player";
    DROP POLICY IF EXISTS "vyapaar_match_player_select_own" ON "vyapaar_match_player";
    CREATE POLICY "vyapaar_match_player_select_own" ON "vyapaar_match_player"
      FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

    DROP POLICY IF EXISTS "vyapaar_room_member_select_own_room" ON "vyapaar_room_member";
    DROP POLICY IF EXISTS "vyapaar_room_member_select_own" ON "vyapaar_room_member";
    CREATE POLICY "vyapaar_room_member_select_own" ON "vyapaar_room_member"
      FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
  END IF;
END $$;

-- 2. Lookups and foreign keys that had no usable index. IF NOT EXISTS so a manual
-- pre-apply on prod is a no-op.
CREATE INDEX IF NOT EXISTS "post_impressions_post_id_idx" ON "post_impressions"("post_id");
CREATE INDEX IF NOT EXISTS "saved_posts_post_id_idx" ON "saved_posts"("post_id");
CREATE INDEX IF NOT EXISTS "post_mentions_user_id_idx" ON "post_mentions"("user_id");
CREATE INDEX IF NOT EXISTS "comments_parent_id_idx" ON "comments"("parent_id");
CREATE INDEX IF NOT EXISTS "messages_reply_to_id_idx" ON "messages"("reply_to_id");
CREATE INDEX IF NOT EXISTS "event_rsvps_user_id_idx" ON "event_rsvps"("user_id");
CREATE INDEX IF NOT EXISTS "event_attendance_user_id_idx" ON "event_attendance"("user_id");
CREATE INDEX IF NOT EXISTS "businesses_owner_id_idx" ON "businesses"("owner_id");
CREATE INDEX IF NOT EXISTS "user_badges_badge_id_awarded_at_idx" ON "user_badges"("badge_id", "awarded_at");
CREATE INDEX IF NOT EXISTS "vyapaar_room_member_user_id_idx" ON "vyapaar_room_member"("user_id");

-- 3. Redundant indexes: each is a duplicate or leading prefix of another index on
-- the same table, so it only costs writes and disk.
DROP INDEX IF EXISTS "comments_post_id_idx";
DROP INDEX IF EXISTS "committee_members_committee_idx";
DROP INDEX IF EXISTS "endorsements_verification_id_idx";
DROP INDEX IF EXISTS "flag_challenges_post_id_idx";
DROP INDEX IF EXISTS "hidden_posts_user_id_idx";
DROP INDEX IF EXISTS "interests_slug_idx";
DROP INDEX IF EXISTS "message_reactions_message_id_idx";
DROP INDEX IF EXISTS "poll_eligibility_poll_id_idx";
DROP INDEX IF EXISTS "posts_author_id_idx";
DROP INDEX IF EXISTS "vyapaar_match_status_idx";
