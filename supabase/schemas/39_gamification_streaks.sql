-- Task 14.1 owns the personal day-fold: Personal Active Days, Protection
-- Days and the Personal Streak projection (Design 10, Requirements 14 und
-- 20). The fold recomputes deterministically from confirmed outcomes,
-- contributions, participation intervals, the Legacy snapshot and the
-- effective account timezone; a second run with the same inputs changes no
-- row and bumps no revision (Requirement 20.16).

-- Personal Active Days: hoechstens ein Account-Tag je aktivem eigenem Tag.
create table if not exists public.gamification_personal_active_days (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  domain_day date not null,
  state text not null,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_personal_active_days_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_personal_active_days_day_unique
    unique (owner_account_id, domain_day),
  constraint gamification_personal_active_days_state_check
    check (state in ('active', 'inactive')),
  constraint gamification_personal_active_days_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_personal_active_days_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_personal_active_days enable row level security;
revoke all on table public.gamification_personal_active_days
  from public, anon, authenticated, service_role;
create policy gamification_personal_active_days_own_read
  on public.gamification_personal_active_days
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_personal_active_days to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_personal_active_days to service_role;

create index if not exists gamification_personal_active_days_cursor_idx
  on public.gamification_personal_active_days (owner_account_id, projection_revision, id);

-- Protection Days: vergebene Schutz-Tage fuer verpasste Account-Tage.
create table if not exists public.gamification_protection_days (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  domain_day date not null,
  state text not null,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_protection_days_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_protection_days_day_unique
    unique (owner_account_id, domain_day),
  constraint gamification_protection_days_state_check
    check (state in ('protected', 'released')),
  constraint gamification_protection_days_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_protection_days_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_protection_days enable row level security;
revoke all on table public.gamification_protection_days
  from public, anon, authenticated, service_role;
create policy gamification_protection_days_own_read
  on public.gamification_protection_days
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_protection_days to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_protection_days to service_role;

create index if not exists gamification_protection_days_cursor_idx
  on public.gamification_protection_days (owner_account_id, projection_revision, id);

-- Protection grants are earned from household weeks or personal streak milestones.
create table if not exists public.gamification_protection_grants (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  household_id uuid,
  source_type text not null,
  source_key text not null,
  source_date date,
  state text not null default 'active',
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_protection_grants_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_protection_grants_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_protection_grants_source_type_check
    check (source_type in ('streak_milestone', 'perfect_household_weeks', 'legacy_protection')),
  constraint gamification_protection_grants_state_check
    check (state in ('active', 'revoked')),
  constraint gamification_protection_grants_source_unique
    unique (owner_account_id, source_type, source_key),
  constraint gamification_protection_grants_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_protection_grants_sync_revision_check
    check (sync_revision > 0),
  constraint gamification_protection_grants_source_shape_check
    check (
      (source_type = 'streak_milestone' and household_id is null and source_date is null)
      or (source_type = 'perfect_household_weeks' and household_id is not null and source_date is not null)
      or (source_type = 'legacy_protection' and household_id is null and source_date is not null)
    )
);

alter table public.gamification_protection_grants enable row level security;
revoke all on table public.gamification_protection_grants
  from public, anon, authenticated, service_role;
create policy gamification_protection_grants_own_read
  on public.gamification_protection_grants
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_protection_grants to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_protection_grants to service_role;

create index if not exists gamification_protection_grants_cursor_idx
  on public.gamification_protection_grants (owner_account_id, projection_revision, id);

-- Run the legacy protection backfill once per account. Without this marker,
-- every streak fold would turn newly protected days into additional grants.
create table if not exists private.gamification_protection_grant_backfills (
  owner_account_id uuid primary key references public.profiles (id) on delete cascade
);

alter table private.gamification_protection_grant_backfills enable row level security;
drop policy if exists gamification_protection_grant_backfills_deny
  on private.gamification_protection_grant_backfills;
create policy gamification_protection_grant_backfills_deny
  on private.gamification_protection_grant_backfills
  for all
  using (false)
  with check (false);
revoke all on table private.gamification_protection_grant_backfills
  from public, anon, authenticated, service_role;

create or replace function private.grant_gamification_protection_day(
  p_owner_account_id uuid,
  p_source_type text,
  p_source_key text,
  p_household_id uuid default null,
  p_source_date date default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_grants integer;
  v_used integer;
begin
  if p_owner_account_id is null or p_source_type is null or p_source_key is null then
    raise exception using errcode = '22023', message = 'gamification_protection_grant_input_required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification-protection:' || p_owner_account_id::text, 0)
  );

  if exists (
    select 1
    from public.gamification_protection_grants as grant_row
    where grant_row.owner_account_id = p_owner_account_id
      and grant_row.source_type = p_source_type
      and grant_row.source_key = p_source_key
  ) then
    return false;
  end if;

  select count(*)::integer into v_grants
  from public.gamification_protection_grants as grant_row
  where grant_row.owner_account_id = p_owner_account_id
    and grant_row.state = 'active';

  select count(*)::integer into v_used
  from public.gamification_protection_days as protection_day
  where protection_day.owner_account_id = p_owner_account_id
    and protection_day.state = 'protected';

  if v_grants - v_used >= 5 then
    return false;
  end if;

  insert into public.gamification_protection_grants (
    owner_account_id, household_id, source_type, source_key, source_date, state
  ) values (
    p_owner_account_id, p_household_id, p_source_type, p_source_key, p_source_date, 'active'
  );
  return true;
end;
$$;

revoke all on function private.grant_gamification_protection_day(uuid, text, text, uuid, date)
  from public, anon, authenticated, service_role;

create or replace function private.backfill_gamification_protection_grants(
  p_owner_account_id uuid,
  p_timezone_name text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_owner_account_id is null then
    return;
  end if;

  insert into private.gamification_protection_grant_backfills (owner_account_id)
  values (p_owner_account_id)
  on conflict (owner_account_id) do nothing;

  if not found then
    return;
  end if;

  insert into public.gamification_protection_grants (
    owner_account_id, source_type, source_key, source_date, state, created_at
  )
  select protection_day.owner_account_id, 'legacy_protection', protection_day.domain_day::text,
         protection_day.domain_day, 'active',
         protection_day.domain_day::timestamp at time zone p_timezone_name
  from public.gamification_protection_days as protection_day
  where protection_day.owner_account_id = p_owner_account_id
    and protection_day.state = 'protected'
  on conflict (owner_account_id, source_type, source_key) do nothing;
end;
$$;

revoke all on function private.backfill_gamification_protection_grants(uuid, text)
  from public, anon, authenticated, service_role;

-- Personal Streaks: eine Current-Zeile je Account.
create table if not exists public.gamification_personal_streaks (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  current_streak integer not null default 0,
  best_streak integer not null default 0,
  fold_revision bigint not null default 1,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_personal_streaks_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_personal_streaks_account_unique
    unique (owner_account_id),
  constraint gamification_personal_streaks_current_check
    check (current_streak >= 0),
  constraint gamification_personal_streaks_best_check
    check (best_streak >= 0),
  constraint gamification_personal_streaks_fold_revision_check
    check (fold_revision >= 0),
  constraint gamification_personal_streaks_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_personal_streaks_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_personal_streaks enable row level security;
revoke all on table public.gamification_personal_streaks
  from public, anon, authenticated, service_role;
create policy gamification_personal_streaks_own_read
  on public.gamification_personal_streaks
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_personal_streaks to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_personal_streaks to service_role;

-- Legacy Migrations: eine Migration Decision je Account (append-only).
-- Der Fold liest den Snapshot als Kontinuitaets-Anker; Task 16.1 besitzt
-- Parser und Decision-Command.
create table if not exists public.gamification_legacy_migrations (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  decision text not null,
  legacy_count integer,
  legacy_best integer,
  legacy_last_date date,
  decided_at timestamptz not null default now(),
  sync_revision bigint not null default 1,
  constraint gamification_legacy_migrations_owner_account_id_fkey
    foreign key (owner_account_id) references public.profiles(id) on delete cascade,
  constraint gamification_legacy_migrations_account_unique
    unique (owner_account_id),
  constraint gamification_legacy_migrations_decision_check
    check (decision in ('import', 'restart')),
  constraint gamification_legacy_migrations_count_check
    check (legacy_count is null or legacy_count >= 0),
  constraint gamification_legacy_migrations_best_check
    check (legacy_best is null or legacy_best >= 0),
  constraint gamification_legacy_migrations_snapshot_check
    check (
      (decision = 'restart' and legacy_count is null and legacy_best is null and legacy_last_date is null)
      or (decision = 'import' and legacy_count is not null and legacy_best is not null
          and legacy_count <= legacy_best
          and (legacy_count > 0) = (legacy_last_date is not null))
    ),
  constraint gamification_legacy_migrations_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_legacy_migrations enable row level security;
revoke all on table public.gamification_legacy_migrations
  from public, anon, authenticated, service_role;
create policy gamification_legacy_migrations_own_read
  on public.gamification_legacy_migrations
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
grant select on table public.gamification_legacy_migrations to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_legacy_migrations to service_role;

-- Chronologischer Tages-Fold (Design 10.1 und 10.2): deduplizierte Active
-- Days, Current/Best Streak und Protection unter den wirksamen
-- Zeitzone-Versionen. Protection erhaelt eine Folge und erhoeht nichts;
-- Tage ausserhalb bestaetigter Intervalle beenden den Lauf ohne Verbrauch.
create or replace function private.fold_gamification_personal_streak(
  p_actor uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tz text;
  v_today date;
  v_reset_boundary date;
  v_legacy record;
  v_legacy_anchor boolean := false;
  v_legacy_seeded boolean := false;
  v_interval record;
  v_start_day date;
  v_end_day date;
  v_day date;
  v_covered boolean;
  v_gap integer;
  v_run integer;
  v_current integer := 0;
  v_best integer := 0;
  v_active_days date[] := '{}';
  v_protected_days date[] := '{}';
  v_earned_credits integer;
  v_protection_credits integer := 0;
begin
  -- Wirksame Account-Zeitzone (letzte Version); ohne Zeitzone keine Tage.
  select timezone_version.timezone_name into v_tz
  from public.gamification_account_timezone_versions as timezone_version
  where timezone_version.owner_account_id = p_actor
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  if v_tz is null then
    return;
  end if;
  v_today := (now() at time zone v_tz)::date;
  perform private.backfill_gamification_protection_grants(p_actor, v_tz);

  -- Reset-Grenze (Design 17.3): nur Evidence nach der Grenze zaehlt.
  select (participation.effective_at at time zone v_tz)::date into v_reset_boundary
  from public.gamification_personal_participation as participation
  where participation.owner_account_id = p_actor
    and participation.personal_reset_revision > 0;

  -- Legacy-Kontinuitaets-Anker (Requirements 14.28-14.33): nur ein
  -- bestaetigter Snapshot mit Anker auf den heutigen oder gestrigen Tag.
  select migration.legacy_count, migration.legacy_best, migration.legacy_last_date
    into v_legacy
  from public.gamification_legacy_migrations as migration
  where migration.owner_account_id = p_actor
    and migration.decision = 'import'
    and migration.legacy_count > 0
    and migration.legacy_last_date is not null
    and migration.legacy_last_date >= v_today - 1
    and (v_reset_boundary is null or migration.legacy_last_date >= v_reset_boundary);
  if found then
    v_legacy_anchor := true;
    v_best := v_legacy.legacy_best;
  end if;

  -- Jeder bestaetigte Intervall bildet einen eigenen Lauf: Opt-out beendet
  -- den Lauf ohne Protection-Verbrauch (Req. 14.25), Re-enable startet bei
  -- null (Req. 14.26) und Best bleibt ueber alle Laeufe erhalten.
  for v_interval in
    select personal_interval.started_at, personal_interval.ended_at
    from public.gamification_personal_intervals as personal_interval
    where personal_interval.owner_account_id = p_actor
    order by personal_interval.start_revision
  loop
    v_start_day := (v_interval.started_at at time zone v_tz)::date;
    v_end_day := least(
      coalesce((v_interval.ended_at at time zone v_tz)::date, v_today),
      v_today
    );
    v_run := 0;
    v_gap := 0;

    for v_day in
      select generate_series(v_start_day, v_end_day, interval '1 day')::date
    loop
      if v_reset_boundary is not null and v_day < v_reset_boundary then
        continue;
      end if;

      -- Ein aktiver Account-Tag: mindestens ein aktives eigenes Outcome,
      -- an den Intervallkanten mit Zeitkante statt Tageskante.
      select exists (
        select 1
        from public.gamification_source_outcomes as outcome
        where outcome.scope_type = 'account'
          and outcome.scope_id = p_actor
          and outcome.state = 'active'
          and outcome.domain_day = v_day
          and (v_day > v_start_day or outcome.occurred_at >= v_interval.started_at)
          and (
            v_interval.ended_at is null
            or v_day < v_end_day
            or outcome.occurred_at < v_interval.ended_at
          )
      ) or exists (
        select 1
        from public.gamification_personal_contributions as contribution
        join public.gamification_source_outcomes as outcome
          on outcome.id = contribution.outcome_id
        where contribution.owner_account_id = p_actor
          and contribution.state = 'active'
          and outcome.state = 'active'
          and outcome.domain_day = v_day
          and (v_day > v_start_day or outcome.occurred_at >= v_interval.started_at)
          and (
            v_interval.ended_at is null
            or v_day < v_end_day
            or outcome.occurred_at < v_interval.ended_at
          )
      ) into v_covered;

      -- Der Legacy-Ankertag bleibt ein aktiver Tag, wird aber nicht erneut
      -- gezaehlt oder geschuetzt (Req. 14.29-14.31).
      if v_legacy_anchor and v_day = v_legacy.legacy_last_date then
        if v_covered and not (v_day = any(v_active_days)) then
          v_active_days := v_active_days || v_day;
        end if;
        if not v_legacy_seeded then
          v_run := v_legacy.legacy_count;
          v_legacy_seeded := true;
        end if;
        continue;
      end if;

      if v_covered then
        if not (v_day = any(v_active_days)) then
          v_active_days := v_active_days || v_day;
        end if;
        v_run := v_run + 1;
        v_gap := 0;
        v_best := greatest(v_best, v_run);
      elsif v_day < v_today then
        -- Nur vollstaendig abgelaufene Tage sind Missed Days (Req. 14.11).
        v_gap := v_gap + 1;
        select count(*)::integer into v_earned_credits
        from public.gamification_protection_grants as grant_row
        where grant_row.owner_account_id = p_actor
          and grant_row.state = 'active'
          and grant_row.created_at < ((v_day + 1)::timestamp at time zone v_tz);
        v_protection_credits := least(
          5,
          greatest(0, v_earned_credits - coalesce(array_length(v_protected_days, 1), 0))
        );
        if v_run > 0 and v_gap <= 2 and v_protection_credits > 0 then
          -- Protection erhaelt die Folge, ohne sie zu erhoehen.
          v_protected_days := v_protected_days || v_day;
          v_protection_credits := v_protection_credits - 1;
        else
          v_run := 0;
          v_gap := 0;
        end if;
      end if;
    end loop;

    -- Nur der Lauf des offenen Intervalls ist der Current Streak.
    if v_interval.ended_at is null then
      v_current := v_run;
    end if;
  end loop;

  -- Active Days schreiben (Status statt Tombstone, Revision nur bei Wechsel).
  update public.gamification_personal_active_days as active_day
  set state = 'inactive',
      projection_revision = active_day.projection_revision + 1,
      updated_at = now()
  where active_day.owner_account_id = p_actor
    and active_day.state = 'active'
    and not (active_day.domain_day = any(v_active_days));

  insert into public.gamification_personal_active_days (
    owner_account_id, domain_day, state, projection_revision
  )
  select p_actor, day, 'active', 1
  from unnest(v_active_days) as day
  on conflict (owner_account_id, domain_day) do update
    set state = 'active',
        projection_revision = case
          when public.gamification_personal_active_days.state is distinct from 'active'
            then public.gamification_personal_active_days.projection_revision + 1
          else public.gamification_personal_active_days.projection_revision
        end,
        updated_at = now();

  -- Protection Days schreiben.
  update public.gamification_protection_days as protection_day
  set state = 'released',
      projection_revision = protection_day.projection_revision + 1,
      updated_at = now()
  where protection_day.owner_account_id = p_actor
    and protection_day.state = 'protected'
    and not (protection_day.domain_day = any(v_protected_days));

  insert into public.gamification_protection_days (
    owner_account_id, domain_day, state, projection_revision
  )
  select p_actor, day, 'protected', 1
  from unnest(v_protected_days) as day
  on conflict (owner_account_id, domain_day) do update
    set state = 'protected',
        projection_revision = case
          when public.gamification_protection_days.state is distinct from 'protected'
            then public.gamification_protection_days.projection_revision + 1
          else public.gamification_protection_days.projection_revision
        end,
        updated_at = now();

  -- Streak-Projektion schreiben.
  insert into public.gamification_personal_streaks (
    owner_account_id, current_streak, best_streak, fold_revision, projection_revision
  ) values (p_actor, v_current, v_best, 1, 1)
  on conflict (owner_account_id) do update
    set current_streak = excluded.current_streak,
        best_streak = excluded.best_streak,
        fold_revision = case
          when (public.gamification_personal_streaks.current_streak,
                public.gamification_personal_streaks.best_streak)
               is distinct from (excluded.current_streak, excluded.best_streak)
            then public.gamification_personal_streaks.fold_revision + 1
          else public.gamification_personal_streaks.fold_revision
        end,
        projection_revision = case
          when (public.gamification_personal_streaks.current_streak,
                public.gamification_personal_streaks.best_streak)
               is distinct from (excluded.current_streak, excluded.best_streak)
            then public.gamification_personal_streaks.projection_revision + 1
          else public.gamification_personal_streaks.projection_revision
        end,
        updated_at = now();

  if v_best >= 30 then
    perform private.grant_gamification_protection_day(p_actor, 'streak_milestone', '30');
  end if;
  if v_best >= 60 then
    perform private.grant_gamification_protection_day(p_actor, 'streak_milestone', '60');
  end if;
  if v_best >= 100 then
    perform private.grant_gamification_protection_day(p_actor, 'streak_milestone', '100');
  end if;
end;
$$;

revoke all on function private.fold_gamification_personal_streak(uuid)
  from public, anon, authenticated, service_role;
