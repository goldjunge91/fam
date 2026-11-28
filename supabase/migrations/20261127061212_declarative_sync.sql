SET local check_function_bodies = off;

ALTER TABLE "public"."gamification_legacy_migrations"
  DROP CONSTRAINT "gamification_legacy_migrations_snapshot_check";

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

CREATE OR REPLACE FUNCTION public.apply_gamification_command (
  p_operation_id uuid,
  p_command      jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_actor_account_id uuid := (select auth.uid());
  v_normalized_command jsonb;
  v_payload_digest text;
  v_kind text;
  v_lock_key text;
  v_stored_digest text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_result jsonb;
  v_result_code text;
  v_response jsonb;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if p_operation_id is null then
    raise exception using errcode = '22023', message = 'invalid_payload: operation_id fehlt';
  end if;

  v_normalized_command := private.normalize_gamification_command(p_command);
  v_payload_digest := private.gamification_payload_digest(v_normalized_command);
  v_kind := v_normalized_command ->> 'kind';
  v_lock_key := case
    when v_kind like 'personal_participation.%'
      then 'gamification:participation:personal:' || v_actor_account_id::text
    when v_kind like 'household_participation.%'
      then 'gamification:participation:household:' || v_actor_account_id::text || ':'
        || (v_normalized_command ->> 'householdId')
    when v_kind like 'source_outcome.%'
      then 'gamification:source:' || (v_normalized_command ->> 'scopeType') || ':'
        || (v_normalized_command ->> 'scopeId') || ':'
        || (v_normalized_command ->> 'sourceType') || ':'
        || (v_normalized_command ->> 'sourceCompletionId')
    else 'gamification:command:' || v_actor_account_id::text || ':' || v_kind
  end;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));

  -- The command ledger is read before any domain handler can mutate state.
  select results.payload_digest, results.result_code, results.result_payload
    into v_stored_digest, v_stored_result_code, v_stored_response
  from public.gamification_command_results as results
  where results.actor_account_id = v_actor_account_id
    and results.operation_id = p_operation_id
  for update;
  if found then
    if v_stored_digest <> v_payload_digest then
      raise exception using errcode = '23505', message = 'operation_payload_mismatch';
    end if;
    return jsonb_build_object(
      'operationId', p_operation_id::text,
      'payloadDigest', v_stored_digest,
      'resultCode', v_stored_result_code,
      'response', v_stored_response
    );
  end if;

  if v_kind like 'personal_participation.%' or v_kind like 'household_participation.%' then
    v_result := private.apply_gamification_participation_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind like 'source_outcome.%' then
    v_result := private.apply_gamification_source_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command,
      v_payload_digest
    );
  elsif v_kind like 'private_challenge.%' then
    v_result := private.apply_gamification_private_challenge_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind like 'household_challenge.%' then
    v_result := private.apply_gamification_household_challenge_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind like 'legacy.%' then
    v_result := private.apply_gamification_legacy_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind = 'personal_progress.reset' then
    v_result := private.apply_gamification_personal_reset_command(
      v_actor_account_id,
      p_operation_id
    );
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_result_code := v_result ->> 'resultCode';
  if v_result_code is null or v_result_code not in ('accepted', 'noop', 'projection_pending') then
    raise exception using errcode = '22023', message = 'gamification_result_code_invalid';
  end if;
  v_response := v_result -> 'response';
  insert into public.gamification_command_results (
    actor_account_id,
    operation_id,
    command_kind,
    payload_digest,
    normalized_command,
    result_payload,
    result_code
  ) values (
    v_actor_account_id,
    p_operation_id,
    v_kind,
    v_payload_digest,
    v_normalized_command,
    v_response,
    v_result_code
  );

  return jsonb_build_object(
    'operationId', p_operation_id::text,
    'payloadDigest', v_payload_digest,
    'resultCode', v_result_code,
    'response', v_response
  );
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

REVOKE ALL ON FUNCTION "public"."delete_household_with_gamification"(uuid) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.prepare_account_deletion()
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  uid uuid := (select auth.uid());
  rec record;
  other_admins integer;
  other_members integer;
  new_owner uuid;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  -- Gamification-Vorstufe (Design 17.2): private Contributor-Verknuepfungen
  -- und alle Account-owned Gamification-Daten vor dem Rest entfernen.
  perform private.gamification_prepare_account_deletion(uid);

  -- AI/Plus vorher deaktivieren: sonst verletzt die FK-Aktion auf
  -- ai_subscriber_id gleich den Active-Subscriber-Constraint.
  update public.households
  set ai_active = false, ai_expires_at = null, ai_updated_at = now(), ai_subscriber_id = null
  where ai_subscriber_id = uid;

  delete from public.revenuecat_ai_assignments where subscriber_user_id = uid;

  for rec in
    select household_id from public.revenuecat_plus_assignments where subscriber_user_id = uid
  loop
    delete from public.revenuecat_plus_assignments
    where subscriber_user_id = uid and household_id = rec.household_id;
    perform private.recompute_household_plus(rec.household_id);
  end loop;

  -- Haushalte, in denen dieser Nutzer Admin ist: Bricht ab, wenn er dort der
  -- letzte Admin waere UND noch andere Mitglieder zurueckbliebe. Der Abbruch
  -- rollt die ganze Funktion zurueck — die Edge Function sieht die Exception
  -- und fragt den Nutzer nach einer Entscheidung (Admin uebertragen oder
  -- Haushalt mitloeschen), bevor sie es erneut versucht.
  for rec in
    select hm.household_id, h.name
    from public.household_members hm
    join public.households h on h.id = hm.household_id
    where hm.user_id = uid and hm.role = 'admin'
  loop
    select count(*) into other_admins
    from public.household_members
    where household_id = rec.household_id and role = 'admin' and user_id <> uid;

    select count(*) into other_members
    from public.household_members
    where household_id = rec.household_id and user_id <> uid;

    if other_admins = 0 and other_members > 0 then
      raise exception 'last_admin_with_members: % (%)', rec.name, rec.household_id
        using errcode = 'FAM01';
    end if;
  end loop;

  -- Haushalte, in denen dieser Nutzer das letzte verbleibende Mitglied ist:
  -- komplett loeschen. Cascade raeumt household_members, child_profiles,
  -- fridge_items, shopping_list_items usw. mit ab (#98 AC "Haushalte mit
  -- weiteren Mitgliedern bleiben bestehen" — dieser Haushalt hat keine).
  delete from public.households h
  where exists (
    select 1 from public.household_members hm
    where hm.household_id = h.id and hm.user_id = uid
  )
  and (
    select count(*) from public.household_members hm2
    where hm2.household_id = h.id
  ) = 1;

  -- Verbleibende Haushalte, die dieser Nutzer erstellt hat: `created_by` auf
  -- ein verbleibendes Mitglied uebertragen (bevorzugt einen anderen Admin),
  -- sonst blockiert `on delete restrict` gleich die Profil-Loeschung.
  for rec in
    select id from public.households where created_by = uid
  loop
    select user_id into new_owner
    from public.household_members
    where household_id = rec.id and user_id <> uid
    order by (role = 'admin') desc, joined_at asc
    limit 1;

    if new_owner is not null then
      update public.households set created_by = new_owner where id = rec.id;
    end if;
  end loop;
end;
$function$;

ALTER TABLE "public"."gamification_legacy_migrations"
  ADD CONSTRAINT "gamification_legacy_migrations_snapshot_check"
    CHECK
    ((((decision = 'restart'::text) AND (legacy_count IS NULL) AND (legacy_best IS NULL) AND (legacy_last_date IS NULL)) OR ((decision = 'import'::text) AND (legacy_count IS NULL)
    AND (legacy_best IS NULL) AND (legacy_last_date IS NULL)) OR ((decision = 'import'::text) AND (legacy_count IS NOT NULL) AND (legacy_best IS
    NOT NULL) AND (legacy_count <= legacy_best) AND ((legacy_count > 0) = (legacy_last_date IS NOT NULL)))));

CREATE VIEW "public"."gamification_private_source_outcomes_v" WITH (security_invoker=true) AS  SELECT id,
    scope_type,
    scope_id,
    source_type,
    source_definition_version,
    source_completion_id,
    logical_source_key,
    occurred_at,
    domain_day,
    timezone_revision,
    state,
    source_revision,
    last_operation_id,
    evidence_id,
    sync_revision,
    created_at,
    updated_at
   FROM public.gamification_source_outcomes outcome
  WHERE ((scope_type = 'account'::text) AND (scope_id = ( SELECT auth.uid() AS uid)));

REVOKE ALL ON TABLE "public"."gamification_private_source_outcomes_v" FROM "anon";

REVOKE ALL ON FUNCTION "private"."apply_gamification_personal_reset_command"(uuid, uuid) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."gamification_prepare_account_deletion"(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."delete_household_with_gamification"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."delete_household_with_gamification"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."delete_household_with_gamification"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."delete_household_with_gamification"(uuid) TO "service_role";

REVOKE ALL ("created_at") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("created_at") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("evidence_id") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("evidence_id") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("last_operation_id") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("last_operation_id") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("logical_source_key") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("logical_source_key") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("updated_at") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("updated_at") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_private_source_outcomes_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_source_outcomes_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_private_source_outcomes_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_private_source_outcomes_v" TO "service_role";
