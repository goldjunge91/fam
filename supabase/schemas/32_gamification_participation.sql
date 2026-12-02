-- fam-2j83 owns Personal/Household Participation and versioned IANA time.
-- fam-2j83 owns the Participation and Timezone boundary, including the
-- server-only helpers required by its append-only and IANA contracts.
-- Einzig die Lifecycle-Folds (43: Account- und Household-Loeschung) duerfen
-- Zeitversionen und Intervalle loeschen; sie oeffnen die Sperre
-- transaktionslokal ueber `fam.gamification_allow_evidence_delete`.
create or replace function private.guard_gamification_append_only()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE'
     and pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true) = '1' then
    return old;
  end if;
  raise exception using
    errcode = '55000',
    message = 'Diese Gamification-Historie ist append-only';
end;
$$;

create or replace function private.is_valid_iana_timezone(p_timezone text)
returns boolean
language sql
stable
security definer
set search_path = 'pg_catalog'
as $$
  select exists (
    select 1
    from pg_timezone_names
    where name = p_timezone
  );
$$;

revoke all on function private.guard_gamification_append_only()
  from public, anon, authenticated, service_role;
revoke all on function private.is_valid_iana_timezone(text)
  from public, anon, authenticated, service_role;
grant execute on function private.is_valid_iana_timezone(text)
  to service_role;

-- This file declares Household Evidence before adding participation columns.
-- Evidence stays server-internal and does not become a client pull surface.

create table if not exists public.gamification_household_evidence (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  actor_account_id uuid,
  source_type text not null,
  source_definition_version integer not null,
  source_completion_id uuid not null,
  operation_id uuid not null,
  action text not null,
  occurred_at timestamptz not null,
  domain_day date not null,
  payload jsonb not null default '{}'::jsonb,
  projection_state text not null default 'projection_pending',
  source_revision bigint,
  timezone_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  constraint gamification_household_evidence_actor_account_id_fkey
    foreign key (actor_account_id) references public.profiles(id) on delete set null,
  constraint gamification_household_evidence_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_household_evidence_source_definition_fk
    foreign key (source_type, source_definition_version)
    references public.gamification_source_definitions(source_type, version),
  constraint gamification_household_evidence_action_check
    check (action in ('complete', 'reverse', 'restore')),
  constraint gamification_household_evidence_operation_unique
    unique (household_id, operation_id),
  constraint gamification_household_evidence_projection_state_check
    check (projection_state in ('projection_pending', 'projection_confirmed', 'projection_failed')),
  constraint gamification_household_evidence_source_definition_version_check
    check (source_definition_version > 0),
  constraint gamification_household_evidence_source_key_unique
    unique (household_id, source_type, source_completion_id, operation_id),
  constraint gamification_household_evidence_source_revision_check
    check (source_revision is null or source_revision > 0),
  constraint gamification_household_evidence_source_type_check
    check (source_type in (
      'cooking_session_completed',
      'shopping_run_completed',
      'meal_plan_completed',
      'inventory_consumed',
      'inventory_wasted',
      'recipe_contributed'
    )),
  constraint gamification_household_evidence_sync_revision_check
    check (sync_revision > 0),
  constraint gamification_household_evidence_timezone_revision_check
    check (timezone_revision > 0)
);

create index if not exists gamification_household_evidence_scope_idx
  on public.gamification_household_evidence (household_id, created_at);

alter table public.gamification_household_evidence enable row level security;
revoke all on table public.gamification_household_evidence from anon, authenticated;

-- Private evidence remains server-internal within the Participation boundary.
create table if not exists public.gamification_private_evidence (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  source_type text not null default 'private_meal_log_saved',
  source_definition_version integer not null default 1,
  source_completion_id uuid not null,
  operation_id uuid not null,
  action text not null,
  occurred_at timestamptz not null,
  domain_day date not null,
  payload jsonb not null default '{}'::jsonb,
  projection_state text not null default 'projection_pending',
  source_revision bigint,
  created_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  constraint gamification_private_evidence_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_private_evidence_source_definition_fk
    foreign key (source_type, source_definition_version)
    references public.gamification_source_definitions(source_type, version),
  constraint gamification_private_evidence_action_check
    check (action in ('complete', 'reverse', 'restore')),
  constraint gamification_private_evidence_operation_unique
    unique (owner_account_id, operation_id),
  constraint gamification_private_evidence_projection_state_check
    check (projection_state in ('projection_pending', 'projection_confirmed', 'projection_failed')),
  constraint gamification_private_evidence_source_definition_version_check
    check (source_definition_version > 0),
  constraint gamification_private_evidence_source_key_unique
    unique (owner_account_id, source_completion_id, operation_id),
  constraint gamification_private_evidence_source_revision_check
    check (source_revision is null or source_revision > 0),
  constraint gamification_private_evidence_source_type_check
    check (source_type = 'private_meal_log_saved'),
  constraint gamification_private_evidence_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_private_evidence enable row level security;
revoke all on table public.gamification_private_evidence from anon, authenticated;

alter table public.gamification_household_evidence
  add column if not exists timezone_revision bigint not null default 1
  check (timezone_revision > 0);
alter table public.gamification_private_evidence
  add column if not exists timezone_revision bigint not null default 1
  check (timezone_revision > 0);

-- Personal Participation is the account-scoped opt-in state owned by fam-2j83.
create table if not exists public.gamification_personal_participation (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  state text not null default 'disabled',
  participation_revision bigint not null default 0,
  last_operation_id uuid,
  effective_at timestamptz not null default now(),
  personal_reset_revision bigint not null default 0,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_personal_participation_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_personal_participation_account_unique
    unique (owner_account_id),
  constraint gamification_personal_participation_state_check
    check (state in ('enabled', 'disabled')),
  constraint gamification_personal_participation_participation_revision_check
    check (participation_revision >= 0),
  constraint gamification_personal_participation_personal_reset_revision_check
    check (personal_reset_revision >= 0),
  constraint gamification_personal_participation_sync_revision_check
    check (sync_revision > 0)
);

-- Household Participation is scoped to one account-household pair.
create table if not exists public.gamification_household_participation (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  household_id uuid not null,
  state text not null default 'disabled',
  participation_revision bigint not null default 0,
  last_operation_id uuid,
  effective_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_household_participation_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_household_participation_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_household_participation_pair_unique
    unique (owner_account_id, household_id),
  constraint gamification_household_participation_state_check
    check (state in ('enabled', 'disabled')),
  constraint gamification_household_participation_participation_revision_check
    check (participation_revision >= 0),
  constraint gamification_household_participation_sync_revision_check
    check (sync_revision > 0)
);

-- Personal Participation intervals are append-only account-scoped evidence.
create table if not exists public.gamification_personal_intervals (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  start_revision bigint not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  timezone_revision bigint not null,
  sync_revision bigint not null default 1,
  constraint gamification_personal_intervals_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_personal_intervals_revision_unique
    unique (owner_account_id, start_revision),
  constraint gamification_personal_intervals_start_revision_check
    check (start_revision > 0),
  constraint gamification_personal_intervals_sync_revision_check
    check (sync_revision > 0),
  constraint gamification_personal_intervals_timezone_revision_check
    check (timezone_revision > 0),
  constraint gamification_personal_intervals_window_check
    check (ended_at is null or ended_at >= started_at)
);

alter table public.gamification_personal_intervals enable row level security;
revoke all on table public.gamification_personal_intervals
  from public, anon, authenticated, service_role;
create policy gamification_personal_intervals_own_read
  on public.gamification_personal_intervals
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_personal_intervals to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_personal_intervals to service_role;

-- Household Participation intervals are append-only account-household evidence.
create table if not exists public.gamification_household_intervals (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  household_id uuid not null,
  start_revision bigint not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  timezone_revision bigint not null,
  sync_revision bigint not null default 1,
  constraint gamification_household_intervals_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_household_intervals_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_household_intervals_revision_unique
    unique (owner_account_id, household_id, start_revision),
  constraint gamification_household_intervals_start_revision_check
    check (start_revision > 0),
  constraint gamification_household_intervals_sync_revision_check
    check (sync_revision > 0),
  constraint gamification_household_intervals_timezone_revision_check
    check (timezone_revision > 0),
  constraint gamification_household_intervals_window_check
    check (ended_at is null or ended_at >= started_at)
);

alter table public.gamification_household_intervals enable row level security;
revoke all on table public.gamification_household_intervals
  from public, anon, authenticated, service_role;
create policy gamification_household_intervals_own_read
  on public.gamification_household_intervals
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_household_intervals to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_household_intervals to service_role;

-- Account timezone versions preserve historical Domain Days and are append-only.
create table if not exists public.gamification_account_timezone_versions (
  id uuid not null default gen_random_uuid(),
  owner_account_id uuid not null,
  timezone_name text not null,
  effective_at timestamptz not null,
  timezone_revision bigint not null,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  constraint gamification_account_timezone_versions_effective_unique
    unique (owner_account_id, effective_at),
  constraint gamification_account_timezone_versions_pkey
    primary key (id),
  constraint gamification_account_timezone_versions_revision_unique
    unique (owner_account_id, timezone_revision),
  constraint gamification_account_timezone_versions_sync_revision_check
    check (sync_revision > 0),
  constraint gamification_account_timezone_versions_timezone_revision_check
    check (timezone_revision > 0),
  constraint gamification_account_timezone_versions_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_account_timezone_versions_timezone_name_check
    check (private.is_valid_iana_timezone(timezone_name))
);

alter table public.gamification_account_timezone_versions enable row level security;
revoke all on table public.gamification_account_timezone_versions
  from public, anon, authenticated, service_role;
create policy gamification_account_timezone_versions_own_read
  on public.gamification_account_timezone_versions
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_account_timezone_versions to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_account_timezone_versions to service_role;

drop trigger if exists gamification_account_timezone_versions_append_only
  on public.gamification_account_timezone_versions;
create trigger gamification_account_timezone_versions_append_only
  before update or delete on public.gamification_account_timezone_versions
  for each row execute function private.guard_gamification_append_only();

-- Household timezone versions preserve historical Domain Days and are append-only.
create table if not exists public.gamification_household_timezone_versions (
  id uuid not null default gen_random_uuid(),
  household_id uuid not null,
  timezone_name text not null,
  effective_at timestamptz not null,
  timezone_revision bigint not null,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  constraint gamification_household_timezone_version_timezone_revision_check
    check (timezone_revision > 0),
  constraint gamification_household_timezone_versions_effective_unique
    unique (household_id, effective_at),
  constraint gamification_household_timezone_versions_pkey
    primary key (id),
  constraint gamification_household_timezone_versions_revision_unique
    unique (household_id, timezone_revision),
  constraint gamification_household_timezone_versions_sync_revision_check
    check (sync_revision > 0),
  constraint gamification_household_timezone_versions_timezone_name_check
    check (private.is_valid_iana_timezone(timezone_name)),
  constraint gamification_household_timezone_versions_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade
);

alter table public.gamification_household_timezone_versions enable row level security;
revoke all on table public.gamification_household_timezone_versions
  from public, anon, authenticated, service_role;
create policy gamification_household_timezone_participant_read
  on public.gamification_household_timezone_versions
  for select to authenticated
  using (
    (select private.is_household_member(
      gamification_household_timezone_versions.household_id
    ))
    and exists (
      select 1
      from public.gamification_household_participation as participation
      where participation.owner_account_id = (select auth.uid())
        and participation.household_id = gamification_household_timezone_versions.household_id
        and participation.state = 'enabled'
    )
  );
grant select on table public.gamification_household_timezone_versions to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_household_timezone_versions to service_role;

drop trigger if exists gamification_household_timezone_versions_append_only
  on public.gamification_household_timezone_versions;
create trigger gamification_household_timezone_versions_append_only
  before update or delete on public.gamification_household_timezone_versions
  for each row execute function private.guard_gamification_append_only();

alter table public.gamification_personal_participation enable row level security;
revoke all on table public.gamification_personal_participation
  from public, anon, authenticated, service_role;
create policy gamification_personal_participation_own_read
  on public.gamification_personal_participation
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_personal_participation to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_personal_participation to service_role;

alter table public.gamification_household_participation enable row level security;
revoke all on table public.gamification_household_participation
  from public, anon, authenticated, service_role;
create policy gamification_household_participation_own_read
  on public.gamification_household_participation
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_household_participation to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_household_participation to service_role;

create index if not exists gamification_personal_participation_revision_idx
  on public.gamification_personal_participation (owner_account_id, participation_revision);
create index if not exists gamification_household_participation_revision_idx
  on public.gamification_household_participation (
    owner_account_id,
    household_id,
    participation_revision
  );
create index if not exists gamification_personal_intervals_active_idx
  on public.gamification_personal_intervals (owner_account_id, started_at)
  where ended_at is null;
create index if not exists gamification_household_intervals_active_idx
  on public.gamification_household_intervals (owner_account_id, household_id, started_at)
  where ended_at is null;
create index if not exists gamification_account_timezone_effective_idx
  on public.gamification_account_timezone_versions (owner_account_id, effective_at desc);
create index if not exists gamification_household_timezone_effective_idx
  on public.gamification_household_timezone_versions (household_id, effective_at desc);

create or replace function private.guard_gamification_interval_close()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if TG_OP = 'DELETE'
     and pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true) = '1' then
    return old;
  end if;
  -- sync_revision darf beim Schliessen steigen (44_gamification_sync_revision);
  -- alles andere bleibt append-only und einmal schliessbar.
  if TG_OP = 'DELETE'
     or pg_catalog.to_jsonb(new) - array['ended_at', 'sync_revision']
        is distinct from pg_catalog.to_jsonb(old) - array['ended_at', 'sync_revision']
     or old.ended_at is not null
     or new.ended_at is null then
    raise exception using
      errcode = '55000',
      message = 'Participation Interval ist append-only; nur einmal schliessbar';
  end if;
  return new;
end;
$$;

drop trigger if exists gamification_personal_intervals_append_only
  on public.gamification_personal_intervals;
create trigger gamification_personal_intervals_append_only
  before update or delete on public.gamification_personal_intervals
  for each row execute function private.guard_gamification_interval_close();

drop trigger if exists gamification_household_intervals_append_only
  on public.gamification_household_intervals;
create trigger gamification_household_intervals_append_only
  before update or delete on public.gamification_household_intervals
  for each row execute function private.guard_gamification_interval_close();

create or replace function private.apply_gamification_participation_command(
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
  v_state text := case when v_kind like '%.enable' then 'enabled' else 'disabled' end;
  v_effective_at timestamptz := clock_timestamp();
  v_participation_revision bigint;
  v_timezone_revision bigint;
  v_household_id uuid;
  v_previous_state text;
  v_previous_revision bigint;
  v_response jsonb;
begin
  if v_kind like 'household_participation.%' then
    v_household_id := private.gamification_uuid(p_command ->> 'householdId', 'householdId');
    if not exists (
      select 1
      from public.household_members as member
      where member.household_id = v_household_id
        and member.user_id = p_actor_account_id
    ) then
      raise exception using errcode = '42501', message = 'gamification_membership_required';
    end if;

    insert into public.gamification_household_participation (
      owner_account_id,
      household_id,
      state,
      participation_revision,
      effective_at
    ) values (
      p_actor_account_id,
      v_household_id,
      'disabled',
      0,
      v_effective_at
    ) on conflict (owner_account_id, household_id) do nothing;

    select participation.state, participation.participation_revision
      into v_previous_state, v_previous_revision
    from public.gamification_household_participation as participation
    where participation.owner_account_id = p_actor_account_id
      and participation.household_id = v_household_id
    for update;

    if v_previous_state = v_state then
      v_response := jsonb_build_object(
        'kind', v_kind,
        'state', v_previous_state,
        'revision', v_previous_revision,
        'operationId', p_operation_id::text,
        'effectiveAt', v_effective_at
      );
      return jsonb_build_object('resultCode', 'noop', 'response', v_response);
    end if;

    if v_state = 'enabled' then
      select timezone_version.timezone_revision
        into v_timezone_revision
      from public.gamification_household_timezone_versions as timezone_version
      where timezone_version.household_id = v_household_id
        and timezone_version.effective_at <= v_effective_at
      order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
      limit 1;
      if v_timezone_revision is null then
        raise exception using errcode = '22023', message = 'gamification_household_timezone_required';
      end if;
    end if;

    v_participation_revision := v_previous_revision + 1;
    update public.gamification_household_participation as participation
    set state = v_state,
        participation_revision = v_participation_revision,
        last_operation_id = p_operation_id,
        effective_at = v_effective_at
    where participation.owner_account_id = p_actor_account_id
      and participation.household_id = v_household_id;

    if v_state = 'enabled' then
      insert into public.gamification_household_intervals (
        owner_account_id,
        household_id,
        start_revision,
        started_at,
        timezone_revision
      ) values (
        p_actor_account_id,
        v_household_id,
        v_participation_revision,
        v_effective_at,
        v_timezone_revision
      );
      -- Available Household-Challenge-Instances je Household (Task 15.1).
      perform private.ensure_gamification_household_challenge_instances(v_household_id);
    else
      update public.gamification_household_intervals as interval_row
      set ended_at = v_effective_at
      where interval_row.owner_account_id = p_actor_account_id
        and interval_row.household_id = v_household_id
        and interval_row.ended_at is null;
    end if;

    v_response := jsonb_build_object(
      'kind', v_kind,
      'state', v_state,
      'revision', v_participation_revision,
      'operationId', p_operation_id::text,
      'effectiveAt', v_effective_at
    );
    return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
  end if;

  insert into public.gamification_personal_participation (
    owner_account_id,
    state,
    participation_revision,
    effective_at
  ) values (
    p_actor_account_id,
    'disabled',
    0,
    v_effective_at
  ) on conflict (owner_account_id) do nothing;

  select participation.state, participation.participation_revision
    into v_previous_state, v_previous_revision
  from public.gamification_personal_participation as participation
  where participation.owner_account_id = p_actor_account_id
  for update;

  if v_previous_state = v_state then
    v_response := jsonb_build_object(
      'kind', v_kind,
      'state', v_previous_state,
      'revision', v_previous_revision,
      'operationId', p_operation_id::text,
      'effectiveAt', v_effective_at
    );
    return jsonb_build_object('resultCode', 'noop', 'response', v_response);
  end if;

  if v_state = 'enabled' then
    select timezone_version.timezone_revision
      into v_timezone_revision
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = p_actor_account_id
      and timezone_version.effective_at <= v_effective_at
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;
    if v_timezone_revision is null then
      raise exception using errcode = '22023', message = 'gamification_account_timezone_required';
    end if;
  end if;

  v_participation_revision := v_previous_revision + 1;
  update public.gamification_personal_participation as participation
  set state = v_state,
      participation_revision = v_participation_revision,
      last_operation_id = p_operation_id,
      effective_at = v_effective_at
  where participation.owner_account_id = p_actor_account_id;

  if v_state = 'enabled' then
    insert into public.gamification_personal_intervals (
      owner_account_id,
      start_revision,
      started_at,
      timezone_revision
    ) values (
      p_actor_account_id,
      v_participation_revision,
      v_effective_at,
      v_timezone_revision
    );
    -- Available Private-Challenge-Instances je Account (Task 15.1).
    perform private.ensure_gamification_private_challenge_instances(p_actor_account_id);
  else
    update public.gamification_personal_intervals as interval_row
    set ended_at = v_effective_at
    where interval_row.owner_account_id = p_actor_account_id
      and interval_row.ended_at is null;
    -- Personal Opt-out: aktive Private Challenges werden left und
    -- eingefroren (Requirement 11.19); completed bleiben abgeschlossen.
    update public.gamification_private_challenge_instances as instance
    set state = 'left',
        frozen_at = v_effective_at,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.owner_account_id = p_actor_account_id
      and instance.state = 'active';
  end if;

  -- Opt-out beendet den Current Streak ohne Protection-Verbrauch, Re-enable
  -- startet ihn bei null (Requirements 14.25 und 14.26): derselbe
  -- chronologische Tages-Fold rechnet den bestaetigten Intervallstand nach.
  perform private.fold_gamification_personal_streak(p_actor_account_id);

  v_response := jsonb_build_object(
    'kind', v_kind,
    'state', v_state,
    'revision', v_participation_revision,
    'operationId', p_operation_id::text,
    'effectiveAt', v_effective_at
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$$;

create or replace function public.set_gamification_timezone(
  p_scope_type text,
  p_scope_id uuid,
  p_timezone_name text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_account_id uuid := (select auth.uid());
  v_effective_at timestamptz := clock_timestamp();
  v_timezone_revision bigint;
  v_previous_effective_at timestamptz;
  v_previous_timezone_name text;
  v_lock_key text;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if p_scope_type not in ('account', 'household') or p_scope_id is null then
    raise exception using errcode = '22023', message = 'gamification_timezone_scope_invalid';
  end if;
  if not private.is_valid_iana_timezone(p_timezone_name) then
    raise exception using errcode = '22023', message = 'gamification_timezone_invalid';
  end if;

  if p_scope_type = 'account' then
    if p_scope_id <> v_actor_account_id then
      raise exception using errcode = '42501', message = 'gamification_scope_forbidden';
    end if;
    v_lock_key := 'gamification:timezone:account:' || p_scope_id::text;
    perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));
    select timezone_version.timezone_revision,
           timezone_version.effective_at,
           timezone_version.timezone_name
      into v_timezone_revision, v_previous_effective_at, v_previous_timezone_name
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = p_scope_id
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;
    -- Idempotent (Grok-Review #5): dieselbe Zone erneut zu setzen ist ein
    -- No-Op — sonst erzeugt jedes zweite Geraet eine neue Version.
    if v_previous_timezone_name = p_timezone_name then
      return jsonb_build_object(
        'scopeType', p_scope_type,
        'scopeId', p_scope_id::text,
        'timezoneName', p_timezone_name,
        'effectiveAt', v_previous_effective_at,
        'revision', v_timezone_revision
      );
    end if;
    v_timezone_revision := coalesce(v_timezone_revision, 0) + 1;
    if v_previous_effective_at is not null and v_effective_at <= v_previous_effective_at then
      raise exception using errcode = '22023', message = 'gamification_timezone_effective_at_not_increasing';
    end if;
    insert into public.gamification_account_timezone_versions (
      owner_account_id,
      timezone_name,
      effective_at,
      timezone_revision
    ) values (p_scope_id, p_timezone_name, v_effective_at, v_timezone_revision);
  else
    if not private.is_household_admin(p_scope_id) then
      raise exception using errcode = '42501', message = 'gamification_household_admin_required';
    end if;
    v_lock_key := 'gamification:timezone:household:' || p_scope_id::text;
    perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));
    select timezone_version.timezone_revision,
           timezone_version.effective_at,
           timezone_version.timezone_name
      into v_timezone_revision, v_previous_effective_at, v_previous_timezone_name
    from public.gamification_household_timezone_versions as timezone_version
    where timezone_version.household_id = p_scope_id
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;
    if v_previous_timezone_name = p_timezone_name then
      return jsonb_build_object(
        'scopeType', p_scope_type,
        'scopeId', p_scope_id::text,
        'timezoneName', p_timezone_name,
        'effectiveAt', v_previous_effective_at,
        'revision', v_timezone_revision
      );
    end if;
    v_timezone_revision := coalesce(v_timezone_revision, 0) + 1;
    if v_previous_effective_at is not null and v_effective_at <= v_previous_effective_at then
      raise exception using errcode = '22023', message = 'gamification_timezone_effective_at_not_increasing';
    end if;
    insert into public.gamification_household_timezone_versions (
      household_id,
      timezone_name,
      effective_at,
      timezone_revision
    ) values (p_scope_id, p_timezone_name, v_effective_at, v_timezone_revision);
  end if;

  return jsonb_build_object(
    'scopeType', p_scope_type,
    'scopeId', p_scope_id::text,
    'timezoneName', p_timezone_name,
    'effectiveAt', v_effective_at,
    'revision', v_timezone_revision
  );
end;
$$;

revoke execute on function private.guard_gamification_interval_close()
  from public, anon, authenticated, service_role;
revoke all on function private.apply_gamification_participation_command(uuid, uuid, jsonb)
  from public, anon, authenticated, service_role;
revoke all on function public.set_gamification_timezone(text, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.set_gamification_timezone(text, uuid, text)
  to authenticated, service_role;
