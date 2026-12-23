DROP TRIGGER "household_members_guard_blocked" ON "public"."household_members";

CREATE TRIGGER household_members_guard_blocked
  BEFORE INSERT OR UPDATE OF household_id, user_id ON public.household_members
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_blocked_household_member();
