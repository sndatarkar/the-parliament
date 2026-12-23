-- Link-preview image and cover alt text for events. Both optional.
ALTER TABLE "events" ADD COLUMN "banner_alt" VARCHAR(300),
                     ADD COLUMN "share_image_url" TEXT;

-- Event forms used to save the typed India time as if it were UTC, and pages
-- showed it back in UTC. Both now use India time, so the two published events created
-- before this change ("Open mic", "NNAWCA Website Launch 2026") move back 5:30
-- to keep showing the time their organiser typed.
UPDATE "events"
SET "starts_at" = "starts_at" - INTERVAL '5 hours 30 minutes',
    "ends_at"   = "ends_at"   - INTERVAL '5 hours 30 minutes'
WHERE "id" IN ('b50e34bb-1f3b-4800-a9e2-6e492db5e71a', 'cac6dd7d-4cec-4fcd-ad23-fbd998882707');
