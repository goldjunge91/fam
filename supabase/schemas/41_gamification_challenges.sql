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
  where state = 'available';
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
           instance.state, instance.progress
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

    select count(*) into v_progress
    from public.gamification_household_challenge_inputs as input
    where input.instance_id = v_instance.id
      and input.state = 'active';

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

create or replace function private.ensure_gamification_household_challenge_instances(
  p_household_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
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
    'available',
    0
  from public.gamification_household_challenge_definitions as definition
  where definition.effective_at <= now()
  on conflict (household_id, definition_id, definition_version)
    where state = 'available'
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

-- Household-Challenge-Commands: nur Admins aktivieren, beenden oder resetten.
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
    if v_instance.state <> 'available' then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_household_challenge_instances as instance
    set state = 'active',
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
  elsif v_kind = 'household_challenge.cancel' then
    if v_instance.state not in ('active', 'completed') then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_household_challenge_instances as instance
    set state = 'cancelled',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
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

revoke all on function private.apply_gamification_household_challenge_command(uuid, uuid, jsonb)
  from public, anon, authenticated, service_role;
