-- Task 12.3 (Property 18) Befund: die Gamification-Sync-Cursor lesen
-- (sync_revision, id) aufsteigend. Ohne monotone Revision bleiben neue Zeilen
-- mit zufaellig kleinerer UUID hinter dem Cursor unsichtbar, und Updates
-- (Outcome-Reverse, Event-State, Meal-Log-State) werden nie erneut gepullt.
-- Eine gemeinsame Sequenz plus Insert/Update-Trigger nach dem Muster von
-- private.assign_transaction_sync_sequence (08_inventory.sql) stellt die
-- monotone Ordnung her. Projektionstabellen mit eigenem
-- projection_revision-Cursor brauchen den Trigger nicht.

create sequence if not exists public.gamification_sync_revision_seq;

create or replace function private.assign_gamification_sync_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Nur echte fachliche Aenderungen ruecken den Cursor vor: die Fold-Upserts
  -- feuern auch bei unveraendertem Stand, und ein No-Op-Update darf weder
  -- einen Re-Pull ausloesen noch die Idempotenz des Reconcilers brechen.
  -- `updated_at` zaehlt dabei nicht als Aenderung — die Folds schreiben ihn
  -- bei jedem Lauf neu, ohne die fachliche Revision zu erhoehen (dieselbe
  -- No-Op-Definition wie gamificationMismatchColumn im Client, Grok-Review #9).
  if tg_op = 'UPDATE'
     and (pg_catalog.to_jsonb(new) - 'sync_revision' - 'updated_at')
         is not distinct from (pg_catalog.to_jsonb(old) - 'sync_revision' - 'updated_at') then
    new.sync_revision := old.sync_revision;
    return new;
  end if;
  new.sync_revision := pg_catalog.nextval('public.gamification_sync_revision_seq');
  return new;
end;
$$;

revoke execute on function private.assign_gamification_sync_revision()
  from public, anon, authenticated, service_role;

-- Globale Definitionen (append-only, neue Versionen).
drop trigger if exists gamification_source_definitions_sync_revision
  on public.gamification_source_definitions;
create trigger gamification_source_definitions_sync_revision
  before insert on public.gamification_source_definitions
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_xp_rules_sync_revision
  on public.gamification_xp_rules;
create trigger gamification_xp_rules_sync_revision
  before insert on public.gamification_xp_rules
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_achievement_definitions_sync_revision
  on public.gamification_achievement_definitions;
create trigger gamification_achievement_definitions_sync_revision
  before insert on public.gamification_achievement_definitions
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_private_challenge_definitions_sync_revision
  on public.gamification_private_challenge_definitions;
create trigger gamification_private_challenge_definitions_sync_revision
  before insert on public.gamification_private_challenge_definitions
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_household_challenge_definitions_sync_revision
  on public.gamification_household_challenge_definitions;
create trigger gamification_household_challenge_definitions_sync_revision
  before insert on public.gamification_household_challenge_definitions
  for each row execute function private.assign_gamification_sync_revision();

-- Append-only-Ledger und Historie.
drop trigger if exists gamification_command_results_sync_revision
  on public.gamification_command_results;
create trigger gamification_command_results_sync_revision
  before insert or update on public.gamification_command_results
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_source_operations_sync_revision
  on public.gamification_source_operations;
create trigger gamification_source_operations_sync_revision
  before insert on public.gamification_source_operations
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_private_evidence_sync_revision
  on public.gamification_private_evidence;
create trigger gamification_private_evidence_sync_revision
  before insert on public.gamification_private_evidence
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_personal_intervals_sync_revision
  on public.gamification_personal_intervals;
create trigger gamification_personal_intervals_sync_revision
  before insert or update on public.gamification_personal_intervals
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_household_intervals_sync_revision
  on public.gamification_household_intervals;
create trigger gamification_household_intervals_sync_revision
  before insert or update on public.gamification_household_intervals
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_account_timezone_versions_sync_revision
  on public.gamification_account_timezone_versions;
create trigger gamification_account_timezone_versions_sync_revision
  before insert on public.gamification_account_timezone_versions
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_household_timezone_versions_sync_revision
  on public.gamification_household_timezone_versions;
create trigger gamification_household_timezone_versions_sync_revision
  before insert on public.gamification_household_timezone_versions
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_legacy_migrations_sync_revision
  on public.gamification_legacy_migrations;
create trigger gamification_legacy_migrations_sync_revision
  before insert or update on public.gamification_legacy_migrations
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_personal_participation_sync_revision
  on public.gamification_personal_participation;
create trigger gamification_personal_participation_sync_revision
  before insert or update on public.gamification_personal_participation
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_household_participation_sync_revision
  on public.gamification_household_participation;
create trigger gamification_household_participation_sync_revision
  before insert or update on public.gamification_household_participation
  for each row execute function private.assign_gamification_sync_revision();

-- Veraenderbare Zeilen: jede fachliche Aenderung erhoeht die Revision,
-- damit der Cursor sie erneut sieht (Outcome-States, Event-States,
-- Meal-Log-States).
drop trigger if exists gamification_source_outcomes_sync_revision
  on public.gamification_source_outcomes;
create trigger gamification_source_outcomes_sync_revision
  before insert or update on public.gamification_source_outcomes
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_household_outcome_events_sync_revision
  on public.gamification_household_outcome_events;
create trigger gamification_household_outcome_events_sync_revision
  before insert or update on public.gamification_household_outcome_events
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists private_meal_logs_sync_revision
  on public.private_meal_logs;
create trigger private_meal_logs_sync_revision
  before insert or update on public.private_meal_logs
  for each row execute function private.assign_gamification_sync_revision();

-- Projektionstabellen: ihr sync_revision dient als Pull-Cursor (Revision-Apply
-- und Konfliktregeln bleiben bei projection_revision). Jede Fold-Aenderung
-- muss den Cursor vorruecken, sonst verschwinden neue Zeilen hinter ihm.
drop trigger if exists gamification_personal_contributions_sync_revision
  on public.gamification_personal_contributions;
create trigger gamification_personal_contributions_sync_revision
  before insert or update on public.gamification_personal_contributions
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_xp_grants_sync_revision
  on public.gamification_xp_grants;
create trigger gamification_xp_grants_sync_revision
  before insert or update on public.gamification_xp_grants
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_achievement_states_sync_revision
  on public.gamification_achievement_states;
create trigger gamification_achievement_states_sync_revision
  before insert or update on public.gamification_achievement_states
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_private_challenge_instances_sync_revision
  on public.gamification_private_challenge_instances;
create trigger gamification_private_challenge_instances_sync_revision
  before insert or update on public.gamification_private_challenge_instances
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_private_challenge_inputs_sync_revision
  on public.gamification_private_challenge_inputs;
create trigger gamification_private_challenge_inputs_sync_revision
  before insert or update on public.gamification_private_challenge_inputs
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_personal_active_days_sync_revision
  on public.gamification_personal_active_days;
create trigger gamification_personal_active_days_sync_revision
  before insert or update on public.gamification_personal_active_days
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_protection_days_sync_revision
  on public.gamification_protection_days;
create trigger gamification_protection_days_sync_revision
  before insert or update on public.gamification_protection_days
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_protection_grants_sync_revision
  on public.gamification_protection_grants;
create trigger gamification_protection_grants_sync_revision
  before insert or update on public.gamification_protection_grants
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_personal_streaks_sync_revision
  on public.gamification_personal_streaks;
create trigger gamification_personal_streaks_sync_revision
  before insert or update on public.gamification_personal_streaks
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_household_progress_weeks_sync_revision
  on public.gamification_household_progress_weeks;
create trigger gamification_household_progress_weeks_sync_revision
  before insert or update on public.gamification_household_progress_weeks
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_household_challenge_instances_sync_revision
  on public.gamification_household_challenge_instances;
create trigger gamification_household_challenge_instances_sync_revision
  before insert or update on public.gamification_household_challenge_instances
  for each row execute function private.assign_gamification_sync_revision();
drop trigger if exists gamification_household_challenge_inputs_sync_revision
  on public.gamification_household_challenge_inputs;
create trigger gamification_household_challenge_inputs_sync_revision
  before insert or update on public.gamification_household_challenge_inputs
  for each row execute function private.assign_gamification_sync_revision();
