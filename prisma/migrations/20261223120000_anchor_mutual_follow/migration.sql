-- Signup makes every new member and the network anchor follow each other, but
-- members who were imported or invited never got that. Backfill both directions.
-- Skips bots, inactive/deleted accounts and any pair where either side has blocked
-- the other. Idempotent; sends no notifications.
WITH anchor AS (
  SELECT id FROM "users" WHERE email = 'sndatarkar@gmail.com' LIMIT 1
), pairs AS (
  SELECT a.id AS anchor_id, u.id AS member_id
  FROM anchor a
  JOIN "users" u ON u.id <> a.id
  WHERE u.status = 'active'
    AND u.deleted_at IS NULL
    AND u.member_type NOT IN ('bot', 'system')
    AND NOT EXISTS (
      SELECT 1 FROM "user_blocks" b
      WHERE (b.blocker_id = a.id AND b.blocked_id = u.id)
         OR (b.blocker_id = u.id AND b.blocked_id = a.id)
    )
)
INSERT INTO "follows" ("id", "follower_id", "following_id", "created_at")
SELECT gen_random_uuid(), anchor_id, member_id, now() FROM pairs
UNION ALL
SELECT gen_random_uuid(), member_id, anchor_id, now() FROM pairs
ON CONFLICT ("follower_id", "following_id") DO NOTHING;
