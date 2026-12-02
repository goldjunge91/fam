CREATE TRIGGER gamification_achievement_states_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_achievement_states
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_household_challenge_inputs_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_household_challenge_inputs
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_household_challenge_instances_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_household_challenge_instances
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_household_progress_weeks_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_household_progress_weeks
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_personal_active_days_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_personal_active_days
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_personal_contributions_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_personal_contributions
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_personal_streaks_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_personal_streaks
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_private_challenge_inputs_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_private_challenge_inputs
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_private_challenge_instances_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_private_challenge_instances
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_protection_days_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_protection_days
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_xp_grants_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_xp_grants
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();
