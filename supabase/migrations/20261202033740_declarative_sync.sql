SET local check_function_bodies = off;

ALTER TABLE "public"."gamification_xp_grants"
  DROP CONSTRAINT "gamification_xp_grants_source_reference_check";

ALTER TABLE "public"."gamification_xp_grants"
  ADD COLUMN "household_challenge_instance_id" uuid;

ALTER TABLE "public"."gamification_xp_grants"
  ALTER COLUMN "rule_id" DROP NOT NULL;

ALTER TABLE "public"."gamification_xp_grants"
  ALTER COLUMN "rule_version" DROP NOT NULL;

CREATE OR REPLACE FUNCTION private.fold_gamification_household_challenges (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_instance record;
  v_progress integer;
  v_new_state text;
begin
  perform private.finalize_due_gamification_challenges(now());

  for v_instance in
    select instance.id, instance.household_id, instance.definition_id,
           instance.definition_version, instance.allowed_source_types,
           instance.target, instance.unit, instance.start_at, instance.end_at,
           instance.state, instance.progress
    from public.gamification_household_challenge_instances as instance
    where instance.household_id = p_household_id
      and instance.state in ('active', 'completed')
      and instance.end_at > now()
    order by instance.created_at, instance.id
  loop
    insert into public.gamification_household_challenge_inputs (
      instance_id, household_id, event_id, state
    )
    select v_instance.id, p_household_id, event.event_id, 'active'
    from public.gamification_household_outcome_events as event
    where event.household_id = p_household_id
      and event.state = 'active'
      and event.source_type = any(v_instance.allowed_source_types)
      and event.occurred_at >= v_instance.start_at
      and event.occurred_at < v_instance.end_at
      and (
        v_instance.definition_id not in ('household-week-rescue', 'household-week-zero-waste')
        or event.source_type <> 'inventory_consumed'
        or exists (
          select 1
          from public.gamification_source_outcomes as outcome
          join private.inventory_consumed_outcome_payloads as payload
            on payload.household_id = p_household_id
            and payload.source_completion_id = outcome.source_completion_id
            and payload.state = 'active'
          where outcome.id = event.event_id
            and outcome.source_type = 'inventory_consumed'
            and private.inventory_consumed_is_rescued(outcome.occurred_at, payload.payload)
        )
      )
    on conflict (instance_id, event_id) do nothing;

    update public.gamification_household_challenge_inputs as input
    set state = 'excluded',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_household_outcome_events as event
    where input.instance_id = v_instance.id
      and input.event_id = event.event_id
      and input.state = 'active'
      and (event.state <> 'active' or event.occurred_at >= v_instance.end_at);

    update public.gamification_household_challenge_inputs as input
    set state = 'active',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_household_outcome_events as event
    where input.instance_id = v_instance.id
      and input.event_id = event.event_id
      and input.state = 'excluded'
      and event.state = 'active'
      and event.occurred_at >= v_instance.start_at
      and event.occurred_at < v_instance.end_at;

    if v_instance.definition_id = 'household-week-zero-waste' then
      select greatest(
        count(*) filter (where event.source_type = 'inventory_consumed')
        - count(*) filter (where event.source_type = 'inventory_wasted'),
        0
      )::integer
        into v_progress
      from public.gamification_household_challenge_inputs as input
      join public.gamification_household_outcome_events as event
        on event.household_id = input.household_id
        and event.event_id = input.event_id
      where input.instance_id = v_instance.id
        and input.state = 'active';
    else
      select count(*) into v_progress
      from public.gamification_household_challenge_inputs as input
      where input.instance_id = v_instance.id
        and input.state = 'active';
    end if;

    v_new_state := case
      when v_progress >= v_instance.target then 'completed'
      else 'active'
    end;

    update public.gamification_household_challenge_instances as instance
    set progress = v_progress,
        state = v_new_state,
        projection_revision = case
          when (instance.progress, instance.state) is distinct from (v_progress, v_new_state)
            then instance.projection_revision + 1
          else instance.projection_revision
        end,
        updated_at = now()
    where instance.id = v_instance.id;

    if v_new_state = 'completed' then
      insert into public.gamification_xp_grants (
        owner_account_id, rule_id, rule_version, awarded_xp,
        household_challenge_instance_id, state, projection_revision
      )
      select participation.owner_account_id, null, null, 50,
             v_instance.id, 'active', 1
      from public.gamification_household_participation as participation
      where participation.household_id = p_household_id
        and participation.state = 'enabled'
      on conflict (owner_account_id, household_challenge_instance_id)
        where household_challenge_instance_id is not null
      do update
        set state = 'active',
            projection_revision = case
              when public.gamification_xp_grants.state is distinct from 'active'
                then public.gamification_xp_grants.projection_revision + 1
              else public.gamification_xp_grants.projection_revision
            end,
            updated_at = now();
    else
      update public.gamification_xp_grants as grant_row
      set state = 'neutralized',
          projection_revision = grant_row.projection_revision + 1,
          updated_at = now()
      where grant_row.household_challenge_instance_id = v_instance.id
        and grant_row.state = 'active';
    end if;
  end loop;
end;
$function$;

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_household_challenge_instance_fkey" FOREIGN KEY (household_challenge_instance_id)
    REFERENCES public.gamification_household_challenge_instances(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_rule_reference_check" CHECK (((rule_id IS NULL) = (rule_version IS NULL)));

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_source_reference_check" CHECK ((num_nonnulls(source_outcome_id, contribution_id, household_challenge_instance_id) = 1));

CREATE UNIQUE INDEX gamification_xp_grants_household_challenge_unique ON public.gamification_xp_grants USING btree (owner_account_id, household_challenge_instance_id)
  WHERE (household_challenge_instance_id IS NOT NULL);
