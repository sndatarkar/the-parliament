-- Name stones left on the website inauguration wall (/inauguration).
CREATE TABLE IF NOT EXISTS "inauguration_stones" (
    "id" UUID NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "hidden_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inauguration_stones_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "inauguration_stones_created_at_idx" ON "inauguration_stones"("created_at");

-- The app connects as the table owner and bypasses RLS; with no policies, API
-- clients can neither read nor write.
ALTER TABLE "inauguration_stones" ENABLE ROW LEVEL SECURITY;
