SET local check_function_bodies = off;

CREATE TABLE "public"."gamification_achievement_states" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "definition_id"       text                     NOT NULL,
  "definition_version"  integer                  NOT NULL,
  "state"               text                     NOT NULL,
  "unlocked_at"         timestamp with time zone,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_achievement_states_account_definition_unique" UNIQUE (owner_account_id, definition_id, definition_version),
  CONSTRAINT "gamification_achievement_states_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_achievement_states_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_achievement_states_state_check" CHECK ((state = ANY (ARRAY['locked'::text, 'unlocked'::text]))),
  CONSTRAINT "gamification_achievement_states_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_achievement_states"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_achievement_states" FROM "anon";

CREATE TABLE "public"."gamification_personal_contributions" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "household_id"        uuid                     NOT NULL,
  "outcome_id"          uuid                     NOT NULL,
  "state"               text                     NOT NULL,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_personal_contributions_outcome_unique" UNIQUE (owner_account_id, outcome_id),
  CONSTRAINT "gamification_personal_contributions_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_personal_contributions_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_personal_contributions_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "gamification_personal_contributions_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_personal_contributions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_personal_contributions" FROM "anon";

CREATE TABLE "public"."gamification_xp_grants" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "rule_id"             text                     NOT NULL,
  "rule_version"        integer                  NOT NULL,
  "awarded_xp"          integer                  NOT NULL,
  "source_outcome_id"   uuid,
  "contribution_id"     uuid,
  "state"               text                     NOT NULL,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_xp_grants_awarded_xp_check" CHECK ((awarded_xp >= 0)),
  CONSTRAINT "gamification_xp_grants_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_xp_grants_projection_revision_check" CHECK ((projection_revision >= 0)),
  CONSTRAINT "gamification_xp_grants_rule_version_check" CHECK ((rule_version > 0)),
  CONSTRAINT "gamification_xp_grants_source_reference_check" CHECK (((source_outcome_id IS NOT NULL) <> (contribution_id IS NOT NULL))),
  CONSTRAINT "gamification_xp_grants_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'neutralized'::text]))),
  CONSTRAINT "gamification_xp_grants_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_xp_grants"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_xp_grants" FROM "anon";

CREATE OR REPLACE FUNCTION private.apply_gamification_projection (
  p_scope_type           text,
  p_scope_id             uuid,
  p_source_type          text,
  p_source_completion_id uuid,
  p_evidence_id          uuid,
  p_source_revision      bigint,
  p_result_state         text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_projection_error text;
  v_response jsonb;
begin
  -- This nested block is the projection savepoint. Source state and source
  -- operations are written by the caller before this block is entered.
  begin
    -- Personal projections (Task 13.1): Contributions, XP and Achievements
    -- fold inside the same savepoint; a fold failure only marks the Evidence
    -- projection_pending via the exception path below.
    perform private.fold_gamification_personal_projection(
      p_scope_type,
      p_scope_id,
      p_source_type,
      p_source_completion_id,
      p_evidence_id,
      p_result_state
    );

    if p_scope_type = 'household' then
      update public.gamification_household_evidence as evidence
      set projection_state = 'projection_confirmed',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        household_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'completed', 1, null)
      on conflict (household_evidence_id) do update
        set status = 'completed',
            attempts = greatest(public.gamification_projection_jobs.attempts, 1),
            last_error = null,
            updated_at = now();
    else
      update public.gamification_private_evidence as evidence
      set projection_state = 'projection_confirmed',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        private_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'completed', 1, null)
      on conflict (private_evidence_id) do update
        set status = 'completed',
            attempts = greatest(public.gamification_projection_jobs.attempts, 1),
            last_error = null,
            updated_at = now();
    end if;

    v_response := jsonb_build_object(
      'logicalSourceKey', p_scope_type || ':' || p_scope_id::text || ':'
        || p_source_type || ':' || p_source_completion_id::text,
      'sourceRevision', p_source_revision,
      'state', p_result_state,
      'projectionState', 'projection_confirmed'
    );
    return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
  exception when others then
    v_projection_error := sqlerrm;

    -- The exception block starts a new subtransaction after the projection
    -- savepoint rollback. Only the recoverable marker and retry job remain.
    if p_scope_type = 'household' then
      update public.gamification_household_evidence as evidence
      set projection_state = 'projection_pending',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        household_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'pending', 1, v_projection_error)
      on conflict (household_evidence_id) do update
        set status = 'pending',
            attempts = public.gamification_projection_jobs.attempts + 1,
            last_error = excluded.last_error,
            updated_at = now();
    else
      update public.gamification_private_evidence as evidence
      set projection_state = 'projection_pending',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        private_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'pending', 1, v_projection_error)
      on conflict (private_evidence_id) do update
        set status = 'pending',
            attempts = public.gamification_projection_jobs.attempts + 1,
            last_error = excluded.last_error,
            updated_at = now();
    end if;

    v_response := jsonb_build_object(
      'logicalSourceKey', p_scope_type || ':' || p_scope_id::text || ':'
        || p_source_type || ':' || p_source_completion_id::text,
      'sourceRevision', p_source_revision,
      'state', p_result_state,
      'projectionState', 'projection_pending',
      'reason', v_projection_error
    );
    return jsonb_build_object('resultCode', 'projection_pending', 'response', v_response);
  end;
end;
$function$;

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
end;
$function$;

ALTER TABLE "public"."gamification_achievement_states"
  ADD CONSTRAINT "gamification_achievement_states_definition_fk" FOREIGN KEY (definition_id, definition_version)
    REFERENCES public.gamification_achievement_definitions(definition_id, definition_version);

ALTER TABLE "public"."gamification_achievement_states"
  ADD CONSTRAINT "gamification_achievement_states_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_contributions"
  ADD CONSTRAINT "gamification_personal_contributions_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_contributions"
  ADD CONSTRAINT "gamification_personal_contributions_outcome_id_fkey" FOREIGN KEY (outcome_id) REFERENCES public.gamification_source_outcomes(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_contributions"
  ADD CONSTRAINT "gamification_personal_contributions_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_contribution_id_fkey" FOREIGN KEY (contribution_id) REFERENCES public.gamification_personal_contributions(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_rule_fk" FOREIGN KEY (rule_id, rule_version) REFERENCES public.gamification_xp_rules(rule_id, rule_version);

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_source_outcome_id_fkey" FOREIGN KEY (source_outcome_id) REFERENCES public.gamification_source_outcomes(id) ON DELETE CASCADE;

CREATE INDEX gamification_achievement_states_cursor_idx ON public.gamification_achievement_states USING btree (owner_account_id, projection_revision, id);

CREATE INDEX gamification_personal_contributions_cursor_idx ON public.gamification_personal_contributions USING btree (owner_account_id, projection_revision, id);

CREATE UNIQUE INDEX gamification_xp_grants_contribution_unique ON public.gamification_xp_grants USING btree (owner_account_id, rule_id, rule_version, contribution_id)
  WHERE (contribution_id IS NOT NULL);

CREATE INDEX gamification_xp_grants_cursor_idx ON public.gamification_xp_grants USING btree (owner_account_id, projection_revision, id);

CREATE UNIQUE INDEX gamification_xp_grants_outcome_unique ON public.gamification_xp_grants USING btree (owner_account_id, rule_id, rule_version, source_outcome_id)
  WHERE (source_outcome_id IS NOT NULL);

CREATE POLICY "gamification_achievement_states_own_read" ON "public"."gamification_achievement_states"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_personal_contributions_own_read" ON "public"."gamification_personal_contributions"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_xp_grants_own_read" ON "public"."gamification_xp_grants"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

REVOKE ALL ON FUNCTION "private"."fold_gamification_personal_projection"(text, uuid, text, uuid, uuid, text) FROM PUBLIC;

REVOKE ALL ON TABLE "public"."gamification_achievement_states" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_achievement_states" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_achievement_states" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_personal_contributions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_personal_contributions" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_personal_contributions" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_xp_grants" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_xp_grants" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_xp_grants" TO "service_role";
