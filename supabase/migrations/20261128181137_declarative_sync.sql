SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.delete_household_gamification_data (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_affected_accounts uuid[] := '{}';
  v_account uuid;
begin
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
end;
$function$;

CREATE OR REPLACE FUNCTION private.delete_orphaned_household()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_previous_flag text := pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true);
begin
  if not exists (
    select 1 from public.household_members
    where household_id = old.household_id
  ) then
    -- Der Orphan-Pfad hat denselben Loeschvertrag wie die RPC (43): erst die
    -- Gamification-Daten (43 teilt private.delete_household_gamification_data
    -- mit der RPC), dann der Household. Das Delete-Flag oeffnet die Guards
    -- (31/32) und stellt den Aufrufer-Stand danach wieder her.
    perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);
    perform private.delete_household_gamification_data(old.household_id);
    delete from public.households where id = old.household_id;
    perform pg_catalog.set_config(
      'fam.gamification_allow_evidence_delete', coalesce(v_previous_flag, '0'), true
    );
  end if;

  return old;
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

  perform private.delete_household_gamification_data(p_household_id);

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
