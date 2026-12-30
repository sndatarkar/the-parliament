-- Signup and admin invites never saved the member's school, and the directory and
-- /network only list members who have one, so everyone who joined that way was hidden.
-- Gives them the default school (the oldest one, same as getDefaultSchoolId).
-- Accounts that never confirmed their email are left alone: most are bot signups, and
-- this would list them. A real person among them gets their school when they sign in.
-- Idempotent.
UPDATE "users"
SET "school_id" = (SELECT id FROM "schools" ORDER BY created_at ASC LIMIT 1),
    "updated_at" = now()
WHERE "school_id" IS NULL
  AND "email_verified_at" IS NOT NULL
  AND "deleted_at" IS NULL
  AND "member_type" NOT IN ('bot', 'system');
