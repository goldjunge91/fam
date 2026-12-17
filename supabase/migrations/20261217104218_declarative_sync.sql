SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.fold_gamification_personal_projection (
  p_scope_type           text,
  p_scope_id             uuid,
  p_source_type          text,
  p_source_completion_id uuid,
  p_evidence_id          uuid,
  p_result_state         text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_outcome_id uuid;
  v_occurred_at timestamptz;
  v_actor uuid;
  v_personal_ok boolean := false;
  v_household_ok boolean := false;
  v_participation_ok boolean := false;
  v_contribution_id uuid;
  v_rule_id text;
  v_rule_version integer;
  v_awarded_xp integer;
  v_definition record;
  v_active_outcomes bigint;
  v_active_contributions bigint;
  v_count bigint;
  v_new_state text;
begin
  select outcome.id, outcome.occurred_at
    into v_outcome_id, v_occurred_at
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = p_scope_type
    and outcome.scope_id = p_scope_id
    and outcome.source_type = p_source_type
    and outcome.source_completion_id = p_source_completion_id;
  if v_outcome_id is null then
    raise exception using errcode = '0A000', message = 'gamification_projection_outcome_missing';
  end if;

  if p_scope_type = 'account' then
    v_actor := p_scope_id;
  elsif p_source_type = 'shopping_run_completed' then
    -- Der Beleg nennt das ausführende Mitglied. Punkte gehören dem ursprünglichen Einkauf.
    select evidence.actor_account_id into v_actor
    from public.gamification_household_evidence as evidence
    where evidence.household_id = p_scope_id and evidence.source_type = p_source_type
      and evidence.source_completion_id = p_source_completion_id and evidence.action = 'complete';
    if found and v_actor is null then
      return;
    end if;
  else
    select evidence.actor_account_id into v_actor
    from public.gamification_household_evidence as evidence
    where evidence.id = p_evidence_id;
  end if;
  if v_actor is null then
    raise exception using errcode = '0A000', message = 'gamification_projection_actor_missing';
  end if;

  -- Participation gates (Design 9.2): eine Contribution braucht beide aktiven
  -- Intervalle bei occurred_at, private XP das persoenliche Intervall.
  -- Reversal neutralisiert unabhaengig von einer erneuten Pruefung.
  if p_result_state = 'active' then
    select exists (
      select 1
      from public.gamification_personal_intervals as personal_interval
      where personal_interval.owner_account_id = v_actor
        and personal_interval.started_at <= v_occurred_at
        and (personal_interval.ended_at is null or v_occurred_at < personal_interval.ended_at)
    ) into v_personal_ok;

    if p_scope_type = 'household' then
      select exists (
        select 1
        from public.gamification_household_intervals as household_interval
        where household_interval.owner_account_id = v_actor
          and household_interval.household_id = p_scope_id
          and household_interval.started_at <= v_occurred_at
          and (household_interval.ended_at is null or v_occurred_at < household_interval.ended_at)
      ) into v_household_ok;
    end if;

    v_participation_ok := case
      when p_scope_type = 'account' then v_personal_ok
      else v_personal_ok and v_household_ok
    end;
  end if;

  -- Personal Contribution (nur Household Outcomes; private Meal Logs brauchen
  -- keine Contribution-Zeile, Design 9.2).
  if p_scope_type = 'household' then
    if p_result_state = 'active' and v_participation_ok then
      insert into public.gamification_personal_contributions (
        owner_account_id, household_id, outcome_id, state, projection_revision
      ) values (v_actor, p_scope_id, v_outcome_id, 'active', 1)
      on conflict (owner_account_id, outcome_id) do update
        set state = 'active',
            projection_revision = case
              when public.gamification_personal_contributions.state is distinct from 'active'
                then public.gamification_personal_contributions.projection_revision + 1
              else public.gamification_personal_contributions.projection_revision
            end,
            updated_at = now()
      returning id into v_contribution_id;
    elsif p_result_state <> 'active' then
      update public.gamification_personal_contributions as contribution
      set state = 'reversed',
          projection_revision = contribution.projection_revision + 1,
          updated_at = now()
      where contribution.owner_account_id = v_actor
        and contribution.outcome_id = v_outcome_id
        and contribution.state = 'active'
      returning contribution.id into v_contribution_id;
    end if;
  end if;

  -- XP Grant: genau eine Referenz, versionierte Regel (Design 9.3).
  select rule.rule_id, rule.rule_version, rule.awarded_xp
    into v_rule_id, v_rule_version, v_awarded_xp
  from public.gamification_xp_rules as rule
  where rule.allowed_source_types @> array[p_source_type]
  order by rule.rule_version desc
  limit 1;

  if v_rule_id is not null then
    if p_result_state = 'active' then
      if p_scope_type = 'account' and v_participation_ok then
        insert into public.gamification_xp_grants (
          owner_account_id, rule_id, rule_version, awarded_xp,
          source_outcome_id, state, projection_revision
        ) values (v_actor, v_rule_id, v_rule_version, v_awarded_xp,
                  v_outcome_id, 'active', 1)
        on conflict (owner_account_id, rule_id, rule_version, source_outcome_id)
          where source_outcome_id is not null
        do update
          set state = 'active',
              projection_revision = case
                when public.gamification_xp_grants.state is distinct from 'active'
                  then public.gamification_xp_grants.projection_revision + 1
                else public.gamification_xp_grants.projection_revision
              end,
              updated_at = now();
      elsif p_scope_type = 'household' and v_contribution_id is not null then
        insert into public.gamification_xp_grants (
          owner_account_id, rule_id, rule_version, awarded_xp,
          contribution_id, state, projection_revision
        ) values (v_actor, v_rule_id, v_rule_version, v_awarded_xp,
                  v_contribution_id, 'active', 1)
        on conflict (owner_account_id, rule_id, rule_version, contribution_id)
          where contribution_id is not null
        do update
          set state = 'active',
              projection_revision = case
                when public.gamification_xp_grants.state is distinct from 'active'
                  then public.gamification_xp_grants.projection_revision + 1
                else public.gamification_xp_grants.projection_revision
              end,
              updated_at = now();
      end if;
    else
      update public.gamification_xp_grants as grant_row
      set state = 'neutralized',
          projection_revision = grant_row.projection_revision + 1,
          updated_at = now()
      where grant_row.owner_account_id = v_actor
        and grant_row.state = 'active'
        and (
          grant_row.source_outcome_id = v_outcome_id
          or (v_contribution_id is not null and grant_row.contribution_id = v_contribution_id)
        );
    end if;
  end if;

  -- Achievement States: Schwellen aus unveraenderlichen Definitionen (Design 9.4).
  for v_definition in
    select definition.definition_id, definition.definition_version,
           definition.threshold, definition.unit, definition.allowed_source_types
    from public.gamification_achievement_definitions as definition
    where definition.allowed_source_types @> array[p_source_type]
    order by definition.definition_id, definition.definition_version
  loop
    select count(*) into v_active_outcomes
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'account'
      and outcome.scope_id = v_actor
      and outcome.state = 'active'
      and outcome.source_type = any(v_definition.allowed_source_types);

    select count(*) into v_active_contributions
    from public.gamification_personal_contributions as contribution
    join public.gamification_source_outcomes as outcome
      on outcome.id = contribution.outcome_id
    where contribution.owner_account_id = v_actor
      and contribution.state = 'active'
      and outcome.state = 'active'
      and outcome.source_type = any(v_definition.allowed_source_types);

    v_count := case v_definition.unit
      when 'active_outcomes' then v_active_outcomes + v_active_contributions
      when 'active_personal_contributions' then v_active_contributions
      when 'active_meal_logs' then v_active_outcomes
      else 0
    end;
    v_new_state := case when v_count >= v_definition.threshold then 'unlocked' else 'locked' end;

    insert into public.gamification_achievement_states (
      owner_account_id, definition_id, definition_version, state, unlocked_at, projection_revision
    ) values (
      v_actor, v_definition.definition_id, v_definition.definition_version, v_new_state,
      case when v_new_state = 'unlocked' then now() else null end, 1
    )
    on conflict (owner_account_id, definition_id, definition_version) do update
      set state = excluded.state,
          unlocked_at = case
            when public.gamification_achievement_states.state = 'unlocked'
              then public.gamification_achievement_states.unlocked_at
            when excluded.state = 'unlocked' then now()
            else public.gamification_achievement_states.unlocked_at
          end,
          projection_revision = case
            when public.gamification_achievement_states.state is distinct from excluded.state
              then public.gamification_achievement_states.projection_revision + 1
            else public.gamification_achievement_states.projection_revision
          end,
          updated_at = now();
  end loop;

  -- Tages-Fold (Task 14.1): Active Days, Protection und Streak folgen dem
  -- selben bestaetigten Stand im selben Projection-Savepoint.
  perform private.fold_gamification_personal_streak(v_actor);

  -- Private-Challenge-Fold (Task 15.1): eigene erlaubte Quellen im Fenster,
  -- Reversal/Restoration nur vor dem Instance-Ende.
  perform private.fold_gamification_private_challenges(v_actor);
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_evidence_revision()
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
      message = 'Gamification Evidence ist append-only';
  end if;

  -- Beim Löschen eines Profils entfernt der Fremdschlüssel ausschließlich
  -- dessen Verweis. Der gemeinsame Beleg bleibt unverändert erhalten.
  if tg_table_name = 'gamification_household_evidence' and pg_catalog.pg_trigger_depth() > 1 then
    if old.actor_account_id is not null and new.actor_account_id is null
       and not exists (select 1 from public.profiles where id = old.actor_account_id)
       and (pg_catalog.to_jsonb(new) - 'actor_account_id') = (pg_catalog.to_jsonb(old) - 'actor_account_id') then
      return new;
    end if;
  end if;

  if (pg_catalog.to_jsonb(new) - array['projection_state', 'source_revision'])
     is distinct from (pg_catalog.to_jsonb(old) - array['projection_state', 'source_revision']) then
    raise exception using
      errcode = '55000',
      message = 'Gamification Evidence ist append-only';
  end if;

  if new.projection_state is distinct from old.projection_state
     and new.projection_state not in ('projection_pending', 'projection_confirmed', 'projection_failed') then
    raise exception using
      errcode = '23514',
      message = 'Ungueltiger Projection State';
  end if;

  if new.source_revision is not null
     and (new.source_revision <= 0 or (old.source_revision is not null and new.source_revision < old.source_revision)) then
    raise exception using
      errcode = '23514',
      message = 'Source Revision muss steigen';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.apply_shopping_run (
  p_operation_id       uuid,
  p_household_id       uuid,
  p_shopping_run_id    uuid,
  p_action             text,
  p_occurred_at        timestamp with time zone,
  p_domain_day         date,
  p_timezone_revision  bigint,
  p_transfer_leg_ids   uuid[],
  p_inventory_item_ids uuid[],
  p_payload            jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_actor_account_id uuid := (select auth.uid());
  v_source_action text;
  v_command jsonb;
  v_normalized_command jsonb;
  v_payload_digest text;
  v_stored_digest text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_run public.shopping_runs%rowtype;
  v_leg record;
  v_count integer := 0;
  v_result jsonb;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'shopping_run_auth_required';
  end if;
  if p_operation_id is null or p_shopping_run_id is null then
    raise exception using errcode = '22023', message = 'invalid_payload: Shopping Run ID fehlt';
  end if;
  if p_action is null or p_action not in ('complete', 'reverse', 'restore') then
    raise exception using errcode = '22023', message = 'invalid_payload: Shopping Run Action ist ungueltig';
  end if;
  if p_timezone_revision is null or p_timezone_revision < 1 then
    raise exception using errcode = '22023', message = 'invalid_payload: Timezone Revision ist ungueltig';
  end if;
  if p_transfer_leg_ids is null or p_inventory_item_ids is null
     or cardinality(p_transfer_leg_ids) < 1
     or cardinality(p_inventory_item_ids) < 1
     or cardinality(p_transfer_leg_ids) <> cardinality(p_inventory_item_ids) then
    raise exception using errcode = '22023', message = 'invalid_payload: Shopping Run braucht einen nichtleeren atomaren Transfer';
  end if;
  if (select count(*) from pg_catalog.unnest(p_transfer_leg_ids) as transfer_leg(id))
       <> (select count(distinct transfer_leg.id) from pg_catalog.unnest(p_transfer_leg_ids) as transfer_leg(id))
     or (select count(*) from pg_catalog.unnest(p_inventory_item_ids) as inventory_item(id))
       <> (select count(distinct inventory_item.id) from pg_catalog.unnest(p_inventory_item_ids) as inventory_item(id)) then
    raise exception using errcode = '22023', message = 'invalid_payload: Transfer-IDs duerfen nicht doppelt vorkommen';
  end if;
  if jsonb_typeof(p_payload) <> 'object'
     or p_payload ->> 'shoppingRunId' is distinct from p_shopping_run_id::text
     or p_payload -> 'transferLegIds' is distinct from to_jsonb(p_transfer_leg_ids)
     or p_payload -> 'inventoryItemIds' is distinct from to_jsonb(p_inventory_item_ids) then
    raise exception using errcode = '22023', message = 'shopping_run_evidence_mismatch';
  end if;
  if not exists (
    select 1
    from public.household_members as member
    where member.household_id = p_household_id
      and member.user_id = v_actor_account_id
  ) then
    raise exception using errcode = '42501', message = 'shopping_run_membership_required';
  end if;

  v_source_action := p_action;
  v_command := jsonb_build_object(
    'kind', 'source_outcome.' || v_source_action,
    'scopeType', 'household',
    'scopeId', p_household_id::text,
    'sourceType', 'shopping_run_completed',
    'sourceCompletionId', p_shopping_run_id::text,
    'occurredAt', to_char(p_occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'domainDay', p_domain_day::text,
    'timezoneRevision', p_timezone_revision,
    'payload', p_payload
  );
  v_normalized_command := private.normalize_gamification_command(v_command);
  v_payload_digest := private.gamification_payload_digest(v_normalized_command);
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'gamification:source:household:' || p_household_id::text
        || ':shopping_run_completed:' || p_shopping_run_id::text,
      701
    )
  );

  -- Abgleichsnummern eines Haushalts müssen in derselben Reihenfolge sichtbar werden.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('shopping_history:' || p_household_id::text, 701)
  );
  select result.payload_digest, result.result_code, result.result_payload
    into v_stored_digest, v_stored_result_code, v_stored_response
  from public.gamification_command_results as result
  where result.actor_account_id = v_actor_account_id
    and result.operation_id = p_operation_id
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

  select run.* into v_run
  from public.shopping_runs as run
  where run.id = p_shopping_run_id
    and run.household_id = p_household_id
  for update;

  if (p_action = 'complete' and v_run.id is not null)
     or (p_action = 'reverse' and v_run.state is distinct from 'active')
     or (p_action = 'restore' and v_run.state is distinct from 'reversed') then
    raise exception using errcode = '22023', message = 'shopping_run_invalid_transition';
  end if;

  if p_action = 'complete' then
    insert into public.shopping_runs (
      id, household_id, actor_account_id, source_type,
      completion_operation_id, last_operation_id, state,
      transfer_leg_ids, inventory_item_ids, transfer_leg_count,
      inventory_item_count, source_revision, occurred_at, domain_day
    ) values (
      p_shopping_run_id, p_household_id, v_actor_account_id, 'shopping_run_completed',
      p_operation_id, p_operation_id, 'active',
      p_transfer_leg_ids, p_inventory_item_ids, cardinality(p_transfer_leg_ids),
      cardinality(p_inventory_item_ids), 1, p_occurred_at, p_domain_day
    );
  else
    if v_run.transfer_leg_ids is distinct from p_transfer_leg_ids
       or v_run.inventory_item_ids is distinct from p_inventory_item_ids
       or v_run.occurred_at is distinct from p_occurred_at
       or v_run.domain_day is distinct from p_domain_day
       or not exists (
         select 1 from public.gamification_household_evidence e
         where e.household_id = p_household_id and e.operation_id = v_run.completion_operation_id
           and e.source_completion_id = v_run.id and e.action = 'complete'
           and e.timezone_revision = p_timezone_revision and e.payload = p_payload
       ) then
      raise exception using errcode = '22023', message = 'shopping_run_evidence_mismatch';
    end if;

    -- Die Abschlussreihenfolge bleibt bindend. Die Sperrreihenfolge folgt der Los-ID.
    perform 1 from public.fridge_items
     where household_id = p_household_id and id = any(v_run.inventory_item_ids)
     order by id for update;

    for v_leg in
      select item.id, item.product_id, item.location_id, original.quantity, latest.id as previous_id
      from unnest(v_run.transfer_leg_ids, v_run.inventory_item_ids) with ordinality as leg(tx, lot, pos)
      join public.shopping_history h
        on h.household_id = p_household_id and h.shopping_run_id = v_run.id
       and h.transaction_id = leg.tx and h.inventory_item_id = leg.lot
       and h.evidence_id::text = p_payload -> 'evidenceIds' ->> (leg.pos::int - 1)
       and h.shopping_item_id is not null and h.run_state = v_run.state
       and h.completed_by is not distinct from v_run.actor_account_id and h.completed_at = v_run.occurred_at
      join public.transactions original
        on original.household_id = h.household_id and original.id = leg.tx
       and original.fridge_item_id = leg.lot and original.actor is not distinct from v_run.actor_account_id
       and original.type = 'in' and original.reason is null and original.operation_id is null
       and original.reversal_of is null and not original.undone
       and original.quantity = h.quantity * 1000 and original.product_id is not distinct from h.product_id
      join public.fridge_items item
        on item.household_id = h.household_id and item.id = leg.lot
       and item.added_by is not distinct from original.actor and item.product_id is not distinct from original.product_id
       and item.location_id is not distinct from original.location_id
       and item.name = h.item_name and item.unit = h.unit and item.expiry_date is not distinct from h.expiry_date
       and item.package_size is not distinct from h.package_size * 1000
       and item.package_size_unit is not distinct from h.package_size_unit
       -- Beide Fremdschlüssel setzen bei Profillöschung denselben Transaktionszeitpunkt.
       and item.opened_at is null and not item.vacuum_sealed and item.updated_at <= v_run.updated_at
      join lateral (
        select t.id, t.type, t.quantity, count(*) over () as leg_count
        from public.transactions t
        where t.household_id = h.household_id and t.fridge_item_id = item.id
        order by t.sync_sequence desc limit 1
      ) latest on latest.leg_count = v_run.source_revision and latest.quantity = original.quantity
      where not exists (
        select 1 from public.transactions split
        where split.household_id = p_household_id and split.origin_item_id = item.id
      ) and (
        (p_action = 'reverse' and latest.type = 'in' and item.deleted_at is null and item.quantity = original.quantity)
        or (p_action = 'restore' and latest.type = 'out' and item.deleted_at is not null and item.quantity = 0)
      )
    loop
      -- Jede Gegenbuchung bezieht sich auf die unmittelbar vorherige Buchung dieses Loses.
      insert into public.transactions (household_id, fridge_item_id, product_id, actor, type, quantity, location_id, reversal_of)
      values (p_household_id, v_leg.id, v_leg.product_id, v_actor_account_id,
              case when p_action = 'reverse' then 'out' else 'in' end,
              v_leg.quantity, v_leg.location_id, v_leg.previous_id);
      update public.fridge_items
         set quantity = case when p_action = 'reverse' then 0 else v_leg.quantity end,
             deleted_at = case when p_action = 'reverse' then now() else null end
       where household_id = p_household_id and id = v_leg.id;
      v_count := v_count + 1;
    end loop;

    if v_count <> v_run.transfer_leg_count then
      raise exception using errcode = '22023', message = 'shopping_run_inventory_conflict';
    end if;

    update public.shopping_runs
       set last_operation_id = p_operation_id,
           state = case when p_action = 'reverse' then 'reversed' else 'active' end,
           source_revision = v_run.source_revision + 1
     where id = p_shopping_run_id
       and household_id = p_household_id;

    update public.shopping_history
       set run_state = case when p_action = 'reverse' then 'reversed' else 'active' end,
           sync_sequence = default
     where shopping_run_id = p_shopping_run_id and household_id = p_household_id;
  end if;

  -- Source Evidence is durable before the generic projection fold. The shared
  -- handler may return projection_pending without losing this Source commit.
  insert into public.gamification_household_evidence (
    id, household_id, actor_account_id, source_type,
    source_definition_version, source_completion_id, operation_id,
    action, occurred_at, domain_day, payload, timezone_revision
  ) values (
    p_operation_id, p_household_id, v_actor_account_id, 'shopping_run_completed',
    1, p_shopping_run_id, p_operation_id, p_action,
    p_occurred_at, p_domain_day, p_payload, p_timezone_revision
  );

  -- Ein Haushalt kann auch ohne Teilnahme einkaufen. Der ursprüngliche
  -- Abschluss bestimmt, ob spätere Gegenaktionen Belohnungen betreffen.
  if (p_action = 'complete' and not exists (
    select 1 from public.gamification_household_intervals i
     where i.household_id = p_household_id and i.owner_account_id = v_actor_account_id
       and i.started_at <= p_occurred_at and (i.ended_at is null or i.ended_at > p_occurred_at)
  )) or (p_action <> 'complete' and not exists (
    select 1 from public.gamification_source_outcomes o
     where o.scope_type = 'household' and o.scope_id = p_household_id
       and o.source_type = 'shopping_run_completed' and o.source_completion_id = v_run.id
  )) then
    update public.gamification_household_evidence
       set projection_state = 'projection_confirmed', source_revision = coalesce(v_run.source_revision,0) + 1
     where household_id = p_household_id and operation_id = p_operation_id;
    v_stored_response := jsonb_build_object('participation', 'inactive');
    insert into public.gamification_command_results (
      actor_account_id, operation_id, command_kind, payload_digest, normalized_command, result_payload, result_code
    ) values (
      v_actor_account_id, p_operation_id, v_normalized_command ->> 'kind', v_payload_digest,
      v_normalized_command, v_stored_response, 'noop'
    );
    return jsonb_build_object('operationId', p_operation_id, 'payloadDigest', v_payload_digest,
      'resultCode', 'noop', 'response', v_stored_response);
  end if;
  v_result := public.apply_gamification_command(p_operation_id, v_command);
  return v_result;
end;
$function$;
