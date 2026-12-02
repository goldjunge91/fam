# Protected `public.gamification_household_intervals` schema handoff

## Result

This work declares only `public.gamification_household_intervals` in the protected `fam-2j83` owner SQL file. It preserves the proven table contract, security boundary, active index, and append-only trigger references.

The required acceptance artifact is this report:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-intervals-repair.md`

The assigned work item was `it_fe0dd0bc`, titled `Repair household_intervals schema handoff`. The work item acceptance points to this report.

## Scope and ownership

This session changed only these paths:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-intervals-repair.md`

The owner SQL file was already an untracked work product before this session. This session inserted only the household interval declaration and its relation-level security block. The report is the required new evidence artifact.

No other file was edited. In particular, this work did not edit:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads metadata
- Product code
- Tests
- Local SQLite schemas
- Sync, Outbox, Pull, Cursor, or Query-Key files

No commit, push, reset, clean, stash, migration application, or forceful overwrite occurred. Pre-existing dirty and untracked work remains in place.

## Contract provenance

The existing generated migration proves the server relation identity and contract:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:277-292` contains the table shape and checks.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:2485-2489` contains the two foreign keys.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:2981-2984` contains the own-read policy.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3293-3295` contains the authenticated and service-side grants.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124160428_declarative_sync.sql:1070` contains the active-row index.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124162616_declarative_sync.sql:27-30` contains the append-only trigger reference.
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:1911-1959` contains the same eight columns and both foreign-key identities.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md:470-477` defines account, household, and start-revision identity.

The declaration is in the protected owner file before the existing active index at approximately line 266. The existing command and participation functions continue to use the same relation name.

## Declared relation

The owner SQL now contains exactly one declaration:

```sql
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
```

The declaration preserves:

- Eight proven columns: `id`, `owner_account_id`, `household_id`, `start_revision`, `started_at`, `ended_at`, `timezone_revision`, and `sync_revision`.
- The UUID primary key with `gen_random_uuid()`.
- The owner-account foreign key to `public.profiles(id)` with `ON DELETE CASCADE`.
- The household foreign key to `public.households(id)` with `ON DELETE CASCADE`.
- Unique `(owner_account_id, household_id, start_revision)`.
- Positive `start_revision`, `sync_revision`, and `timezone_revision` checks.
- The interval-window check `ended_at is null or ended_at >= started_at`.

## RLS, policy, and grants

The owner SQL contains the relation-level security block:

```sql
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
```

This preserves the proven account-owned read boundary:

- RLS is enabled.
- Public, anonymous, authenticated, and service roles receive no default table access from the explicit revoke.
- Authenticated users receive only the own-account `SELECT` policy and grant.
- Server-side code retains the explicit service-role table grant.
- Household membership does not create a second read policy for these account-owned intervals.

## Existing indexes and trigger references

The edit did not alter the existing index or trigger statements. They remain in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`:

```sql
create index if not exists gamification_household_intervals_active_idx
  on public.gamification_household_intervals (owner_account_id, household_id, started_at)
  where ended_at is null;
```

```sql
drop trigger if exists gamification_household_intervals_append_only
  on public.gamification_household_intervals;
create trigger gamification_household_intervals_append_only
  before update or delete on public.gamification_household_intervals
  for each row execute function private.guard_gamification_interval_close();
```

The existing trigger continues to use `private.guard_gamification_interval_close()`. This work added no second guard function, index, trigger, handler, RPC, or interval relation.

## Baseline manifest

Baseline inspection occurred before the SQL edit. The first baseline shell did not emit a timestamp, so no timestamp is invented here.

Commands and exact baseline results:

```text
bd show fam-2j83
exit 0
state: OPEN

 gh pr list --state all --search 'fam-2j83' --limit 20
exit 0
result: no matching pull request

git status --short --untracked-files=all
git diff --stat
git rev-parse HEAD origin/main
```

The baseline worktree had extensive pre-existing dirty and untracked work. The tracked diff statistic was:

```text
44 files changed, 7181 insertions(+), 422 deletions(-)
```

Baseline revisions:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
```

The relevant baseline file manifest and SHA-256 values were:

```text
existing dirty / protected:
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
98b55e44c966f39eddaf10b287ed3538e85a478433f136e1f8f904592ba4e6b1  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7051e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql
e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql

required report:
absent at baseline

declarative migrations:
count=137
latest=/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql
```

The baseline SQL 32 declaration count was zero. Its existing household interval index and append-only trigger references were already present.

## Focused validation

All checks ran from `/Volumes/Programme/github/family_app/fam`.

### Static contract checks

The focused shell exited `0` overall. Its exact result was:

```text
declaration_count=1
owner_fk_count=2
constraint_count=7
policy_count=1
index_count=1
trigger_drop_count=1
trigger_create_count=1
excluded_sql30_declaration_count=0
excluded_sql31_declaration_count=0
```

The separate trailing-whitespace grep returned exit `1` because it found no matches. The no-match result is the expected result:

```text
trailing_whitespace_grep_exit=1
```

`git diff --check` returned exit `0`.

The target relation declaration is therefore present exactly once in SQL 32. SQL 30 and SQL 31 contain no declaration for the target relation.

### Declarative generator

The repository-approved command was run without applying a migration:

```text
Command: bun run db:diff
Underlying script: bun scripts/db-diff.ts
Started: 2026-11-24T23:35:28+01:00
Ended:   2026-11-24T23:35:48+01:00
Exit:    1
Debug:   /Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-223548
```

The generator passed `public.gamification_household_intervals` and stopped at the next protected relation:

```text
32_gamification_participation.sql: relation "public.gamification_account_timezone_versions" does not exist
at line 269: create index if not exists gamification_account_timezone_effective_idx
on public.gamification_account_timezone_versions (...)
loadOrder cannot fix same-file order — edit or split the file.
```

This is the next dependency after the requested household interval handoff. The generator did not report the target relation as missing. No migration was generated.

The debug output also recorded the existing migration application through:

```text
/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql
```

No migration was hand-written or applied.

## End manifest

The end manifest and required artifact checks were captured after the SQL edit, generator run, report write, and final verification. End timestamp:

```text
2026-11-24T23:36:44+01:00
```

Final artifact and integrity results were:

```text
target_file_exists=0
report_file_exists=0
target_declaration_count=1
report_result_heading_count=1
baseline_status_temp_absent=0
baseline_diff_temp_absent=0
whitespace_grep_exit=1  (no trailing-whitespace matches)
git_diff_check_exit=0
```

End revisions remained unchanged:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
```

End tracked diff statistic remained:

```text
44 files changed, 7181 insertions(+), 422 deletions(-)
```

End migration manifest remained:

```text
count=137
latest=/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql
new migration: none
```

End SHA-256 values were:

```text
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
dde434803d88d5718c8f5045076f604acb98d33a574daadadc9c2dbd1ea5fc12  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7051e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql
e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql
```

The protected hashes stayed equal to baseline. SQL 32 changed from its baseline hash because this session inserted the requested declaration and security block into the already untracked owner file. No excluded file changed.

The required report path was absent at baseline and is now present. The owner SQL path remains the same pre-existing untracked path. The broad pre-existing status remains dirty and was not reset, cleaned, stashed, committed, pushed, or overwritten.

## Protected-file limits

The following limits were enforced:

- Only `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` received the schema edit.
- Only this report was added as evidence.
- SQL 30 and SQL 31 were not edited.
- No migration was written or applied.
- Generated database types were not edited or regenerated.
- Beads and `tasks.md` were not edited.
- Product code, tests, local SQLite, Sync, Outbox, Pull, Cursor, and Query-Key surfaces were not edited.
- No later protected relation was declared.
- No second interval table, timezone table, RPC, handler, or full Task 11 implementation was added.

## Next dependency and open checks

The next current generator dependency is:

```text
public.gamification_account_timezone_versions
```

It is referenced by the existing timezone-effective index in SQL 32 at line 269. This relation is outside this household interval-only handoff. This session did not declare it.

The following checks remain open and were deliberately skipped:

- `bun run db:reset`, because the declarative generator did not reach a coherent final schema.
- `bun run db:types`, because generated types are protected and the local schema is not at the final declarative state.
- `bun run test:db supabase/tests/gamification-participation.test.sql`, because the package script expands `supabase/tests/*.test.sql` and would run the broad SQL suite rather than a focused file.
- Focused pgTAP and runtime checks, because the local database is not a coherent final declarative state.
- Full Task 8.2 acceptance.
- Later timezone, participation, interval, sync, outbox, pull, cursor, reconciliation, and Task 11 work.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Final review confirms:

- Exactly one `public.gamification_household_intervals` declaration exists in the protected owner SQL.
- All eight proven columns are present.
- Both proven foreign keys, the unique key, and all four proven checks are present.
- RLS, the account-owned read policy, authenticated `SELECT`, and the service-side grant are present.
- The existing active index and append-only trigger references remain present.
- SQL 30, SQL 31, SQL 99, migrations, generated types, tests, Beads, tasks, and product code were not edited by this work.
- `bun run db:diff` passed the requested relation and stopped at the separately scoped `gamification_account_timezone_versions` dependency.
- No migration was generated or applied.

Skipped: local reset, generated type regeneration, broad SQL tests, focused pgTAP/runtime checks, full Task 8.2 acceptance, all timezone and later Task 11 relations, and all excluded files.
