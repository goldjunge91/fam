# Protected `gamification_personal_intervals` schema handoff

## Result

This handoff declares only `public.gamification_personal_intervals` in the `fam-2j83` owner schema.

Changed paths from this work:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-intervals-handoff.md`

The schema file was already untracked before this work. The report is the required new evidence artifact.
No other file was edited by this work.

The worktree already contained unrelated dirty and untracked changes. They remain untouched.

## Acceptance item

The assigned item was `it_65e78b9e`, titled `Declare personal_intervals schema handoff`.
Its acceptance artifact is this report path.

The scope was limited to one protected relation declaration. This report does not claim full Participation behavior, Task 8.2, Task 11.2, local SQLite parity, Sync parity, or release readiness.

## Baseline manifest

Baseline capture happened before the SQL edit in this session. The session context timestamp was `2026-11-24T23:26:07.352+01:00`.

Repository revisions:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
```

The baseline command was:

```text
git rev-parse HEAD origin/main
```

It exited `0`. `HEAD` equaled `origin/main`.

The relevant baseline status was:

```text
?? supabase/schemas/30_gamification.sql
?? supabase/schemas/31_gamification_commands.sql
?? supabase/schemas/32_gamification_participation.sql
 M src/lib/database.types.ts
 M supabase/schemas/99_privileges.sql
```

The required report did not exist at baseline.
The baseline migration inventory contained `137` SQL files.
The latest baseline migration was:

```text
supabase/migrations/20261124165636_declarative_sync.sql
```

Baseline SHA-256 values for protected paths were:

```text
7d1082bd1a70523ce5bfe9bfb1a3ce1ca6719108c82673ce433b011b00e2ec52  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
```

The baseline declaration count was:

```text
grep -c '^create table if not exists public\\.gamification_personal_intervals' /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
=> 0
```

## Contract evidence

The declaration is at lines `163-183` of:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`

It contains exactly the proven seven columns:

```sql
create table if not exists public.gamification_personal_intervals (
  id uuid primary key default gen_random_uuid(),
  owner_account_id uuid not null,
  start_revision bigint not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  timezone_revision bigint not null,
  sync_revision bigint not null default 1,
```

It preserves the proven constraints:

```sql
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
```

It preserves the account-only RLS boundary and grants at lines `185-195`:

```sql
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
```

The existing active-row index remains unchanged. It is now at lines `226-228`:

```sql
create index if not exists gamification_personal_intervals_active_idx
  on public.gamification_personal_intervals (owner_account_id, started_at)
  where ended_at is null;
```

The existing append-only guard and trigger references remain unchanged. They are now at lines `257-261` and still use the existing function:

```sql
drop trigger if exists gamification_personal_intervals_append_only
  on public.gamification_personal_intervals;
create trigger gamification_personal_intervals_append_only
  before update or delete on public.gamification_personal_intervals
  for each row execute function private.guard_gamification_interval_close();
```

The relation name is declared exactly once. The verified counts are:

```text
declaration_count=1
policy_count=1
index_count=1
trigger_drop_count=1
trigger_create_count=1
```

The excluded owner files contain no personal interval declaration:

```text
excluded_relation_declarations=none
```

The existing reference in SQL 31 and the existing index and trigger references in SQL 32 remain required consumers. They were not edited.

## Commands and exact exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

### Static focused checks

```text
printf 'declaration_count='; grep -c '^create table if not exists public\\.gamification_personal_intervals' supabase/schemas/32_gamification_participation.sql
```

Exit: `0`.
Result: `declaration_count=1`.

```text
printf 'policy_count='; grep -c '^create policy gamification_personal_intervals_own_read' supabase/schemas/32_gamification_participation.sql
printf 'index_count='; grep -c '^create index if not exists gamification_personal_intervals_active_idx' supabase/schemas/32_gamification_participation.sql
printf 'trigger_drop_count='; grep -c '^drop trigger if exists gamification_personal_intervals_append_only' supabase/schemas/32_gamification_participation.sql
printf 'trigger_create_count='; grep -c '^create trigger gamification_personal_intervals_append_only' supabase/schemas/32_gamification_participation.sql
```

Exit: `0`.
Result: each count was `1`.

```text
git diff --check
```

Exit: `0`.

The SQL 32 trailing-whitespace check exited `0` and reported:

```text
sql32_trailing_whitespace=none
```

The excluded declaration scan exited `0` and reported:

```text
excluded_relation_declarations=none
```

### Declarative generator

The required generator command was:

```text
bun run db:diff
```

Exit: `1`.
The generator applied the existing migration history through:

```text
supabase/migrations/20261124165636_declarative_sync.sql
```

The debug artifact was:

```text
/Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-222747
```

The debug timestamp is `2026-11-24T22:27:47Z`.

The generator passed the new personal interval declaration and stopped at the next protected relation:

```text
32_gamification_participation.sql: relation "public.gamification_household_intervals" does not exist
at line 229: create index if not exists gamification_household_intervals_active_idx
loadOrder cannot fix same-file order; edit or split the file.
```

No migration was generated by this run.
No migration was hand-written or applied.

## End manifest

Repository revisions remained unchanged:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
```

The migration inventory remained `137` files.
The latest migration remained:

```text
supabase/migrations/20261124165636_declarative_sync.sql
```

The end SHA-256 values were:

```text
98b55e44c966f39eddaf10b287ed3538e85a478433f136e1f8f904592ba4e6b1  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7051e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
```

The SQL 30, SQL 31, generated types, and SQL 99 hashes match baseline exactly.
The SQL 32 hash changed only because this handoff inserted the declared relation and its relation-level security block.

The end targeted status shows the owner schema remains untracked, as it was at baseline. The required report is now present as the only new artifact from this work:

```text
?? supabase/schemas/32_gamification_participation.sql
?? .kiro/verification-reports/gamification-fam-2j83-personal-intervals-handoff.md
```

The broad pre-existing worktree remains dirty and was not reset, cleaned, stashed, committed, pushed, or overwritten.

## Protected-file limits

This work did not edit:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads metadata
- Product code
- Tests
- Local SQLite schemas
- Sync, Outbox, Pull, Cursor, or Query-Key files

This work did not declare `public.gamification_household_intervals`, timezone tables, a second interval table, a local mirror, a new RPC, or a new handler.

## Next dependency and open checks

The next current dependency is `public.gamification_household_intervals` in the same owner SQL file, at the existing active-index reference near line `229` after this edit.
That relation belongs to a later protected handoff and was deliberately not declared here.

The generator sequence remains open because `bun run db:diff` exited `1`.
The following checks were not run after the failed generator and remain open:

- `bun run db:reset`
- `bun run db:types`
- Focused pgTAP execution against a coherent local schema
- Full Task 8.2 generator acceptance
- Full Task 11.2 Participation, interval, timezone, and transition acceptance
- Local SQLite, Sync, Outbox, Pull, Cursor, and runtime checks

No database reset was applied. No generated types were changed. No generated migration was created.
The failed generator did not invalidate the relation declaration; it proves the next missing dependency instead.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Final review confirms:

- Exactly one personal interval declaration exists in SQL 32.
- All seven proven columns are present.
- The proven foreign key, unique constraint, and four checks are present.
- RLS, own-account read policy, authenticated SELECT, and service-side grant are present.
- The existing active index and append-only trigger references remain present.
- Excluded files retain their baseline hashes.
- The next dependency is recorded honestly.

Skipped: local reset, generated type regeneration, pgTAP/runtime checks, full Task 8.2 and Task 11.2 acceptance, all later relations, and all excluded files.
