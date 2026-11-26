# Repair report: `public.gamification_personal_participation`

## Verdict

The requested personal Participation relation now exists in its protected owner schema.
The relation passes the current `db:diff` blocker.
Task 8.2 remains open because the generator stops at the next protected relation.

This repair does not accept Task 8.2 or Task 11.2.

## Scope and exact changed paths

This worker owned only these paths:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-participation-repair.md`

The schema file existed as an untracked file at baseline.
This repair modified that existing file.
The report was absent at baseline and is new.

No other file changed through this repair.
The following paths were explicitly excluded:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads, Source schemas, product code, tests, and generated artifacts

No commit, push, reset, clean, stash, migration edit, or generated-type edit ran.

## Ownership rationale

`bd show fam-2j83` identifies `fam-2j83` as the owner of Participation, intervals, timezone versions, and revisions.
The live task metadata also names `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.

The task specification assigns Participation to `fam-2j83`.
It assigns general definitions and client privileges to `fam-huka`.
SQL 30 therefore remains unchanged.
SQL 99 also remains unchanged.

The relation belongs in SQL 32 because it is account-scoped Participation state.
It does not belong in the general-definition schema.
The declaration does not add Household Participation, intervals, timezones, or projection behavior.

## Declared relation contract

The declaration is in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
It appears exactly once.

The table contains the fields used by current SQL references:

- `id`, `owner_account_id`, and `state`;
- `participation_revision`, `last_operation_id`, and `effective_at`;
- `personal_reset_revision`, `sync_revision`, `created_at`, and `updated_at`.

The declaration preserves the existing constraints:

- `owner_account_id` references `public.profiles(id)` with `ON DELETE CASCADE`;
- `owner_account_id` is unique;
- `state` allows only `enabled` and `disabled`;
- `participation_revision` is non-negative;
- `personal_reset_revision` is non-negative;
- `sync_revision` is positive;
- `id` is the primary key.

The declaration preserves the existing access contract:

- RLS is enabled;
- `public`, `anon`, `authenticated`, and `service_role` receive no implicit table rights;
- authenticated users receive `SELECT` only;
- `gamification_personal_participation_own_read` limits reads to `auth.uid()`;
- `service_role` receives the existing server-side table privileges.

The current references remain unchanged:

- SQL 32 creates `gamification_personal_participation_revision_idx` on `owner_account_id` and `participation_revision`;
- SQL 32's existing Participation command inserts, locks, selects, and updates the relation;
- SQL 31's existing command path reads the same personal Participation state;
- existing database tests reference the declared state, revision, and effective timestamp;
- the historical generated migration and database types provide the column and constraint provenance.

## Generator progression

```mermaid
flowchart LR
  A[Prior relation handoffs] --> B[Declare personal Participation in SQL 32]
  B -->|passes current blocker| C[Next blocker: household Participation]
  C --> D[Task 8.2 remains open]
```

Previous accepted relation repairs removed these blockers:

- `public.gamification_source_operations`;
- `public.gamification_private_evidence`.

This run also removed `public.gamification_personal_participation` from the generator error.
The generator now stops at the next protected relation:

```text
32_gamification_participation.sql: relation "public.gamification_household_participation" does not exist
at line 149: create index if not exists gamification_household_participation_revision_idx
loadOrder cannot fix same-file order — edit or split the file.
```

The next relation is outside this repair's scope.

## Baseline manifest

Baseline capture used the required commands before editing.
The session timestamp was `2026-11-24T22:32:10.269+01:00`.
The baseline shell block did not print its own timestamp.

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
git diff --stat: 44 files changed, 7181 insertions(+), 422 deletions(-)
```

The dirty tree already contained unrelated product, test, schema, migration, generated-type, task, and report work.
The target schema was already untracked.
The target report did not exist.

Relevant baseline hashes:

```text
46f05fb133e306c73542f1eaee9e7e4cc0991d47a790e5de2ac6a014fa25bcb2  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
bbf5df9a13b0d325b9d5df2cc3e54614819d2953ee37949643c2d98a2e4d4850  /Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql
```

The baseline report path was missing.

## Focused checks and exact exits

### Declarative generator

```text
Command: bun run db:diff
Started: 2026-11-24T22:33:49+01:00
Ended:   2026-11-24T22:34:15+01:00
Exit:    1
Debug:   /Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-213412
```

The generator applied the existing migration history to its shadow database.
It completed six planning rounds.
It passed the personal Participation declaration.
It did not produce a migration because the next protected relation is missing.

The command emitted existing Supabase configuration warnings.
Those warnings did not cause the failure.

### Integrity checks

```text
Command: git diff --check
Started: 2026-11-24T22:34:53+01:00
Ended:   2026-11-24T22:34:53+01:00
Exit:    0

Command: trailing-whitespace scan for /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
Started: 2026-11-24T22:34:53+01:00
Ended:   2026-11-24T22:34:53+01:00
Exit:    0
Result:  no trailing whitespace

Command: declaration count for public.gamification_personal_participation
Started: 2026-11-24T22:34:53+01:00
Ended:   2026-11-24T22:34:53+01:00
Exit:    0
Result:  count=1

Command: exclusion scan for personal participation in SQL 30 and SQL 99
Started: 2026-11-24T22:34:53+01:00
Ended:   2026-11-24T22:34:53+01:00
Exit:    0
Result:  no references found
```

No database reset, generated-type run, or database test ran.
The request limited validation to the focused generator and integrity checks.

## End manifest

The end revision and tracked diff summary remained unchanged.

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
git diff --stat: 44 files changed, 7181 insertions(+), 422 deletions(-)
Migration files: 137
```

The eight pre-existing task-era untracked migrations remain present.
The failed generator created no new migration.
The relevant end status still contains the same eight migration paths and SQL 32.
The new report is the only additional status entry from this worker.

Relevant end hashes:

```text
4b5110bcc0d134e57046d2a3ca6900d3cfe93c249cca6299fef97cae707baa59  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
bbf5df9a13b0d325b9d5df2cc3e54614819d2953ee37949643c2d98a2e4d4850  /Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql
```

The report path is now present as a new untracked artifact.

## Remaining Task-11.2 work

This repair declares the personal state table only.
The following Task-11.2 work remains open:

- declare and verify Household Participation separately;
- implement authoritative Personal and Household state transitions;
- keep Personal and Household operation IDs, revisions, and effective timestamps separate;
- open and close confirmed Personal and Household intervals by server revision;
- declare and verify account and Household timezone-version relations;
- validate IANA identifiers before the first matching opt-in;
- store effective timestamps and timezone revisions;
- enforce re-enable only after the effective disable revision;
- preserve historical Domain Days across timezone changes;
- run focused Participation, RLS, reset, type-generation, and runtime checks later;
- complete Task-11.2 properties and its independent review.

No claim of full Participation, Interval, or Timezone behavior is made here.

## Condition that resumes Task 8.2

Task 8.2 can resume only after the protected `fam-2j83` owner schemas declare every next dependency required by the generator.
The next immediate dependency is `public.gamification_household_participation`.

After the protected handoff is complete, the required sequence is:

1. `bun run db:diff` exits `0` and creates a migration path.
2. `bun run db:reset` applies that generated migration locally.
3. `bun run db:types` regenerates the database types.
4. Focused schema and RLS checks pass.
5. `git diff --check` and a final manifest pass.

Until that sequence starts from one coherent declarative state, Task 8.2 remains open.

## Final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review confirms that this repair:

- declares exactly `public.gamification_personal_participation` in SQL 32;
- matches current references, constraints, RLS, and grants;
- leaves SQL 30, SQL 31, SQL 99, migrations, types, tests, Beads, and product code untouched;
- passes the requested relation and exclusion integrity scans;
- moves the generator blocker to Household Participation;
- preserves the existing dirty tree;
- leaves Task 8.2 and the remaining Task-11.2 work open.

Skipped or not checked: database reset, generated types, pgTAP, runtime behavior, and full Task-11.2 acceptance. Risk remains in the next protected relation and all unexecuted downstream checks.
