-- Task 13.1 owns the personal projection tables and the server fold for
-- Personal Contributions, XP Grants and Achievement States (Design 9).
-- Derived rows are written only by the server fold inside the command
-- boundary; clients receive read-only access scoped to their own account.

-- Personal Contributions: the private account row of an own Household Outcome.
create table if not exists public.gamification_personal_contributions (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  household_id uuid not null,
  outcome_id uuid not null,
  state text not null,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_personal_contributions_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_personal_contributions_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_personal_contributions_outcome_id_fkey
    foreign key (outcome_id) references public.gamification_source_outcomes(id) on delete cascade,
  constraint gamification_personal_contributions_outcome_unique
    unique (owner_account_id, outcome_id),
  constraint gamification_personal_contributions_state_check
    check (state in ('active', 'reversed')),
  constraint gamification_personal_contributions_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_personal_contributions_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_personal_contributions enable row level security;
revoke all on table public.gamification_personal_contributions
  from public, anon, authenticated, service_role;
create policy gamification_personal_contributions_own_read
  on public.gamification_personal_contributions
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_personal_contributions to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_personal_contributions to service_role;

create index if not exists gamification_personal_contributions_cursor_idx
  on public.gamification_personal_contributions (owner_account_id, projection_revision, id);

-- XP Grants: versioned awards for exactly one private source or contribution.
create table if not exists public.gamification_xp_grants (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  rule_id text not null,
  rule_version integer,
  awarded_xp integer not null,
  source_outcome_id uuid,
  contribution_id uuid,
  household_challenge_instance_id uuid,
  state text not null,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_xp_grants_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_xp_grants_rule_fk
    foreign key (rule_id, rule_version)
    references public.gamification_xp_rules(rule_id, rule_version),
  constraint gamification_xp_grants_source_outcome_id_fkey
    foreign key (source_outcome_id) references public.gamification_source_outcomes(id)
    on delete cascade,
  constraint gamification_xp_grants_contribution_id_fkey
    foreign key (contribution_id) references public.gamification_personal_contributions(id)
    on delete cascade,
  constraint gamification_xp_grants_rule_version_check
    check (rule_version > 0),
  constraint gamification_xp_grants_awarded_xp_check
    check (awarded_xp >= 0),
  constraint gamification_xp_grants_state_check
    check (state in ('active', 'neutralized')),
  constraint gamification_xp_grants_source_reference_check
    check (num_nonnulls(source_outcome_id, contribution_id, household_challenge_instance_id) = 1),
  constraint gamification_xp_grants_rule_reference_check
    check ((rule_id is null) = (rule_version is null)),
  constraint gamification_xp_grants_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_xp_grants_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_xp_grants enable row level security;
revoke all on table public.gamification_xp_grants
  from public, anon, authenticated, service_role;
create policy gamification_xp_grants_own_read
  on public.gamification_xp_grants
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_xp_grants to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_xp_grants to service_role;

create unique index if not exists gamification_xp_grants_outcome_unique
  on public.gamification_xp_grants (owner_account_id, rule_id, rule_version, source_outcome_id)
  where source_outcome_id is not null;
create unique index if not exists gamification_xp_grants_contribution_unique
  on public.gamification_xp_grants (owner_account_id, rule_id, rule_version, contribution_id)
  where contribution_id is not null;
create unique index if not exists gamification_xp_grants_household_challenge_unique
  on public.gamification_xp_grants (owner_account_id, household_challenge_instance_id)
  where household_challenge_instance_id is not null;
create index if not exists gamification_xp_grants_cursor_idx
  on public.gamification_xp_grants (owner_account_id, projection_revision, id);

-- Achievement States: locked/unlocked per definition version, account-owned.
create table if not exists public.gamification_achievement_states (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  definition_id text not null,
  definition_version integer not null,
  state text not null,
  unlocked_at timestamptz,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_achievement_states_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_achievement_states_definition_fk
    foreign key (definition_id, definition_version)
    references public.gamification_achievement_definitions(definition_id, definition_version),
  constraint gamification_achievement_states_state_check
    check (state in ('locked', 'unlocked')),
  constraint gamification_achievement_states_account_definition_unique
    unique (owner_account_id, definition_id, definition_version),
  constraint gamification_achievement_states_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_achievement_states_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_achievement_states enable row level security;
revoke all on table public.gamification_achievement_states
  from public, anon, authenticated, service_role;
create policy gamification_achievement_states_own_read
  on public.gamification_achievement_states
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_achievement_states to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_achievement_states to service_role;

create index if not exists gamification_achievement_states_cursor_idx
  on public.gamification_achievement_states (owner_account_id, projection_revision, id);

-- The personal projection fold (Design 9.1-9.4). It runs inside the command
-- boundary's projection savepoint: a fold failure marks the Evidence
-- projection_pending and never rolls back the confirmed Source state.
-- Idempotent: a second fold with the same inputs changes no row and bumps
-- no revision (Requirement 20.16).
create or replace function private.fold_gamification_personal_projection(
  p_scope_type text,
  p_scope_id uuid,
  p_source_type text,
  p_source_completion_id uuid,
  p_evidence_id uuid,
  p_result_state text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function private.fold_gamification_personal_projection(text, uuid, text, uuid, uuid, text)
  from public, anon, authenticated, service_role;
