SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.gamification_prepare_account_deletion (
  p_account_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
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
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_append_only()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if tg_op = 'DELETE'
     and pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true) = '1' then
    return old;
  end if;
  raise exception using
    errcode = '55000',
    message = 'Diese Gamification-Historie ist append-only';
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_command_result_revision()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if tg_op = 'DELETE' then
    if pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true) = '1' then
      return old;
    end if;
    raise exception using
      errcode = '55000',
      message = 'Gamification Command Result ist append-only';
  end if;

  if new.actor_account_id is distinct from old.actor_account_id
     or new.operation_id is distinct from old.operation_id
     or new.command_kind is distinct from old.command_kind
     or new.payload_digest is distinct from old.payload_digest
     or new.normalized_command is distinct from old.normalized_command
     or new.accepted_at is distinct from old.accepted_at
     or new.sync_revision is distinct from old.sync_revision
     or old.result_code <> 'projection_pending'
     or new.result_code <> 'accepted' then
    raise exception using
      errcode = '55000',
      message = 'Gamification Command Result ist append-only';
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_interval_close()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if TG_OP = 'DELETE'
     and pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true) = '1' then
    return old;
  end if;
  if TG_OP = 'DELETE'
     or pg_catalog.to_jsonb(new) - array['ended_at']
        is distinct from pg_catalog.to_jsonb(old) - array['ended_at']
     or old.ended_at is not null
     or new.ended_at is null then
    raise exception using
      errcode = '55000',
      message = 'Participation Interval ist append-only; nur einmal schliessbar';
  end if;
  return new;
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

  delete from public.household_members where household_id = p_household_id;
  delete from public.households where id = p_household_id;
end;
$function$;
