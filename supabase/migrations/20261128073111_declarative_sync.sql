SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.apply_gamification_personal_reset_command (
  p_actor_account_id uuid,
  p_operation_id     uuid
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_effective_at timestamptz := clock_timestamp();
  v_reset_revision bigint;
  v_participation_revision bigint;
  v_response jsonb;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:reset:' || p_actor_account_id::text, 701)
  );
  -- Delete-Bypass haerten (Grok-Review #12): ein fremd gesetztes Flag gilt
  -- nicht; nur die eigenen Loeschungen oeffnen die Guards.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);

  insert into public.gamification_personal_participation (
    owner_account_id, state, participation_revision, effective_at
  ) values (p_actor_account_id, 'disabled', 0, v_effective_at)
  on conflict (owner_account_id) do nothing;

  update public.gamification_personal_participation as participation
  set personal_reset_revision = participation.personal_reset_revision + 1,
      participation_revision = participation.participation_revision + 1,
      state = 'disabled',
      last_operation_id = p_operation_id,
      effective_at = v_effective_at
  where participation.owner_account_id = p_actor_account_id
  returning participation.personal_reset_revision,
            participation.participation_revision
       into v_reset_revision, v_participation_revision;

  -- Der offene Intervall endet an der verbindlichen Reset-Grenze; Historie
  -- und Migration Decision bleiben erhalten.
  update public.gamification_personal_intervals as interval_row
  set ended_at = v_effective_at
  where interval_row.owner_account_id = p_actor_account_id
    and interval_row.ended_at is null;

  delete from public.gamification_private_challenge_inputs
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_private_challenge_instances
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_xp_grants
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_achievement_states
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_contributions
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_active_days
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_protection_days
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_streaks
  where owner_account_id = p_actor_account_id;

  -- Nur der Legacy Snapshot wird geloescht; die Decision bleibt.
  update public.gamification_legacy_migrations as migration
  set legacy_count = null,
      legacy_best = null,
      legacy_last_date = null
  where migration.owner_account_id = p_actor_account_id;

  -- Private Source Outcomes und ihre Evidence fallen weg; Operations und
  -- Command Results bleiben als append-only Historie erhalten.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);
  delete from public.gamification_private_evidence
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'account' and scope_id = p_actor_account_id;

  -- Der Tages-Fold schreibt den geleerten Stand deterministisch nach.
  perform private.fold_gamification_personal_streak(p_actor_account_id);

  v_response := jsonb_build_object(
    'kind', 'personal_progress.reset',
    'personalResetRevision', v_reset_revision,
    'participationRevision', v_participation_revision,
    'effectiveAt', v_effective_at
  );
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$function$;

CREATE OR REPLACE FUNCTION private.gamification_prepare_account_deletion (
  p_account_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  -- Delete-Bypass haerten (Grok-Review #12): ein fremd gesetztes Flag gilt
  -- nicht; nur die eigenen Loeschungen oeffnen die Guards.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
  -- Append-only-Sperren der Historie-Tabellen (Evidence, Intervalle,
  -- Zeitversionen, Command Results) transaktionslokal oeffnen — einzig die
  -- Lifecycle-Folds duerfen loeschen (31/32 Guards).
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);

  -- Verknuepfte XP Grants neutralisieren, dann die privaten Links loeschen.
  update public.gamification_xp_grants as grant_row
  set state = 'neutralized',
      projection_revision = grant_row.projection_revision + 1,
      updated_at = now()
  where grant_row.owner_account_id = p_account_id
    and grant_row.state = 'active';

  delete from public.gamification_personal_contributions
  where owner_account_id = p_account_id;

  delete from public.gamification_private_challenge_inputs
  where owner_account_id = p_account_id;
  delete from public.gamification_private_challenge_instances
  where owner_account_id = p_account_id;
  delete from public.gamification_xp_grants
  where owner_account_id = p_account_id;
  delete from public.gamification_achievement_states
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_active_days
  where owner_account_id = p_account_id;
  delete from public.gamification_protection_days
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_streaks
  where owner_account_id = p_account_id;
  delete from public.gamification_legacy_migrations
  where owner_account_id = p_account_id;

  delete from public.gamification_personal_intervals
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_participation
  where owner_account_id = p_account_id;
  delete from public.gamification_household_intervals
  where owner_account_id = p_account_id;
  delete from public.gamification_household_participation
  where owner_account_id = p_account_id;
  delete from public.gamification_account_timezone_versions
  where owner_account_id = p_account_id;

  delete from public.gamification_private_evidence
  where owner_account_id = p_account_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'account' and scope_id = p_account_id;
  delete from public.gamification_source_operations
  where actor_account_id = p_account_id;
  delete from public.gamification_command_results
  where actor_account_id = p_account_id;

  -- Private Meal Logs und Food Entries folgen den Account-Loeschregeln.
  delete from public.food_entries where user_id = p_account_id;
  delete from public.private_meal_logs where owner_account_id = p_account_id;
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.delete_household_with_gamification (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_actor uuid := (select auth.uid());
  v_affected_accounts uuid[] := '{}';
  v_account uuid;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if not private.is_household_admin(p_household_id) then
    raise exception using errcode = '42501', message = 'gamification_household_admin_required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:household:delete:' || p_household_id::text, 701)
  );
  -- Delete-Bypass haerten (Grok-Review #12): ein fremd gesetztes Flag gilt
  -- nicht; nur die eigenen Loeschungen oeffnen die Guards.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
  -- Append-only-Sperren der Historie-Tabellen transaktionslokal oeffnen
  -- (31/32 Guards erlauben nur den Lifecycle-Folds das Loeschen).
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);

  select array_agg(distinct contribution.owner_account_id)
    into v_affected_accounts
  from public.gamification_personal_contributions as contribution
  where contribution.household_id = p_household_id;
  v_affected_accounts := coalesce(v_affected_accounts, '{}');

  update public.gamification_personal_contributions as contribution
  set state = 'reversed',
      projection_revision = contribution.projection_revision + 1,
      updated_at = now()
  where contribution.household_id = p_household_id
    and contribution.state = 'active';

  update public.gamification_xp_grants as grant_row
  set state = 'neutralized',
      projection_revision = grant_row.projection_revision + 1,
      updated_at = now()
  from public.gamification_personal_contributions as contribution
  where grant_row.contribution_id = contribution.id
    and contribution.household_id = p_household_id
    and grant_row.state = 'active';

  -- Verknuepfungen entfernen; verbliebene neutralisierte Grants folgen der
  -- Contribution-Kaskade, die Projektionen werden ohnehin neu gefaltet.
  delete from public.gamification_personal_contributions
  where household_id = p_household_id;

  -- Betroffene Accounts neu falten; Frozen Snapshots bleiben unveraendert.
  foreach v_account in array v_affected_accounts
  loop
    perform private.fold_gamification_private_challenges(v_account);
    perform private.fold_gamification_personal_streak(v_account);
  end loop;

  delete from public.gamification_household_challenge_inputs
  where household_id = p_household_id;
  delete from public.gamification_household_challenge_instances
  where household_id = p_household_id;
  delete from public.gamification_household_progress_weeks
  where household_id = p_household_id;
  delete from public.gamification_household_outcome_events
  where household_id = p_household_id;
  delete from public.gamification_household_evidence
  where household_id = p_household_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'household' and scope_id = p_household_id;
  delete from public.gamification_household_intervals
  where household_id = p_household_id;
  delete from public.gamification_household_participation
  where household_id = p_household_id;
  delete from public.gamification_household_timezone_versions
  where household_id = p_household_id;

  -- Source-Domain-Household-Daten vor dem Household selbst.
  delete from public.cooking_sessions where household_id = p_household_id;
  delete from public.recipe_publications where household_id = p_household_id;
  delete from public.shopping_runs where household_id = p_household_id;

  -- Guard-konforme Reihenfolge (03 household_members_guard_last_admin):
  -- zuerst Nicht-Admins, danach die Admins als letzte verbleibende Mitglieder.
  delete from public.household_members
  where household_id = p_household_id and role <> 'admin';
  delete from public.household_members
  where household_id = p_household_id;
  delete from public.households where id = p_household_id;
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
end;
$function$;
