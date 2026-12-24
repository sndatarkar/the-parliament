-- Vyapaar matches: readable only by their players; all writes via the DB owner role Prisma connects as (bypasses RLS).
ALTER TABLE "vyapaar_match" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "vyapaar_match_player" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vyapaar_match_select_player" ON "vyapaar_match";
CREATE POLICY "vyapaar_match_select_player" ON "vyapaar_match"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "vyapaar_match_player" p WHERE p.match_id = "vyapaar_match".id AND p.user_id = (SELECT auth.uid()))
  );

-- Own row only: a policy that queries its own table fails with 42P17 (infinite recursion).
DROP POLICY IF EXISTS "vyapaar_match_player_select_own_match" ON "vyapaar_match_player";
DROP POLICY IF EXISTS "vyapaar_match_player_select_own" ON "vyapaar_match_player";
CREATE POLICY "vyapaar_match_player_select_own" ON "vyapaar_match_player"
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
-- No INSERT/UPDATE/DELETE policies: only the DB owner role Prisma connects as (bypasses RLS) writes.
-- Note: state JSON holds server-only fields; reads must go through the server's publicView, never raw supabase-js. RLS here is belt-and-suspenders.
