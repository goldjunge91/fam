-- Desired declarative state for Task 8.1. Do not hand-edit migrations.
--
-- fam-huka owns only global Gamification definitions, immutable seed contracts,
-- general Safe-Pull surfaces, RLS, and least client privileges.
-- Source, command, participation, projection, challenge, lifecycle, and sync
-- tables belong to their named owner tasks and are deliberately absent here.

create or replace function private.prevent_gamification_definition_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception using
    errcode = '55000',
    message = 'Versionierte Gamification-Definitionen sind unveraenderlich';
end;
$$;

-- -------------------------------------------------------- Source contracts
create table if not exists public.gamification_source_definitions (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in (
    'cooking_session_completed',
    'shopping_run_completed',
    'meal_plan_completed',
    'inventory_consumed',
    'inventory_wasted',
    'recipe_contributed',
    'private_meal_log_saved'
  )),
  scope_type text not null check (scope_type in ('household', 'account')),
  version integer not null check (version > 0),
  completion_id_kind text not null check (completion_id_kind in ('client_uuid', 'server_uuid')),
  effective_at timestamptz not null default 'epoch'::timestamptz,
  created_at timestamptz not null default now(),
  sync_revision bigint not null default 1 check (sync_revision > 0),
  constraint gamification_source_definitions_scope_contract
    check (
      (source_type = 'private_meal_log_saved' and scope_type = 'account')
      or (source_type <> 'private_meal_log_saved' and scope_type = 'household')
    ),
  constraint gamification_source_definitions_source_version_unique
    unique (source_type, version)
);

-- -------------------------------------------------------------- XP rules
create table if not exists public.gamification_xp_rules (
  id uuid primary key default gen_random_uuid(),
  rule_id text not null check (length(trim(rule_id)) between 1 and 120),
  rule_version integer not null check (rule_version > 0),
  awarded_xp integer not null check (awarded_xp >= 0),
  allowed_source_types text[] not null,
  effective_at timestamptz not null default 'epoch'::timestamptz,
  created_at timestamptz not null default now(),
  sync_revision bigint not null default 1 check (sync_revision > 0),
  constraint gamification_xp_rules_source_types_check
    check (
      cardinality(allowed_source_types) > 0
      and allowed_source_types <@ ARRAY[
        'cooking_session_completed',
        'shopping_run_completed',
        'meal_plan_completed',
        'inventory_consumed',
        'inventory_wasted',
        'recipe_contributed',
        'private_meal_log_saved'
      ]::text[]
    ),
  constraint gamification_xp_rules_rule_version_unique
    unique (rule_id, rule_version)
);

-- ------------------------------------------------------ Achievement rules
create table if not exists public.gamification_achievement_definitions (
  id uuid primary key default gen_random_uuid(),
  definition_id text not null check (length(trim(definition_id)) between 1 and 120),
  definition_version integer not null check (definition_version > 0),
  threshold integer not null check (threshold > 0),
  unit text not null check (unit in (
    'active_outcomes',
    'active_personal_contributions',
    'active_meal_logs'
  )),
  allowed_source_types text[] not null,
  effective_at timestamptz not null default 'epoch'::timestamptz,
  created_at timestamptz not null default now(),
  sync_revision bigint not null default 1 check (sync_revision > 0),
  constraint gamification_achievement_definitions_source_types_check
    check (
      cardinality(allowed_source_types) > 0
      and allowed_source_types <@ ARRAY[
        'cooking_session_completed',
        'shopping_run_completed',
        'meal_plan_completed',
        'inventory_consumed',
        'inventory_wasted',
        'recipe_contributed',
        'private_meal_log_saved'
      ]::text[]
    ),
  constraint gamification_achievement_definitions_version_unique
    unique (definition_id, definition_version)
);

-- ----------------------------------------------- Private challenge rules
create table if not exists public.gamification_private_challenge_definitions (
  id uuid primary key default gen_random_uuid(),
  definition_id text not null check (length(trim(definition_id)) between 1 and 120),
  definition_version integer not null check (definition_version > 0),
  allowed_source_types text[] not null,
  target integer not null check (target > 0),
  unit text not null check (unit in (
    'active_outcomes',
    'active_personal_contributions',
    'active_meal_logs'
  )),
  start_at timestamptz not null default 'epoch'::timestamptz,
  end_at timestamptz not null default 'infinity'::timestamptz,
  timezone_basis text not null default 'account'
    check (timezone_basis = 'account'),
  rule_payload jsonb not null default '{}'::jsonb
    check (jsonb_typeof(rule_payload) = 'object'),
  effective_at timestamptz not null default 'epoch'::timestamptz,
  created_at timestamptz not null default now(),
  sync_revision bigint not null default 1 check (sync_revision > 0),
  constraint gamification_private_challenge_definitions_source_types_check
    check (
      cardinality(allowed_source_types) > 0
      and allowed_source_types <@ ARRAY[
        'cooking_session_completed',
        'shopping_run_completed',
        'meal_plan_completed',
        'inventory_consumed',
        'inventory_wasted',
        'recipe_contributed',
        'private_meal_log_saved'
      ]::text[]
    ),
  constraint gamification_private_challenge_definitions_window_check
    check (end_at > start_at),
  constraint gamification_private_challenge_definitions_version_unique
    unique (definition_id, definition_version)
);

-- ---------------------------------------------- Household challenge rules
create table if not exists public.gamification_household_challenge_definitions (
  id uuid primary key default gen_random_uuid(),
  definition_id text not null check (length(trim(definition_id)) between 1 and 120),
  definition_version integer not null check (definition_version > 0),
  allowed_source_types text[] not null,
  target integer not null check (target > 0),
  unit text not null check (unit in ('active_outcomes', 'active_household_days')),
  start_at timestamptz not null default 'epoch'::timestamptz,
  end_at timestamptz not null default 'infinity'::timestamptz,
  timezone_basis text not null default 'household'
    check (timezone_basis = 'household'),
  rule_payload jsonb not null default '{}'::jsonb
    check (jsonb_typeof(rule_payload) = 'object'),
  effective_at timestamptz not null default 'epoch'::timestamptz,
  created_at timestamptz not null default now(),
  sync_revision bigint not null default 1 check (sync_revision > 0),
  constraint gamification_household_challenge_definitions_source_types_check
    check (
      cardinality(allowed_source_types) > 0
      and allowed_source_types <@ ARRAY[
        'cooking_session_completed',
        'shopping_run_completed',
        'meal_plan_completed',
        'inventory_consumed',
        'inventory_wasted',
        'recipe_contributed'
      ]::text[]
    ),
  constraint gamification_household_challenge_definitions_window_check
    check (end_at > start_at),
  constraint gamification_household_challenge_definitions_version_unique
    unique (definition_id, definition_version)
);

-- Definitions are append-only. A new rule or definition requires a new version.
create or replace trigger gamification_source_definitions_immutable
  before update or delete on public.gamification_source_definitions
  for each row execute function private.prevent_gamification_definition_mutation();
create or replace trigger gamification_xp_rules_immutable
  before update or delete on public.gamification_xp_rules
  for each row execute function private.prevent_gamification_definition_mutation();
create or replace trigger gamification_achievement_definitions_immutable
  before update or delete on public.gamification_achievement_definitions
  for each row execute function private.prevent_gamification_definition_mutation();
create or replace trigger gamification_private_challenge_definitions_immutable
  before update or delete on public.gamification_private_challenge_definitions
  for each row execute function private.prevent_gamification_definition_mutation();
create or replace trigger gamification_household_challenge_definitions_immutable
  before update or delete on public.gamification_household_challenge_definitions
  for each row execute function private.prevent_gamification_definition_mutation();

-- --------------------------------------------------------- General pulls
-- These views expose only global, versioned definition data. They do not
-- create ownership of source, command, participation, projection, challenge
-- instance, lifecycle, or sync tables owned by later tasks.
create or replace view public.gamification_source_definitions_v
with (security_invoker = true)
as
select
  definition.id,
  definition.source_type,
  definition.scope_type,
  definition.version,
  definition.completion_id_kind,
  definition.effective_at,
  definition.sync_revision
from public.gamification_source_definitions as definition;

create or replace view public.gamification_xp_rules_v
with (security_invoker = true)
as
select
  rule.id,
  rule.rule_id,
  rule.rule_version,
  rule.awarded_xp,
  rule.allowed_source_types,
  rule.effective_at,
  rule.sync_revision
from public.gamification_xp_rules as rule;

create or replace view public.gamification_achievement_definitions_v
with (security_invoker = true)
as
select
  definition.id,
  definition.definition_id,
  definition.definition_version,
  definition.threshold,
  definition.unit,
  definition.allowed_source_types,
  definition.effective_at,
  definition.sync_revision
from public.gamification_achievement_definitions as definition;

create or replace view public.gamification_private_challenge_definitions_v
with (security_invoker = true)
as
select
  definition.id,
  definition.definition_id,
  definition.definition_version,
  definition.allowed_source_types,
  definition.target,
  definition.unit,
  definition.start_at,
  definition.end_at,
  definition.timezone_basis,
  definition.rule_payload,
  definition.effective_at,
  definition.sync_revision
from public.gamification_private_challenge_definitions as definition;

create or replace view public.gamification_household_challenge_definitions_v
with (security_invoker = true)
as
select
  definition.id,
  definition.definition_id,
  definition.definition_version,
  definition.allowed_source_types,
  definition.target,
  definition.unit,
  definition.start_at,
  definition.end_at,
  definition.timezone_basis,
  definition.rule_payload,
  definition.effective_at,
  definition.sync_revision
from public.gamification_household_challenge_definitions as definition;

comment on table public.gamification_source_definitions is
  'Versionierte Source-Vertraege. Neue Versionen werden eingefuegt; vorhandene Zeilen bleiben unveraenderlich.';
comment on table public.gamification_xp_rules is
  'Versionierte XP-Regeln ohne direkte Client-Schreibrechte.';
comment on table public.gamification_achievement_definitions is
  'Versionierte Achievement-Regeln ohne direkte Client-Schreibrechte.';
comment on table public.gamification_private_challenge_definitions is
  'Allgemeine Regeln fuer private Challenges; Instanzen gehoeren einem spaeteren Owner.';
comment on table public.gamification_household_challenge_definitions is
  'Allgemeine Regeln fuer Household Challenges; Instanzen gehoeren einem spaeteren Owner.';

-- -------------------------------------------------------------- Definition RLS
alter table public.gamification_source_definitions enable row level security;
alter table public.gamification_xp_rules enable row level security;
alter table public.gamification_achievement_definitions enable row level security;
alter table public.gamification_private_challenge_definitions enable row level security;
alter table public.gamification_household_challenge_definitions enable row level security;

create policy gamification_source_definitions_read
  on public.gamification_source_definitions
  for select to authenticated using (true);
create policy gamification_xp_rules_read
  on public.gamification_xp_rules
  for select to authenticated using (true);
create policy gamification_achievement_definitions_read
  on public.gamification_achievement_definitions
  for select to authenticated using (true);
create policy gamification_private_challenge_definitions_read
  on public.gamification_private_challenge_definitions
  for select to authenticated using (true);
create policy gamification_household_challenge_definitions_read
  on public.gamification_household_challenge_definitions
  for select to authenticated using (true);
