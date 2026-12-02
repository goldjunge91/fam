-- Task 15.1 owns both Challenge engines: immutable definition snapshots in
-- every Instance, the Private and Household state machines, the minimized
-- Household challenge inputs and the Freeze owner (Design 9.5-9.7,
-- Requirements 11 und 12). Challenge progress never awards XP and clients
-- never write progress counters directly.

-- Private Challenge Instances: Account-owned, immutable rule copy.
create table if not exists public.gamification_private_challenge_instances (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  definition_id text not null,
  definition_version integer not null,
  allowed_source_types text[] not null default '{}',
  target integer not null,
  unit text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  timezone_basis text not null default 'account',
  timezone_name text not null,
  rule_payload jsonb not null default '{}'::jsonb,
  state text not null,
  progress integer not null default 0,
  frozen_at timestamptz,
  last_operation_id uuid,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_private_challenge_instances_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_private_challenge_instances_definition_fk
    foreign key (definition_id, definition_version)
    references public.gamification_private_challenge_definitions(definition_id, definition_version),
  constraint gamification_private_challenge_instances_state_check
    check (state in ('available', 'active', 'completed', 'left', 'expired')),
  constraint gamification_private_challenge_instances_target_check
    check (target > 0),
  constraint gamification_private_challenge_instances_progress_check
    check (progress >= 0),
  constraint gamification_private_challenge_instances_window_check
    check (end_at > start_at),
  constraint gamification_private_challenge_instances_timezone_basis_check
    check (timezone_basis = 'account'),
  constraint gamification_private_challenge_instances_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_private_challenge_instances_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_private_challenge_instances enable row level security;
revoke all on table public.gamification_private_challenge_instances
  from public, anon, authenticated, service_role;
create policy gamification_private_challenge_instances_own_read
  on public.gamification_private_challenge_instances
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_private_challenge_instances to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_private_challenge_instances to service_role;

-- Genau eine available Instance je Definition und Account (Reset erzeugt sie
-- neu; die alte bleibt als Frozen Snapshot erhalten).
create unique index if not exists gamification_private_challenge_available_unique
  on public.gamification_private_challenge_instances (owner_account_id, definition_id, definition_version)
  where state = 'available';
create index if not exists gamification_private_challenge_instances_cursor_idx
  on public.gamification_private_challenge_instances (owner_account_id, projection_revision, id);

-- Private Challenge Inputs: Instance plus private Source, state statt Tombstone.
create table if not exists public.gamification_private_challenge_inputs (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null,
  owner_account_id uuid not null,
  source_outcome_id uuid not null,
  state text not null,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_private_challenge_inputs_instance_id_fkey
    foreign key (instance_id) references public.gamification_private_challenge_instances(id)
    on delete cascade,
  constraint gamification_private_challenge_inputs_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_private_challenge_inputs_source_outcome_id_fkey
    foreign key (source_outcome_id) references public.gamification_source_outcomes(id)
    on delete cascade,
  constraint gamification_private_challenge_inputs_source_unique
    unique (instance_id, source_outcome_id),
  constraint gamification_private_challenge_inputs_state_check
    check (state in ('active', 'excluded')),
  constraint gamification_private_challenge_inputs_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_private_challenge_inputs_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_private_challenge_inputs enable row level security;
revoke all on table public.gamification_private_challenge_inputs
  from public, anon, authenticated, service_role;
create policy gamification_private_challenge_inputs_own_read
  on public.gamification_private_challenge_inputs
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_private_challenge_inputs to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_private_challenge_inputs to service_role;

create index if not exists gamification_private_challenge_inputs_cursor_idx
  on public.gamification_private_challenge_inputs (owner_account_id, projection_revision, id);

-- Household Challenge Instances: Household-owned, immutable rule copy.
create table if not exists public.gamification_household_challenge_instances (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  definition_id text not null,
  definition_version integer not null,
  allowed_source_types text[] not null default '{}',
  target integer not null,
  unit text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  timezone_basis text not null default 'household',
  timezone_name text not null,
  rule_payload jsonb not null default '{}'::jsonb,
  state text not null,
  progress integer not null default 0,
  frozen_at timestamptz,
  last_operation_id uuid,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_household_challenge_instances_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_household_challenge_instances_definition_fk
    foreign key (definition_id, definition_version)
    references public.gamification_household_challenge_definitions(definition_id, definition_version),
  constraint gamification_household_challenge_instances_state_check
    check (state in ('available', 'active', 'completed', 'cancelled', 'expired')),
  constraint gamification_household_challenge_instances_target_check
    check (target > 0),
  constraint gamification_household_challenge_instances_progress_check
    check (progress >= 0),
  constraint gamification_household_challenge_instances_window_check
    check (end_at > start_at),
  constraint gamification_household_challenge_instances_timezone_basis_check
    check (timezone_basis = 'household'),
  constraint gamification_household_challenge_instances_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_household_challenge_instances_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_xp_grants
  drop constraint if exists gamification_xp_grants_rule_fk;
alter table public.gamification_xp_grants
  alter column rule_id drop not null;
alter table public.gamification_xp_grants
  add constraint gamification_xp_grants_rule_fk
    foreign key (rule_id, rule_version)
    references public.gamification_xp_rules(rule_id, rule_version);
alter table public.gamification_xp_grants
  add constraint gamification_xp_grants_household_challenge_instance_fkey
    foreign key (household_challenge_instance_id)
    references public.gamification_household_challenge_instances(id) on delete cascade;

alter table public.gamification_household_challenge_instances enable row level security;
revoke all on table public.gamification_household_challenge_instances
  from public, anon, authenticated, service_role;
create policy gamification_household_challenge_instances_participant_read
  on public.gamification_household_challenge_instances
  for select to authenticated
  using (
    (select private.is_household_member(gamification_household_challenge_instances.household_id))
    and exists (
      select 1
      from public.gamification_household_participation as participation
      where participation.owner_account_id = (select auth.uid())
        and participation.household_id = gamification_household_challenge_instances.household_id
        and participation.state = 'enabled'
    )
  );
grant select on table public.gamification_household_challenge_instances to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_household_challenge_instances to service_role;

create unique index if not exists gamification_household_challenge_available_unique
  on public.gamification_household_challenge_instances (household_id, definition_id, definition_version)
  where state in ('available', 'active');
create index if not exists gamification_household_challenge_instances_cursor_idx
  on public.gamification_household_challenge_instances (household_id, projection_revision, id);

-- Household Challenge Inputs: Instance plus opake Event-ID — kein Akteur,
-- keine Raw Completion ID. Clients lesen ausschliesslich die Safe-View.
create table if not exists public.gamification_household_challenge_inputs (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null,
  household_id uuid not null,
  event_id uuid not null,
  state text not null,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_household_challenge_inputs_instance_id_fkey
    foreign key (instance_id) references public.gamification_household_challenge_instances(id)
    on delete cascade,
  constraint gamification_household_challenge_inputs_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_household_challenge_inputs_event_unique
    unique (instance_id, event_id),
  constraint gamification_household_challenge_inputs_state_check
    check (state in ('active', 'excluded')),
  constraint gamification_household_challenge_inputs_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_household_challenge_inputs_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_household_challenge_inputs enable row level security;
revoke all on table public.gamification_household_challenge_inputs
  from public, anon, authenticated, service_role;
create policy gamification_household_challenge_inputs_participant_read
  on public.gamification_household_challenge_inputs
  for select to authenticated
  using (
    (select private.is_household_member(gamification_household_challenge_inputs.household_id))
    and exists (
      select 1
      from public.gamification_household_participation as participation
      where participation.owner_account_id = (select auth.uid())
        and participation.household_id = gamification_household_challenge_inputs.household_id
        and participation.state = 'enabled'
    )
  );
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_household_challenge_inputs to service_role;

create index if not exists gamification_household_challenge_inputs_cursor_idx
  on public.gamification_household_challenge_inputs (household_id, projection_revision, id);

create or replace view public.gamification_household_challenge_inputs_v
with (security_invoker = true)
as
  select
    id,
    instance_id,
    household_id,
    event_id,
    state,
    projection_revision,
    sync_revision,
    created_at,
    updated_at
  from public.gamification_household_challenge_inputs;

-- Die security-invoker View liest die Basistabelle mit den Rechten des
-- Aufrufers: genau die Spalten der opaken Inputs-Flaeche.
grant select (
  id, instance_id, household_id, event_id, state, projection_revision,
  sync_revision, created_at, updated_at
) on public.gamification_household_challenge_inputs to authenticated;

revoke all on public.gamification_household_challenge_inputs_v
  from public, anon, authenticated, service_role;
grant select on public.gamification_household_challenge_inputs_v
  to authenticated, service_role;

-- Freeze-Owner (Design 9.7): faellige Instances werden genau einmal
-- eingefroren. Unvollstaendige aktive werden expired, abgeschlossene bleiben
-- completed; beide speichern frozen_at, Endzustand und Endprogress.
create or replace function private.finalize_due_gamification_challenges(
  p_now timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.gamification_private_challenge_instances as instance
  set state = case when instance.state = 'completed' then 'completed' else 'expired' end,
      frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      updated_at = p_now
  where instance.state in ('active', 'completed')
    and instance.end_at <= p_now
    and instance.frozen_at is null
    and (instance.state <> 'completed' or instance.progress < instance.target);

  update public.gamification_private_challenge_instances as instance
  set frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      updated_at = p_now
  where instance.state = 'completed'
    and instance.progress >= instance.target
    and instance.end_at <= p_now
    and instance.frozen_at is null;

  update public.gamification_household_challenge_instances as instance
  set state = case when instance.state = 'completed' then 'completed' else 'expired' end,
      frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      updated_at = p_now
  where instance.state in ('active', 'completed')
    and instance.end_at <= p_now
    and instance.frozen_at is null
    and (instance.state <> 'completed' or instance.progress < instance.target);

  update public.gamification_household_challenge_instances as instance
  set frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      updated_at = p_now
  where instance.state = 'completed'
    and instance.progress >= instance.target
    and instance.end_at <= p_now
    and instance.frozen_at is null;
end;
$$;

revoke all on function private.finalize_due_gamification_challenges(timestamptz)
  from public, anon, authenticated, service_role;

-- Private-Challenge-Fold: Progress zaehlt eigene erlaubte aktive Quellen im
-- halb-offenen Fenster [start, end). Opt-in importiert keine frueheren
-- Outcomes; Reversal und Restoration wirken nur vor dem Ende.
create or replace function private.fold_gamification_private_challenges(
  p_actor uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_instance record;
  v_progress integer;
  v_new_state text;
begin
  perform private.finalize_due_gamification_challenges(now());

  for v_instance in
    select instance.id, instance.owner_account_id, instance.definition_id,
           instance.definition_version, instance.allowed_source_types,
           instance.target, instance.unit, instance.start_at, instance.end_at,
           instance.state, instance.progress, instance.rule_payload
    from public.gamification_private_challenge_instances as instance
    where instance.owner_account_id = p_actor
      and instance.state in ('active', 'completed')
      and instance.end_at > now()
    order by instance.created_at, instance.id
  loop
    -- Fehlende erlaubte Quellen im Fenster aufnehmen (keine vor dem Start).
    insert into public.gamification_private_challenge_inputs (
      instance_id, owner_account_id, source_outcome_id, state
    )
    select v_instance.id, p_actor, source.id, 'active'
    from (
      select outcome.id, outcome.source_type, outcome.occurred_at
      from public.gamification_source_outcomes as outcome
      where outcome.scope_type = 'account'
        and outcome.scope_id = p_actor
        and outcome.state = 'active'
      union
      select outcome.id, outcome.source_type, outcome.occurred_at
      from public.gamification_personal_contributions as contribution
      join public.gamification_source_outcomes as outcome
        on outcome.id = contribution.outcome_id
      where contribution.owner_account_id = p_actor
        and contribution.state = 'active'
        and outcome.state = 'active'
    ) as source
    where source.source_type = any(v_instance.allowed_source_types)
      and source.occurred_at >= v_instance.start_at
      and source.occurred_at < v_instance.end_at
    on conflict (instance_id, source_outcome_id) do nothing;

    -- Reversed oder aus dem Fenster verschobene Quellen ausschliessen,
    -- restaurierte wieder aufnehmen.
    update public.gamification_private_challenge_inputs as input
    set state = 'excluded',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_source_outcomes as outcome
    where input.instance_id = v_instance.id
      and input.source_outcome_id = outcome.id
      and input.state = 'active'
      and (outcome.state <> 'active' or outcome.occurred_at >= v_instance.end_at);

    update public.gamification_private_challenge_inputs as input
    set state = 'active',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_source_outcomes as outcome
    where input.instance_id = v_instance.id
      and input.source_outcome_id = outcome.id
      and input.state = 'excluded'
      and outcome.state = 'active'
      and outcome.occurred_at >= v_instance.start_at
      and outcome.occurred_at < v_instance.end_at;

    select count(*) into v_progress
    from public.gamification_private_challenge_inputs as input
    where input.instance_id = v_instance.id
      and input.state = 'active';

    v_new_state := case
      when v_progress >= v_instance.target then 'completed'
      else 'active'
    end;

    update public.gamification_private_challenge_instances as instance
    set progress = v_progress,
        state = v_new_state,
        projection_revision = case
          when (instance.progress, instance.state) is distinct from (v_progress, v_new_state)
            then instance.projection_revision + 1
          else instance.projection_revision
        end,
        updated_at = now()
    where instance.id = v_instance.id;
  end loop;
end;
$$;

revoke all on function private.fold_gamification_private_challenges(uuid)
  from public, anon, authenticated, service_role;

-- Household-Challenge-Fold: nur fuenf Household Source Types aus dem opaken
-- Event-Spiegel; private Meal Logs bleiben ausgeschlossen.
create or replace function private.grant_gamification_protection_for_perfect_weeks(
  p_household_id uuid,
  p_week_start date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfect_weeks boolean;
begin
  select coalesce(bool_and(week_is_perfect), false)
    into v_perfect_weeks
  from (
    select (
      select count(*) = 3
        and count(distinct instance.definition_id) = 3
        and coalesce(bool_and(instance.state = 'completed'), false)
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_household_id
        and nullif(instance.rule_payload ->> 'weeklyWeekStart', '')::date
          = p_week_start - (week_offset.offset_count * 7)
        and instance.definition_id in (
          'household-week-rescue',
          'household-week-cooking',
          'household-week-consumption',
          'household-week-plan',
          'household-week-shopping',
          'household-week-zero-waste'
        )
    ) as week_is_perfect
    from generate_series(0, 3) as week_offset(offset_count)
  ) as recent_weeks;

  if v_perfect_weeks then
    perform private.grant_gamification_protection_day(
      participation.owner_account_id,
      'perfect_household_weeks',
      p_household_id::text || ':' || p_week_start::text,
      p_household_id,
      p_week_start
    )
    from public.gamification_household_participation as participation
    where participation.household_id = p_household_id
      and participation.state = 'enabled';
  end if;
end;
$$;

revoke all on function private.grant_gamification_protection_for_perfect_weeks(uuid, date)
  from public, anon, authenticated, service_role;

create or replace function private.fold_gamification_household_challenges(
  p_household_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_instance record;
  v_progress integer;
  v_new_state text;
  v_week_start date;
begin
  perform private.finalize_due_gamification_challenges(now());

  for v_instance in
    select instance.id, instance.household_id, instance.definition_id,
           instance.definition_version, instance.allowed_source_types,
           instance.target, instance.unit, instance.start_at, instance.end_at,
           instance.state, instance.progress, instance.rule_payload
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

    v_week_start := nullif(v_instance.rule_payload ->> 'weeklyWeekStart', '')::date;
    if v_week_start is not null then
      perform private.grant_gamification_protection_for_perfect_weeks(
        p_household_id,
        v_week_start
      );
    end if;
  end loop;
end;
$$;

revoke all on function private.fold_gamification_household_challenges(uuid)
  from public, anon, authenticated, service_role;

-- Available Instances je Account aus den publizierten Definitionen
-- (Participation-Enable legt sie an; jede kopiert ihre Regel unveraenderlich).
create or replace function private.ensure_gamification_private_challenge_instances(
  p_actor uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.gamification_private_challenge_instances (
    owner_account_id, definition_id, definition_version, allowed_source_types,
    target, unit, start_at, end_at, timezone_basis, timezone_name,
    rule_payload, state, progress
  )
  select
    p_actor,
    definition.definition_id,
    definition.definition_version,
    definition.allowed_source_types,
    definition.target,
    definition.unit,
    definition.start_at,
    definition.end_at,
    definition.timezone_basis,
    coalesce((
      select timezone_version.timezone_name
      from public.gamification_account_timezone_versions as timezone_version
      where timezone_version.owner_account_id = p_actor
      order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
      limit 1
    ), 'UTC'),
    definition.rule_payload,
    'available',
    0
  from public.gamification_private_challenge_definitions as definition
  where definition.effective_at <= now()
  on conflict (owner_account_id, definition_id, definition_version)
    where state = 'available'
  do nothing;
end;
$$;

revoke all on function private.ensure_gamification_private_challenge_instances(uuid)
  from public, anon, authenticated, service_role;

-- Stable IDs shared with the challenge catalog seed.
create unique index if not exists gamification_household_challenge_week_start_unique
  on public.gamification_household_challenge_instances (
    household_id, definition_id, definition_version, start_at
  );

create or replace function private.generate_gamification_household_weekly_set(
  p_household_id uuid,
  p_as_of timestamptz
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_timezone text;
  v_local_date date;
  v_week_start date;
  v_week_start_at timestamptz;
  v_week_end_at timestamptz;
  v_previous_week_start date;
  v_previous_topics text[] := '{}';
  v_selected_ids text[] := '{}';
  v_candidate_ids text[] := '{}';
  v_weekly_ids text[] := array[
    'household-week-rescue',
    'household-week-cooking',
    'household-week-consumption',
    'household-week-plan',
    'household-week-shopping',
    'household-week-zero-waste'
  ];
  v_pool_ids text[] := array[
    'household-week-cooking',
    'household-week-consumption',
    'household-week-plan',
    'household-week-shopping',
    'household-week-zero-waste'
  ];
  v_at_risk_count integer;
  v_inserted integer := 0;
  v_target integer;
  v_definition record;
begin
  if p_household_id is null or p_as_of is null then
    raise exception using
      errcode = '22023',
      message = 'gamification_weekly_set_input_required';
  end if;

  if not exists (
    select 1
    from public.gamification_household_participation as participation
    where participation.household_id = p_household_id
      and participation.state = 'enabled'
  ) then
    return 0;
  end if;

  select timezone_version.timezone_name
    into v_timezone
  from public.gamification_household_timezone_versions as timezone_version
  where timezone_version.household_id = p_household_id
    and timezone_version.effective_at <= p_as_of
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  if v_timezone is null then
    return 0;
  end if;

  v_local_date := (p_as_of at time zone v_timezone)::date;
  v_week_start := (v_local_date - (extract(isodow from v_local_date)::integer - 1))::date;
  v_week_start_at := v_week_start::timestamp at time zone v_timezone;
  v_week_end_at := (v_week_start + 7)::timestamp at time zone v_timezone;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'gamification:weekly-set:' || p_household_id::text || ':' || v_week_start::text,
      701
    )
  );

  if exists (
    select 1
    from public.gamification_household_challenge_instances as instance
    where instance.household_id = p_household_id
      and instance.definition_id = any(v_weekly_ids)
      and (
        instance.rule_payload ->> 'weeklyWeekStart' = v_week_start::text
        or instance.start_at = v_week_start_at
      )
  ) then
    return (
      select count(*)::integer
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_household_id
        and instance.definition_id = any(v_weekly_ids)
        and (
          instance.rule_payload ->> 'weeklyWeekStart' = v_week_start::text
          or instance.start_at = v_week_start_at
        )
    );
  end if;

  if (
    select count(distinct definition.definition_id)
    from public.gamification_household_challenge_definitions as definition
    where definition.definition_id = any(v_weekly_ids)
      and definition.definition_version = 1
      and definition.effective_at <= p_as_of
  ) <> cardinality(v_weekly_ids) then
    return 0;
  end if;

  select least(count(*)::integer, 5)
    into v_at_risk_count
  from public.fridge_items as item
  where item.household_id = p_household_id
    and item.deleted_at is null
    and item.quantity > 0
    and item.expiry_date >= v_local_date
    and item.expiry_date < v_week_start + 7;

  if v_at_risk_count > 0 then
    v_selected_ids := array['household-week-rescue'];
  else
    v_selected_ids := array['household-week-consumption'];
  end if;

  select max(coalesce(
    nullif(instance.rule_payload ->> 'weeklyWeekStart', '')::date,
    pg_catalog.date_trunc(
      'week', (instance.start_at at time zone instance.timezone_name)::date
    )::date
  ))
    into v_previous_week_start
  from public.gamification_household_challenge_instances as instance
  where instance.household_id = p_household_id
    and instance.definition_id = any(v_pool_ids)
    and coalesce(
      nullif(instance.rule_payload ->> 'weeklyWeekStart', '')::date,
      pg_catalog.date_trunc(
        'week', (instance.start_at at time zone instance.timezone_name)::date
      )::date
    ) < v_week_start
    and instance.end_at <= p_as_of;

  if v_previous_week_start is not null then
    select coalesce(array_agg(distinct instance.definition_id), '{}')
      into v_previous_topics
    from public.gamification_household_challenge_instances as instance
    where instance.household_id = p_household_id
      and coalesce(
        nullif(instance.rule_payload ->> 'weeklyWeekStart', '')::date,
        pg_catalog.date_trunc(
          'week', (instance.start_at at time zone instance.timezone_name)::date
        )::date
      ) = v_previous_week_start
      and instance.definition_id = any(v_pool_ids);
  end if;

  select coalesce(array_agg(candidate.definition_id order by pg_catalog.random()), '{}')
    into v_candidate_ids
  from public.gamification_household_challenge_definitions as candidate
  where candidate.definition_id = any(v_pool_ids)
    and candidate.definition_version = 1
    and candidate.effective_at <= p_as_of
    and not (candidate.definition_id = any(v_previous_topics))
    and not (candidate.definition_id = any(v_selected_ids));

  if cardinality(v_candidate_ids) < 2 then
    return 0;
  end if;

  v_selected_ids := v_selected_ids || v_candidate_ids[1:2];

  perform private.finalize_due_gamification_challenges(p_as_of);

  -- Expire unstarted weekly instances before adding the next week's copies.
  update public.gamification_household_challenge_instances as instance
  set state = 'expired',
      frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      sync_revision = instance.sync_revision + 1,
      updated_at = p_as_of
  where instance.household_id = p_household_id
    and instance.definition_id = any(v_weekly_ids)
    and instance.state = 'available'
    and instance.end_at <= v_week_start_at;

  for v_definition in
    select
      definition.definition_id,
      definition.definition_version,
      definition.allowed_source_types,
      definition.rule_payload,
      case definition.definition_id
        when 'household-week-cooking' then 'cooking_session_completed'
        when 'household-week-consumption' then 'inventory_consumed'
        when 'household-week-plan' then 'meal_plan_completed'
        when 'household-week-shopping' then 'shopping_run_completed'
        when 'household-week-zero-waste' then 'inventory_consumed'
        else null
      end as tier_source_type
    from public.gamification_household_challenge_definitions as definition
    where definition.definition_id = any(v_selected_ids)
      and definition.definition_version = 1
      and definition.effective_at <= p_as_of
  loop
    if v_definition.definition_id = 'household-week-rescue' then
      v_target := v_at_risk_count;
    elsif v_definition.definition_id = 'household-week-zero-waste' then
      v_target := 1;
    else
      select tier.target
        into v_target
      from private.read_gamification_household_activity_tiers(p_household_id, p_as_of) as tier
      where tier.source_type = v_definition.tier_source_type;
    end if;

    if v_target is null or v_target < 1 then
      return 0;
    end if;

    insert into public.gamification_household_challenge_instances (
      household_id,
      definition_id,
      definition_version,
      allowed_source_types,
      target,
      unit,
      start_at,
      end_at,
      timezone_name,
      rule_payload,
      state,
      progress
    ) values (
      p_household_id,
      v_definition.definition_id,
      v_definition.definition_version,
      v_definition.allowed_source_types,
      v_target,
      'active_outcomes',
      v_week_start_at,
      v_week_end_at,
      v_timezone,
      v_definition.rule_payload || jsonb_build_object(
        'weeklyWeekStart', v_week_start::text,
        'weeklySlot', case
          when v_definition.definition_id = 'household-week-rescue' then 'rescue'
          when v_definition.definition_id = 'household-week-consumption'
            and v_at_risk_count = 0 then 'fallback'
          when v_definition.definition_id = 'household-week-zero-waste' then 'zero_waste'
          else 'pool'
        end
      ),
      'active',
      0
    );
    v_inserted := v_inserted + 1;
  end loop;

  return v_inserted;
end;
$$;

revoke all on function private.generate_gamification_household_weekly_set(uuid, timestamptz)
  from public, anon, authenticated, service_role;

create or replace function private.generate_gamification_household_weekly_sets(
  p_as_of timestamptz
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_household_id uuid;
  v_total integer := 0;
begin
  if p_as_of is null then
    raise exception using
      errcode = '22023',
      message = 'gamification_weekly_sets_as_of_required';
  end if;

  for v_household_id in
    select distinct participation.household_id
    from public.gamification_household_participation as participation
    where participation.state = 'enabled'
    order by participation.household_id
  loop
    v_total := v_total + private.generate_gamification_household_weekly_set(
      v_household_id,
      p_as_of
    );
  end loop;

  return v_total;
end;
$$;

revoke all on function private.generate_gamification_household_weekly_sets(timestamptz)
  from public, anon, authenticated, service_role;

-- Hourly runs cross local Monday boundaries for every household timezone.
-- The generator is idempotent and fills the current week after missed runs.
select cron.schedule(
  'gamification-household-weekly-set',
  '0 * * * *',
  $$ select private.generate_gamification_household_weekly_sets(now()); $$
);

create or replace function private.ensure_gamification_household_challenge_instances(
  p_household_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.generate_gamification_household_weekly_set(p_household_id, now());

  update public.gamification_household_challenge_instances as instance
  set state = case when instance.end_at > now() then 'active' else 'expired' end,
      frozen_at = case when instance.end_at > now() then null else instance.end_at end,
      projection_revision = instance.projection_revision + 1,
      sync_revision = instance.sync_revision + 1,
      updated_at = now()
  where instance.household_id = p_household_id
    and instance.state = 'available';

  insert into public.gamification_household_challenge_instances (
    household_id, definition_id, definition_version, allowed_source_types,
    target, unit, start_at, end_at, timezone_basis, timezone_name,
    rule_payload, state, progress
  )
  select
    p_household_id,
    definition.definition_id,
    definition.definition_version,
    definition.allowed_source_types,
    definition.target,
    definition.unit,
    definition.start_at,
    definition.end_at,
    definition.timezone_basis,
    coalesce((
      select timezone_version.timezone_name
      from public.gamification_household_timezone_versions as timezone_version
      where timezone_version.household_id = p_household_id
      order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
      limit 1
    ), 'UTC'),
    definition.rule_payload,
    'active',
    0
  from public.gamification_household_challenge_definitions as definition
  where definition.effective_at <= now()
    and definition.definition_id in (
      'household-starter-first-shopping',
      'household-starter-first-plan',
      'household-starter-first-ten-outcomes'
    )
    and not exists (
      select 1
      from public.gamification_household_challenge_instances as existing
      where existing.household_id = p_household_id
        and existing.definition_id = definition.definition_id
        and existing.definition_version = definition.definition_version
    )
  on conflict (household_id, definition_id, definition_version)
    where state = 'active'
  do nothing;
end;
$$;

revoke all on function private.ensure_gamification_household_challenge_instances(uuid)
  from public, anon, authenticated, service_role;

-- Private-Challenge-Commands: start, leave und reset des eigenen Accounts.
create or replace function private.apply_gamification_private_challenge_command(
  p_actor_account_id uuid,
  p_operation_id uuid,
  p_command jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text := p_command ->> 'kind';
  v_instance_id uuid := private.gamification_uuid(p_command ->> 'instanceId', 'instanceId');
  v_instance record;
  v_new_instance_id uuid;
  v_response jsonb;
begin
  perform private.finalize_due_gamification_challenges(now());

  select instance.id, instance.definition_id, instance.definition_version,
         instance.allowed_source_types, instance.target, instance.unit,
         instance.start_at, instance.end_at, instance.timezone_basis,
         instance.timezone_name, instance.rule_payload, instance.state,
         instance.progress
    into v_instance
  from public.gamification_private_challenge_instances as instance
  where instance.id = v_instance_id
    and instance.owner_account_id = p_actor_account_id
  for update;
  if not found then
    raise exception using errcode = '02000', message = 'gamification_challenge_not_found';
  end if;

  if v_kind = 'private_challenge.start' then
    if v_instance.state <> 'available' then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_private_challenge_instances as instance
    set state = 'active',
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
  elsif v_kind = 'private_challenge.leave' then
    if v_instance.state not in ('active', 'completed') then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_private_challenge_instances as instance
    set state = 'left',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
  elsif v_kind = 'private_challenge.reset' then
    if v_instance.state not in ('active', 'completed') or v_instance.end_at <= now() then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_private_challenge_instances as instance
    set state = 'left',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
    -- Die neue available Instance kopiert die Regel mit neuem Start (Req. 11.23/24).
    insert into public.gamification_private_challenge_instances (
      owner_account_id, definition_id, definition_version, allowed_source_types,
      target, unit, start_at, end_at, timezone_basis, timezone_name,
      rule_payload, state, progress, last_operation_id
    ) values (
      p_actor_account_id, v_instance.definition_id, v_instance.definition_version,
      v_instance.allowed_source_types, v_instance.target, v_instance.unit,
      now(), v_instance.end_at, v_instance.timezone_basis, v_instance.timezone_name,
      v_instance.rule_payload, 'available', 0, p_operation_id
    )
    returning id into v_new_instance_id;
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_response := jsonb_build_object(
    'kind', v_kind,
    'instanceId', v_instance_id::text,
    'newInstanceId', v_new_instance_id::text
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$$;

revoke all on function private.apply_gamification_private_challenge_command(uuid, uuid, jsonb)
  from public, anon, authenticated, service_role;

-- Household-Challenge-Commands: Admins koennen Challenges resetten.
create or replace function private.apply_gamification_household_challenge_command(
  p_actor_account_id uuid,
  p_operation_id uuid,
  p_command jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text := p_command ->> 'kind';
  v_instance_id uuid := private.gamification_uuid(p_command ->> 'instanceId', 'instanceId');
  v_instance record;
  v_new_instance_id uuid;
  v_response jsonb;
begin
  perform private.finalize_due_gamification_challenges(now());

  select instance.id, instance.household_id, instance.definition_id,
         instance.definition_version, instance.allowed_source_types,
         instance.target, instance.unit, instance.start_at, instance.end_at,
         instance.timezone_basis, instance.timezone_name, instance.rule_payload,
         instance.state, instance.progress
    into v_instance
  from public.gamification_household_challenge_instances as instance
  where instance.id = v_instance_id
  for update;
  if not found then
    raise exception using errcode = '02000', message = 'gamification_challenge_not_found';
  end if;
  if not private.is_household_admin(v_instance.household_id) then
    raise exception using errcode = '42501', message = 'gamification_household_admin_required';
  end if;

  if v_kind = 'household_challenge.activate' then
    if v_instance.state = 'available' then
      update public.gamification_household_challenge_instances as instance
      set state = 'active',
          last_operation_id = p_operation_id,
          projection_revision = instance.projection_revision + 1,
          updated_at = now()
      where instance.id = v_instance_id;
    elsif v_instance.state not in ('active', 'completed') then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
  elsif v_kind = 'household_challenge.cancel' then
    -- Older clients queued this command before challenges became always active.
    -- Acknowledge it without changing the current challenge state.
    null;
  elsif v_kind = 'household_challenge.reset' then
    if v_instance.state not in ('active', 'completed') or v_instance.end_at <= now() then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_household_challenge_instances as instance
    set state = 'cancelled',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
    insert into public.gamification_household_challenge_instances (
      household_id, definition_id, definition_version, allowed_source_types,
      target, unit, start_at, end_at, timezone_basis, timezone_name,
      rule_payload, state, progress, last_operation_id
    ) values (
      v_instance.household_id, v_instance.definition_id, v_instance.definition_version,
      v_instance.allowed_source_types, v_instance.target, v_instance.unit,
      now(), v_instance.end_at, v_instance.timezone_basis, v_instance.timezone_name,
      v_instance.rule_payload, 'active', 0, p_operation_id
    )
    returning id into v_new_instance_id;
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_response := jsonb_build_object(
    'kind', v_kind,
    'instanceId', v_instance_id::text,
    'newInstanceId', v_new_instance_id::text
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$$;

revoke all on function private.apply_gamification_household_challenge_command(uuid, uuid, jsonb)
  from public, anon, authenticated, service_role;
