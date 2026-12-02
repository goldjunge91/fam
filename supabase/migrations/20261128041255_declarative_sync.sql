CREATE TRIGGER gamification_household_participation_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_household_participation
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_personal_participation_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_personal_participation
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();
