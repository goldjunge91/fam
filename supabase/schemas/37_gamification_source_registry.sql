-- Shared Source Outcome registry owned by fam-fzdc.
-- Source schemas own durable evidence. This table stores the generic current
-- outcome state that the shared command and sync boundaries consume.

create table if not exists public.gamification_source_outcomes (
  id uuid primary key default gen_random_uuid(),
  scope_type text not null,
  scope_id uuid not null,
  actor_account_id uuid references public.profiles(id) on delete set null,
  source_type text not null,
  source_definition_version integer not null,
  source_completion_id uuid not null,
  logical_source_key text generated always as (
    scope_type || ':' || scope_id::text || ':' || source_type || ':' || source_completion_id::text
  ) stored,
  occurred_at timestamptz not null,
  domain_day date not null,
  timezone_revision bigint not null,
  state text not null,
  source_revision bigint not null,
  last_operation_id uuid not null,
  evidence_id uuid,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_source_outcomes_generated_key_unique
    unique (logical_source_key),
  constraint gamification_source_outcomes_logical_key_unique
    unique (scope_type, scope_id, source_type, source_completion_id),
  constraint gamification_source_outcomes_private_actor_check
    check (
      scope_type <> 'account'
      or actor_account_id is null
      or actor_account_id = scope_id
    ),
  constraint gamification_source_outcomes_scope_contract
    check (
      (source_type = 'private_meal_log_saved' and scope_type = 'account')
      or (source_type <> 'private_meal_log_saved' and scope_type = 'household')
    ),
  constraint gamification_source_outcomes_scope_type_check
    check (scope_type in ('household', 'account')),
  constraint gamification_source_outcomes_source_definition_fk
    foreign key (source_type, source_definition_version)
    references public.gamification_source_definitions(source_type, version),
  constraint gamification_source_outcomes_source_definition_version_check
    check (source_definition_version > 0),
  constraint gamification_source_outcomes_source_revision_check
    check (source_revision > 0),
  constraint gamification_source_outcomes_state_check
    check (state in ('active', 'reversed')),
  constraint gamification_source_outcomes_sync_revision_check
    check (sync_revision > 0),
  constraint gamification_source_outcomes_timezone_revision_check
    check (timezone_revision > 0)
);

alter table public.gamification_source_outcomes enable row level security;
revoke all on table public.gamification_source_outcomes
  from public, anon, authenticated, service_role;

-- Raw household outcomes stay server-only. An account may read only its own
-- private outcome projection while the later Safe-Pull surface is pending.
create policy gamification_source_outcomes_private_read
  on public.gamification_source_outcomes
  for select to authenticated
  using (
    scope_type = 'account'
    and scope_id = (select auth.uid())
  );

grant select (
  id,
  scope_type,
  scope_id,
  source_type,
  source_definition_version,
  source_completion_id,
  logical_source_key,
  occurred_at,
  domain_day,
  timezone_revision,
  state,
  source_revision,
  sync_revision,
  created_at,
  updated_at
) on public.gamification_source_outcomes to authenticated;
grant delete, insert, select, update
  on public.gamification_source_outcomes to service_role;

comment on table public.gamification_source_outcomes is
  'Shared logical Source Outcome state with stable identity and server revisions.';
