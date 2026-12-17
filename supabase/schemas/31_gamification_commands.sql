-- fam-2j83 owns the single server boundary for Gamification commands.
-- This file declares the command ledger before adding its mutation boundary.
-- It creates no second ledger or sync engine.

create table if not exists public.gamification_command_results (
  id uuid primary key default gen_random_uuid(),
  actor_account_id uuid not null,
  operation_id uuid not null,
  command_kind text not null,
  payload_digest text not null,
  normalized_command jsonb not null default '{}'::jsonb,
  result_payload jsonb not null default '{}'::jsonb,
  result_code text not null default 'accepted',
  accepted_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  constraint gamification_command_results_actor_account_id_fkey
    foreign key (actor_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_command_results_actor_operation_unique
    unique (actor_account_id, operation_id),
  constraint gamification_command_results_command_kind_check
    check (length(trim(command_kind)) between 1 and 120),
  constraint gamification_command_results_payload_digest_check
    check (length(trim(payload_digest)) between 1 and 256),
  constraint gamification_command_results_result_code_check
    check (result_code in ('accepted', 'rejected', 'noop', 'projection_pending')),
  constraint gamification_command_results_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_command_results enable row level security;
revoke all on table public.gamification_command_results from anon, authenticated;
-- Owner liest sein append-only Command-Ledger fuer den Account-Pull
-- (Design 12.2); Schreiben bleibt serverseitig ueber die Boundary.
create policy gamification_command_results_own_read
  on public.gamification_command_results
  for select to authenticated
  using (actor_account_id = (select auth.uid()));
grant select on table public.gamification_command_results to authenticated;

alter table public.gamification_command_results
  add column if not exists normalized_command jsonb not null default '{}'::jsonb;

alter table public.gamification_command_results
  drop constraint if exists gamification_command_results_result_code_check;
alter table public.gamification_command_results
  add constraint gamification_command_results_result_code_check
  check (result_code in ('accepted', 'rejected', 'noop', 'projection_pending'));

-- Source operations are the protected Command/Source-Revision ledger.
create table if not exists public.gamification_source_operations (
  id uuid primary key default gen_random_uuid(),
  actor_account_id uuid not null,
  operation_id uuid not null,
  scope_type text not null,
  scope_id uuid not null,
  source_type text not null,
  source_definition_version integer not null,
  source_completion_id uuid not null,
  action text not null,
  occurred_at timestamptz not null,
  domain_day date not null,
  payload_digest text not null,
  source_revision bigint not null,
  result_state text not null,
  accepted_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  constraint gamification_source_operations_actor_account_id_fkey
    foreign key (actor_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_source_operations_source_definition_fk
    foreign key (source_type, source_definition_version)
    references public.gamification_source_definitions(source_type, version),
  constraint gamification_source_operations_action_check
    check (action in ('complete', 'reverse', 'restore')),
  constraint gamification_source_operations_actor_operation_unique
    unique (actor_account_id, operation_id),
  constraint gamification_source_operations_payload_digest_check
    check (length(trim(payload_digest)) between 1 and 256),
  constraint gamification_source_operations_result_state_check
    check (result_state in ('active', 'reversed')),
  constraint gamification_source_operations_scope_contract
    check (
      (source_type = 'private_meal_log_saved' and scope_type = 'account')
      or (source_type <> 'private_meal_log_saved' and scope_type = 'household')
    ),
  constraint gamification_source_operations_scope_type_check
    check (scope_type in ('household', 'account')),
  constraint gamification_source_operations_source_definition_version_check
    check (source_definition_version > 0),
  constraint gamification_source_operations_source_revision_check
    check (source_revision > 0),
  constraint gamification_source_operations_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_source_operations enable row level security;
revoke all on table public.gamification_source_operations from anon, authenticated;
-- Owner liest seine Source-Operations-Historie fuer den Account-Pull;
-- Schreiben bleibt serverseitig ueber die Boundary.
create policy gamification_source_operations_own_read
  on public.gamification_source_operations
  for select to authenticated
  using (actor_account_id = (select auth.uid()));
grant select on table public.gamification_source_operations to authenticated;

alter table public.gamification_source_operations
  add column if not exists logical_source_key text generated always as (
    scope_type || ':' || scope_id::text || ':' || source_type || ':' || source_completion_id::text
  ) stored;

create index if not exists gamification_source_operations_logical_key_idx
  on public.gamification_source_operations (logical_source_key, source_revision);

-- A Projection Job is the durable recovery hand-off after Source state commits.
-- Exactly one Evidence row identifies each job; projection_pending keeps the
-- Source result retryable without rolling back Source state.
create table if not exists public.gamification_projection_jobs (
  id uuid primary key default gen_random_uuid(),
  household_evidence_id uuid,
  private_evidence_id uuid,
  status text not null default 'pending',
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  constraint gamification_projection_jobs_household_evidence_id_fkey
    foreign key (household_evidence_id)
    references public.gamification_household_evidence(id)
    on delete cascade,
  constraint gamification_projection_jobs_private_evidence_id_fkey
    foreign key (private_evidence_id)
    references public.gamification_private_evidence(id)
    on delete cascade,
  constraint gamification_projection_jobs_attempts_check
    check (attempts >= 0),
  constraint gamification_projection_jobs_household_unique
    unique (household_evidence_id),
  constraint gamification_projection_jobs_one_evidence_check
    check ((household_evidence_id is not null) <> (private_evidence_id is not null)),
  constraint gamification_projection_jobs_private_unique
    unique (private_evidence_id),
  constraint gamification_projection_jobs_status_check
    check (status in ('pending', 'running', 'completed', 'failed')),
  constraint gamification_projection_jobs_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_projection_jobs enable row level security;
revoke all on table public.gamification_projection_jobs
  from public, anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_projection_jobs to service_role;

-- Evidence is append-only except for the server-owned projection marker and
-- the revision assigned after a projection fold succeeds. Einzig die
-- Lifecycle-Folds (43: Reset, Account- und Household-Loeschung) duerfen
-- Evidence loeschen; sie oeffnen die Sperre transaktionslokal ueber
-- `fam.gamification_allow_evidence_delete`.
create or replace function private.guard_gamification_evidence_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

-- A pending command result may be promoted once by reconciliation. All
-- identity and digest fields remain immutable. Einzig die Account-Loeschung
-- (43) darf Ergebnisse loeschen; sie oeffnet die Sperre transaktionslokal
-- ueber `fam.gamification_allow_evidence_delete`.
create or replace function private.guard_gamification_command_result_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if pg_catalog.current_setting('fam.gamification_allow_evidence_delete', true) = '1' then
      return old;
    end if;
    raise exception using
      errcode = '55000',
      message = 'Gamification Command Result ist append-only';
  end if;

  -- sync_revision darf bei der Promotion steigen (44_gamification_sync_revision);
  -- alle Identitaets- und Digest-Felder bleiben unveraenderlich.
  if new.actor_account_id is distinct from old.actor_account_id
     or new.operation_id is distinct from old.operation_id
     or new.command_kind is distinct from old.command_kind
     or new.payload_digest is distinct from old.payload_digest
     or new.normalized_command is distinct from old.normalized_command
     or new.accepted_at is distinct from old.accepted_at
     or old.result_code <> 'projection_pending'
     or new.result_code <> 'accepted' then
    raise exception using
      errcode = '55000',
      message = 'Gamification Command Result ist append-only';
  end if;
  return new;
end;
$$;

drop trigger if exists gamification_command_results_append_only
  on public.gamification_command_results;
create trigger gamification_command_results_append_only
  before update or delete on public.gamification_command_results
  for each row execute function private.guard_gamification_command_result_revision();

drop trigger if exists gamification_household_evidence_append_only
  on public.gamification_household_evidence;
create trigger gamification_household_evidence_append_only
  before update or delete on public.gamification_household_evidence
  for each row execute function private.guard_gamification_evidence_revision();

drop trigger if exists gamification_private_evidence_append_only
  on public.gamification_private_evidence;
create trigger gamification_private_evidence_append_only
  before update or delete on public.gamification_private_evidence
  for each row execute function private.guard_gamification_evidence_revision();

create or replace function private.gamification_uuid(p_value text, p_field text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_value is null or length(trim(p_value)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  return p_value::uuid;
exception
  when invalid_text_representation then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist keine UUID';
end;
$$;

create or replace function private.gamification_timestamptz(p_value text, p_field text)
returns timestamptz
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_value is null or length(trim(p_value)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  return p_value::timestamptz;
exception
  when invalid_text_representation then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist ungueltig';
end;
$$;

create or replace function private.gamification_date(p_value text, p_field text)
returns date
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_value is null or length(trim(p_value)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  return p_value::date;
exception
  when invalid_text_representation then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist ungueltig';
end;
$$;

create or replace function private.gamification_bigint(p_value text, p_field text)
returns bigint
language plpgsql
immutable
set search_path = ''
as $$
declare
  result bigint;
begin
  if p_value is null or length(trim(p_value)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  result := p_value::bigint;
  if result < 1 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' muss positiv sein';
  end if;
  return result;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist ungueltig';
end;
$$;

create or replace function private.gamification_command_has_only(
  p_command jsonb,
  p_allowed text[]
)
returns boolean
language sql
immutable
set search_path = 'pg_catalog'
as $$
  select not exists (
    select 1
    from jsonb_object_keys(p_command) as key
    where key <> all (p_allowed)
  );
$$;

create or replace function private.normalize_gamification_command(p_command jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  kind text;
  scope_type text;
  scope_id uuid;
  source_type text;
  source_completion_id uuid;
  occurred_at timestamptz;
  domain_day date;
  timezone_revision bigint;
  household_id uuid;
  instance_id uuid;
begin
  if p_command is null or jsonb_typeof(p_command) <> 'object' then
    raise exception using errcode = '22023', message = 'invalid_payload: Command muss ein JSON-Objekt sein';
  end if;
  kind := p_command ->> 'kind';
  if kind is null or length(trim(kind)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: kind fehlt';
  end if;

  if kind in ('personal_participation.enable', 'personal_participation.disable') then
    if not private.gamification_command_has_only(p_command, array['kind']) then
      raise exception using errcode = '22023', message = 'invalid_payload: unbekanntes Participation-Feld';
    end if;
    return jsonb_build_object('kind', kind);
  end if;

  if kind in ('household_participation.enable', 'household_participation.disable') then
    if not private.gamification_command_has_only(p_command, array['kind', 'householdId'])
       or not (p_command ? 'householdId') then
      raise exception using errcode = '22023', message = 'invalid_payload: Household Participation Payload ist ungueltig';
    end if;
    household_id := private.gamification_uuid(p_command ->> 'householdId', 'householdId');
    return jsonb_build_object('kind', kind, 'householdId', household_id::text);
  end if;

  if kind in ('source_outcome.complete', 'source_outcome.reverse', 'source_outcome.restore') then
    if not private.gamification_command_has_only(
      p_command,
      array['kind', 'scopeType', 'scopeId', 'sourceType', 'sourceCompletionId', 'occurredAt', 'domainDay', 'timezoneRevision', 'payload']
    ) then
      raise exception using errcode = '22023', message = 'invalid_payload: unbekanntes Source-Feld';
    end if;
    if not (p_command ? 'scopeType') or not (p_command ? 'scopeId')
       or not (p_command ? 'sourceType') or not (p_command ? 'sourceCompletionId')
       or not (p_command ? 'occurredAt') or not (p_command ? 'domainDay')
       or not (p_command ? 'timezoneRevision') or not (p_command ? 'payload') then
      raise exception using errcode = '22023', message = 'invalid_payload: Source Payload ist unvollstaendig';
    end if;
    scope_type := p_command ->> 'scopeType';
    if scope_type not in ('account', 'household') then
      raise exception using errcode = '22023', message = 'invalid_payload: Scope Type ist ungueltig';
    end if;
    scope_id := private.gamification_uuid(p_command ->> 'scopeId', 'scopeId');
    source_type := p_command ->> 'sourceType';
    if source_type not in (
      'cooking_session_completed',
      'shopping_run_completed',
      'meal_plan_completed',
      'inventory_consumed',
      'inventory_wasted',
      'recipe_contributed',
      'private_meal_log_saved'
    ) then
      raise exception using errcode = '22023', message = 'invalid_payload: Source Type ist ungueltig';
    end if;
    if (source_type = 'private_meal_log_saved' and scope_type <> 'account')
       or (source_type <> 'private_meal_log_saved' and scope_type <> 'household') then
      raise exception using errcode = '22023', message = 'invalid_payload: Source Scope passt nicht zum Source Type';
    end if;
    source_completion_id := private.gamification_uuid(p_command ->> 'sourceCompletionId', 'sourceCompletionId');
    occurred_at := private.gamification_timestamptz(p_command ->> 'occurredAt', 'occurredAt');
    domain_day := private.gamification_date(p_command ->> 'domainDay', 'domainDay');
    timezone_revision := private.gamification_bigint(p_command ->> 'timezoneRevision', 'timezoneRevision');
    if jsonb_typeof(p_command -> 'payload') <> 'object' then
      raise exception using errcode = '22023', message = 'invalid_payload: Source Payload muss ein Objekt sein';
    end if;
    return jsonb_build_object(
      'kind', kind,
      'scopeType', scope_type,
      'scopeId', scope_id::text,
      'sourceType', source_type,
      'sourceCompletionId', source_completion_id::text,
      'occurredAt', to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'domainDay', domain_day::text,
      'timezoneRevision', timezone_revision,
      'payload', p_command -> 'payload'
    );
  end if;

  if kind in (
    'private_challenge.start',
    'private_challenge.leave',
    'private_challenge.reset',
    'household_challenge.activate',
    'household_challenge.cancel',
    'household_challenge.reset'
  ) then
    if not private.gamification_command_has_only(p_command, array['kind', 'instanceId'])
       or not (p_command ? 'instanceId') then
      raise exception using errcode = '22023', message = 'invalid_payload: Challenge Payload ist ungueltig';
    end if;
    instance_id := private.gamification_uuid(p_command ->> 'instanceId', 'instanceId');
    return jsonb_build_object('kind', kind, 'instanceId', instance_id::text);
  end if;

  if kind = 'legacy.import' then
    if not private.gamification_command_has_only(p_command, array['kind', 'payload'])
       or jsonb_typeof(p_command -> 'payload') <> 'object' then
      raise exception using errcode = '22023', message = 'invalid_payload: Legacy Import Payload ist ungueltig';
    end if;
    return jsonb_build_object('kind', kind, 'payload', p_command -> 'payload');
  end if;

  if kind in ('legacy.restart', 'personal_progress.reset') then
    if not private.gamification_command_has_only(p_command, array['kind']) then
      raise exception using errcode = '22023', message = 'invalid_payload: Command darf keine Zusatzfelder enthalten';
    end if;
    return jsonb_build_object('kind', kind);
  end if;

  raise exception using errcode = '22023', message = 'invalid_payload: unbekannter Gamification Command';
end;
$$;

create or replace function private.gamification_payload_digest(p_command jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'sha256:' || encode(extensions.digest(convert_to(p_command::text, 'UTF8'), 'sha256'), 'hex');
$$;

create or replace function private.apply_gamification_projection(
  p_scope_type text,
  p_scope_id uuid,
  p_source_type text,
  p_source_completion_id uuid,
  p_evidence_id uuid,
  p_source_revision bigint,
  p_result_state text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_projection_error text;
  v_response jsonb;
  v_completed_challenges_before uuid[] := '{}'::uuid[];
  v_completed_challenges_after uuid[] := '{}'::uuid[];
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

    -- Household projections (Tasks 15.1/15.2): opaker Event-Spiegel,
    -- Wochenaggregate und Household Challenges im selben Savepoint.
    if p_scope_type = 'household' then
      perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended('gamification:projection:household:' || p_scope_id::text, 701)
      );
      select coalesce(array_agg(instance.id), '{}'::uuid[])
        into v_completed_challenges_before
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_scope_id
        and instance.state = 'completed';
      perform private.fold_gamification_household_progress(p_scope_id);
      perform private.fold_gamification_household_challenges(p_scope_id);
      select coalesce(array_agg(instance.id), '{}'::uuid[])
        into v_completed_challenges_after
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_scope_id
        and instance.state = 'completed'
        and not (instance.id = any(v_completed_challenges_before));
    end if;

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
      'projectionState', 'projection_confirmed',
      'newlyCompletedHouseholdChallengeInstanceIds',
        to_jsonb(v_completed_challenges_after)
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
$$;

create or replace function private.apply_gamification_source_command(
  p_actor_account_id uuid,
  p_operation_id uuid,
  p_command jsonb,
  p_payload_digest text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scope_type text := p_command ->> 'scopeType';
  v_scope_id uuid := private.gamification_uuid(p_command ->> 'scopeId', 'scopeId');
  v_source_type text := p_command ->> 'sourceType';
  v_source_completion_id uuid := private.gamification_uuid(p_command ->> 'sourceCompletionId', 'sourceCompletionId');
  v_action text := split_part(p_command ->> 'kind', '.', 2);
  v_occurred_at timestamptz := private.gamification_timestamptz(p_command ->> 'occurredAt', 'occurredAt');
  v_domain_day date := private.gamification_date(p_command ->> 'domainDay', 'domainDay');
  v_timezone_revision bigint := private.gamification_bigint(p_command ->> 'timezoneRevision', 'timezoneRevision');
  v_timezone_name text;
  v_effective_timezone_revision bigint;
  v_expected_domain_day date;
  v_evidence_id uuid;
  v_evidence_actor uuid;
  v_evidence_source_type text;
  v_evidence_completion_id uuid;
  v_evidence_action text;
  v_evidence_occurred_at timestamptz;
  v_evidence_domain_day date;
  v_evidence_payload jsonb;
  v_outcome_id uuid;
  v_previous_state text;
  v_previous_revision bigint;
  v_source_revision bigint;
  v_result_state text;
begin
  if v_scope_type = 'account' and v_scope_id <> p_actor_account_id then
    raise exception using errcode = '42501', message = 'gamification_scope_forbidden';
  end if;

  if v_scope_type = 'household' then
    if not exists (
      select 1
      from public.household_members as member
      where member.household_id = v_scope_id
        and member.user_id = p_actor_account_id
    ) then
      raise exception using errcode = '42501', message = 'gamification_membership_required';
    end if;
    -- Die ursprüngliche Buchung bestimmt die Teilnahme. Bei Gegenaktionen
    -- prüfen wir weiterhin Mitgliedschaft, Beleg, Urheber und Zustand.
    if not (v_source_type = 'shopping_run_completed' and v_action in ('reverse', 'restore'))
      and not exists (
      select 1
      from public.gamification_household_intervals as participation_interval
      where participation_interval.owner_account_id = p_actor_account_id
        and participation_interval.household_id = v_scope_id
        and participation_interval.started_at <= v_occurred_at
        and (
          participation_interval.ended_at is null
          or v_occurred_at < participation_interval.ended_at
        )
    ) then
      raise exception using errcode = '42501', message = 'gamification_participation_required';
    end if;

    select timezone_version.timezone_name,
           timezone_version.timezone_revision
      into v_timezone_name,
           v_effective_timezone_revision
    from public.gamification_household_timezone_versions as timezone_version
    where timezone_version.household_id = v_scope_id
      and timezone_version.effective_at <= v_occurred_at
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;

    select evidence.id,
           evidence.actor_account_id,
           evidence.source_type,
           evidence.source_completion_id,
           evidence.action,
           evidence.occurred_at,
           evidence.domain_day,
           evidence.payload
      into v_evidence_id,
           v_evidence_actor,
           v_evidence_source_type,
           v_evidence_completion_id,
           v_evidence_action,
           v_evidence_occurred_at,
           v_evidence_domain_day,
           v_evidence_payload
    from public.gamification_household_evidence as evidence
    where evidence.household_id = v_scope_id
      and evidence.operation_id = p_operation_id
    for update;
  else
    if not exists (
      select 1
      from public.gamification_personal_intervals as participation_interval
      where participation_interval.owner_account_id = p_actor_account_id
        and participation_interval.started_at <= v_occurred_at
        and (
          participation_interval.ended_at is null
          or v_occurred_at < participation_interval.ended_at
        )
    ) then
      raise exception using errcode = '42501', message = 'gamification_participation_required';
    end if;

    select timezone_version.timezone_name,
           timezone_version.timezone_revision
      into v_timezone_name,
           v_effective_timezone_revision
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = v_scope_id
      and timezone_version.effective_at <= v_occurred_at
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;

    select evidence.id,
           evidence.owner_account_id,
           evidence.source_type,
           evidence.source_completion_id,
           evidence.action,
           evidence.occurred_at,
           evidence.domain_day,
           evidence.payload
      into v_evidence_id,
           v_evidence_actor,
           v_evidence_source_type,
           v_evidence_completion_id,
           v_evidence_action,
           v_evidence_occurred_at,
           v_evidence_domain_day,
           v_evidence_payload
    from public.gamification_private_evidence as evidence
    where evidence.owner_account_id = v_scope_id
      and evidence.operation_id = p_operation_id
    for update;
  end if;

  if v_timezone_name is null then
    raise exception using errcode = '22023', message = 'gamification_timezone_revision_missing';
  end if;
  if v_effective_timezone_revision <> v_timezone_revision then
    raise exception using errcode = '22023', message = 'gamification_timezone_revision_stale';
  end if;
  v_expected_domain_day := (v_occurred_at at time zone v_timezone_name)::date;
  if v_expected_domain_day <> v_domain_day then
    raise exception using errcode = '22023', message = 'gamification_domain_day_mismatch';
  end if;
  if v_evidence_id is null then
    raise exception using errcode = '22023', message = 'gamification_evidence_required';
  end if;
  if v_evidence_actor is not null and v_evidence_actor <> p_actor_account_id then
    raise exception using errcode = '42501', message = 'gamification_evidence_owner_forbidden';
  end if;
  if v_evidence_source_type <> v_source_type
     or v_evidence_completion_id <> v_source_completion_id
     or v_evidence_action <> v_action
     or v_evidence_occurred_at <> v_occurred_at
     or v_evidence_domain_day <> v_domain_day
     or v_evidence_payload is distinct from p_command -> 'payload' then
    raise exception using errcode = '22023', message = 'gamification_evidence_mismatch';
  end if;

  select outcome.id, outcome.state, outcome.source_revision
    into v_outcome_id, v_previous_state, v_previous_revision
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = v_scope_type
    and outcome.scope_id = v_scope_id
    and outcome.source_type = v_source_type
    and outcome.source_completion_id = v_source_completion_id
  for update;

  if v_action = 'complete' then
    if v_outcome_id is not null then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    v_result_state := 'active';
  elsif v_action = 'reverse' then
    if v_outcome_id is null or v_previous_state <> 'active' then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    v_result_state := 'reversed';
  elsif v_action = 'restore' then
    if v_outcome_id is null or v_previous_state <> 'reversed' then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    v_result_state := 'active';
  else
    raise exception using errcode = '22023', message = 'gamification_invalid_source_action';
  end if;
  v_source_revision := coalesce(v_previous_revision, 0) + 1;

  -- Source state and Source Operation remain outside the projection savepoint.
  if v_outcome_id is null then
    insert into public.gamification_source_outcomes (
      scope_type,
      scope_id,
      actor_account_id,
      source_type,
      source_definition_version,
      source_completion_id,
      occurred_at,
      domain_day,
      timezone_revision,
      state,
      source_revision,
      last_operation_id,
      evidence_id
    ) values (
      v_scope_type,
      v_scope_id,
      p_actor_account_id,
      v_source_type,
      1,
      v_source_completion_id,
      v_occurred_at,
      v_domain_day,
      v_timezone_revision,
      v_result_state,
      v_source_revision,
      p_operation_id,
      v_evidence_id
    );
  else
    update public.gamification_source_outcomes as outcome
    set state = v_result_state,
        occurred_at = v_occurred_at,
        domain_day = v_domain_day,
        timezone_revision = v_timezone_revision,
        source_revision = v_source_revision,
        last_operation_id = p_operation_id,
        evidence_id = v_evidence_id,
        actor_account_id = p_actor_account_id
    where outcome.id = v_outcome_id;
  end if;

  insert into public.gamification_source_operations (
    actor_account_id,
    operation_id,
    scope_type,
    scope_id,
    source_type,
    source_definition_version,
    source_completion_id,
    action,
    occurred_at,
    domain_day,
    payload_digest,
    source_revision,
    result_state
  ) values (
    p_actor_account_id,
    p_operation_id,
    v_scope_type,
    v_scope_id,
    v_source_type,
    1,
    v_source_completion_id,
    v_action,
    v_occurred_at,
    v_domain_day,
    p_payload_digest,
    v_source_revision,
    v_result_state
  );

  return private.apply_gamification_projection(
    v_scope_type,
    v_scope_id,
    v_source_type,
    v_source_completion_id,
    v_evidence_id,
    v_source_revision,
    v_result_state
  );
end;
$$;

create or replace function public.apply_gamification_command(
  p_operation_id uuid,
  p_command jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

-- Reconciliation processes stored Evidence and never replays the Source action.
create or replace function public.reconcile_gamification_projection(p_evidence_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scope_type text;
  v_scope_id uuid;
  v_actor_account_id uuid;
  v_operation_id uuid;
  v_source_type text;
  v_source_completion_id uuid;
  v_projection_state text;
  v_source_revision bigint;
  v_result_state text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_projection_result jsonb;
  v_lock_key text;
begin
  if (select auth.uid()) is null and coalesce((select auth.role()), '') <> 'service_role' then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;

  -- Read without a row lock first. This establishes the common lock key before
  -- the evidence row is locked, matching apply_gamification_command ordering.
  select 'household', evidence.household_id, evidence.actor_account_id,
         evidence.operation_id, evidence.source_type, evidence.source_completion_id,
         evidence.projection_state
    into v_scope_type, v_scope_id, v_actor_account_id, v_operation_id,
         v_source_type, v_source_completion_id, v_projection_state
  from public.gamification_household_evidence as evidence
  where evidence.id = p_evidence_id;

  if not found then
    select 'account', evidence.owner_account_id, evidence.owner_account_id,
           evidence.operation_id, evidence.source_type, evidence.source_completion_id,
           evidence.projection_state
      into v_scope_type, v_scope_id, v_actor_account_id, v_operation_id,
           v_source_type, v_source_completion_id, v_projection_state
    from public.gamification_private_evidence as evidence
    where evidence.id = p_evidence_id;
  end if;

  if not found or v_projection_state is null then
    raise exception using errcode = '02000', message = 'gamification_evidence_not_found';
  end if;
  if (select auth.uid()) is not null and v_actor_account_id <> (select auth.uid()) then
    raise exception using errcode = '42501', message = 'gamification_evidence_owner_forbidden';
  end if;
  if v_projection_state <> 'projection_pending' then
    return jsonb_build_object('projectionState', v_projection_state);
  end if;

  v_lock_key := 'gamification:source:' || v_scope_type || ':' || v_scope_id::text || ':'
    || v_source_type || ':' || v_source_completion_id::text;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));

  -- Re-read after the logical-source lock and lock the Evidence row itself.
  if v_scope_type = 'household' then
    select evidence.projection_state
      into v_projection_state
    from public.gamification_household_evidence as evidence
    where evidence.id = p_evidence_id
    for update;
  else
    select evidence.projection_state
      into v_projection_state
    from public.gamification_private_evidence as evidence
    where evidence.id = p_evidence_id
    for update;
  end if;
  if v_projection_state <> 'projection_pending' then
    return jsonb_build_object('projectionState', v_projection_state);
  end if;

  select results.result_code, results.result_payload
    into v_stored_result_code, v_stored_response
  from public.gamification_command_results as results
  where results.actor_account_id = v_actor_account_id
    and results.operation_id = v_operation_id
  for update;
  if v_stored_result_code is not null and v_stored_result_code <> 'projection_pending' then
    return v_stored_response;
  end if;

  select outcome.source_revision, outcome.state
    into v_source_revision, v_result_state
  from public.gamification_source_outcomes as outcome
  where outcome.evidence_id = p_evidence_id
    and outcome.scope_type = v_scope_type
    and outcome.scope_id = v_scope_id
    and outcome.source_type = v_source_type
    and outcome.source_completion_id = v_source_completion_id
  for update;
  if not found then
    raise exception using errcode = '02000', message = 'gamification_source_outcome_not_found';
  end if;

  v_projection_result := private.apply_gamification_projection(
    v_scope_type,
    v_scope_id,
    v_source_type,
    v_source_completion_id,
    p_evidence_id,
    v_source_revision,
    v_result_state
  );

  if v_projection_result ->> 'resultCode' = 'accepted'
     and v_stored_result_code = 'projection_pending' then
    update public.gamification_command_results as results
    set result_code = 'accepted',
        result_payload = v_projection_result -> 'response'
    where results.actor_account_id = v_actor_account_id
      and results.operation_id = v_operation_id;
  end if;

  return v_projection_result -> 'response';
end;
$$;

revoke all on function public.apply_gamification_command(uuid, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.apply_gamification_command(uuid, jsonb)
  to authenticated, service_role;
revoke all on function public.reconcile_gamification_projection(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.reconcile_gamification_projection(uuid)
  to service_role;
revoke execute on function private.gamification_uuid(text, text)
  from public, anon, authenticated, service_role;
revoke execute on function private.gamification_timestamptz(text, text)
  from public, anon, authenticated, service_role;
revoke execute on function private.gamification_date(text, text)
  from public, anon, authenticated, service_role;
revoke execute on function private.gamification_bigint(text, text)
  from public, anon, authenticated, service_role;
revoke execute on function private.gamification_command_has_only(jsonb, text[])
  from public, anon, authenticated, service_role;
revoke execute on function private.normalize_gamification_command(jsonb)
  from public, anon, authenticated, service_role;
revoke execute on function private.gamification_payload_digest(jsonb)
  from public, anon, authenticated, service_role;
revoke execute on function private.apply_gamification_source_command(uuid, uuid, jsonb, text)
  from public, anon, authenticated, service_role;
revoke execute on function private.guard_gamification_evidence_revision()
  from public, anon, authenticated, service_role;
revoke execute on function private.apply_gamification_projection(text, uuid, text, uuid, uuid, bigint, text)
  from public, anon, authenticated, service_role;
revoke execute on function private.guard_gamification_command_result_revision()
  from public, anon, authenticated, service_role;
