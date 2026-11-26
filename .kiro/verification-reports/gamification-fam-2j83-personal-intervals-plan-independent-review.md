# Independent plan review: `public.gamification_personal_intervals`

Verdict: **GO for the relation-only handoff.** This GO permits one existing server relation declaration and does not accept Task 8.2 or Task 11.2.

## 1. Review scope

The planned handoff is narrow:

- Declare only `public.gamification_personal_intervals`.
- Place the declaration in the live `fam-2j83` owner schema.
- Preserve the existing relation identity, constraints, RLS boundary, policy, grants, index, and append-only trigger contract.
- Do not implement the wider Participation, Interval, or Timezone task.

This review does not implement the handoff. It does not edit schemas, migrations, generated types, Beads, product code, tests, or another report.

Sources read:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-2-generator-acceptance.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-participation-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-participation-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-participation-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-participation-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-task11-relation-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-task11-relation-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-schema-handoff-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-schema-handoff-independent-review.md`
- `bd list --all --json`
- `bd show fam-2j83 --json`
- `bd show fam-huka --json`
- `bd show fam-fgbx --json`

The review also ran read-only repository scans, `git rev-parse`, `git status`, `shasum -a 256`, and a live pull-request search.

## 2. Live state and ownership

The current revision is:

```text
HEAD:       935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main:935540dd24387a0ab5abcdbd293ddddd428f0f76
```

The worktree contains extensive pre-existing dirty and untracked work. This review preserves it.

`bd show fam-2j83 --json` reports:

- Bead status: `open`.
- Priority: `P1`.
- Owner scope: the single Command boundary, Personal and Household Participation, intervals, timezone versions, revisions, digest, locks, savepoint, and projection-pending handling.
- Owner schema: `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` and `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- The Bead depends on `fam-huka`.
- No implementation acceptance is implied by historical reports.

`bd show fam-huka --json` limits that Bead to general definitions, seeds, Safe-Pull surfaces, RLS, and client privileges. It explicitly excludes Participation, intervals, timezones, revisions, and Source operations.

`bd show fam-fgbx --json` confirms that the early Registry contract waits for `fam-2j83`. It owns no SQL, SQLite table, migration, Registry integration, Sync path, or Projection.

The live pull-request search was:

```text
gh pr list --state all --search 'fam-2j83' --limit 20 --json number,title,state,headRefName,baseRefName,url
```

Result: `[]`. No linked or open pull request was found.

The live Bead graph therefore supports the following narrow dependency:

```mermaid
flowchart LR
  H[fam-huka Task 8.1 and 8.2] --> C[fam-2j83 protected Participation schema]
  C --> I[personal_intervals declaration]
  I --> G[rerun db:diff]
  G --> N[next protected dependency, if any]
  C --> R[fam-fgbx Registry contract]
```

## 3. Relation identity and owner schema

The authoritative owner schema for this handoff is:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`

The owner is `fam-2j83`, not `fam-huka`.

The current owner schema already references the relation:

- Active-index reference at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:192-194`.
- Append-only trigger attachment at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:223-227`.
- Personal Participation enable path inserts a row at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:404-410`.
- Personal Participation disable path closes the active row at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:416-418`.
- The Command boundary reads confirmed intervals at `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:622-628`.

The current `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` does not contain a `CREATE TABLE` declaration for this relation. Its current declaration count is zero, while its index and trigger references remain present.

The relation identity already exists in the generated migration:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:479-499`

The same identity exists in generated database types:

`/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:2335-2370`

These artifacts establish the existing server relation name. They are not a substitute for current declarative-source provenance.

The existing relation name must remain exactly:

```text
public.gamification_personal_intervals
```

Do not introduce `personal_intervals`, `gamification_account_intervals`, `gamification_personal_participation_intervals`, or a second table.

## 4. Existing local table identity

There is no existing local SQLite Gamification table for this relation.

The live local schema index at:

`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`

contains no Gamification schema import or `gamification_personal_intervals` export.

The local Entity union at:

`/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`

contains no Gamification entity.

The expected local schema file:

`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`

does not exist in the live tree.

The read-only scan found no `gamification_personal_intervals` reference under `/Volumes/Programme/github/family_app/fam/src/lib/db/`.

Therefore:

- The relation is currently a server-side Supabase relation identity.
- The historical migration and generated types prove the server identity.
- No local SQLite table identity exists to reuse.
- This handoff must not add a local table, Drizzle migration, Entity entry, Sync registration, Outbox entry, Pull mapping, or generated type edit.
- Local-first parity remains a later open surface owned outside this narrow declaration.

This distinction prevents a second local table from being invented merely because the server relation is missing from the current declarative owner schema.

## 5. Required relation contract

The following contract is discoverable from the existing generated migration, generated types, current SQL references, and the current Participation design.

### Columns

Declare only these columns:

| Column | Required shape | Evidence |
|---|---|---|
| `id` | `uuid primary key default gen_random_uuid()` | `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:480-487` |
| `owner_account_id` | `uuid not null` | same migration and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:2337-2365` |
| `start_revision` | `bigint not null` | same migration |
| `started_at` | `timestamptz not null` | same migration |
| `ended_at` | nullable `timestamptz` | same migration |
| `timezone_revision` | `bigint not null` | same migration |
| `sync_revision` | `bigint not null default 1` | same migration |

### Constraints and keys

Preserve these existing constraints:

- Primary key: `id`.
- Unique key: `(owner_account_id, start_revision)`.
- `start_revision > 0`.
- `timezone_revision > 0`.
- `sync_revision > 0`.
- `ended_at is null or ended_at >= started_at`.
- Foreign key: `owner_account_id` references `public.profiles(id)` with `ON DELETE CASCADE`, evidenced at `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:2522` and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:2366-2370`.

The existing owner schema already supplies the active-row index:

```sql
(owner_account_id, started_at) where ended_at is null
```

Its current declaration is at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:192-194`. The narrow implementation must leave that index unchanged.

The existing owner schema already supplies the append-only trigger attachment at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:223-227`. The narrow implementation must not add a second trigger or a second guard function.

### Security boundary

The existing generated migration provides this relation-level security contract:

- RLS enabled at `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:496-497`.
- Anonymous table access revoked in the table security block.
- Authenticated read policy `gamification_personal_intervals_own_read` at `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3021`.
- The policy allows reads only when `owner_account_id = auth.uid()`.
- Authenticated `SELECT` grant at the migration's relation-grant section.
- Server-side `service_role` table privileges at the same grant section.
- No authenticated `INSERT`, `UPDATE`, or `DELETE` grant.

The narrow declaration should reproduce only this discovered relation security. It must not add a broad Member, Admin, Household, or public read policy. It must not expose raw interval rows to another account or Household Admin.

The RLS and grant contract is static evidence only. No RLS runtime test ran in this review.

## 6. Dependency and Task 8.2 state

Task 8.2 is the generator acceptance row at:

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:307-317`

The latest Task 8.2 report remains blocked:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-2-generator-acceptance.md`

The most recent protected handoff evidence is:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-participation-independent-review.md`

That report records the latest focused generator attempt as:

```text
Command: bun run db:diff
Exit: 1
Immediate blocker: public.gamification_personal_intervals
Location: /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:192-194
```

The earlier personal Participation and Household Participation relation-only reviews both concluded that their individual declarations could proceed, while Task 8.2 and full Task 11.2 remained open. This review reaches the same narrow conclusion for personal intervals.

The dependency boundary is:

- `fam-2j83` may declare this protected Participation relation.
- `fam-huka` must not add it to `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` or `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- `fam-fgbx` must wait for the `fam-2j83` handoff and must not implement the relation.
- Task 8.2 remains open until the full declarative generator sequence succeeds.
- Task 11.2 remains open until all Participation, interval, timezone, revision, transition, and focused-test requirements are met.

The current SQL 32 also references `public.gamification_household_intervals`. That relation is a later dependency. The personal interval handoff must not declare it in the same change.

## 7. Allowed implementation scope

The implementation worker may change only:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`

The worker may add the existing `public.gamification_personal_intervals` declaration in the correct position before its current index and trigger references. The declaration may include the proven relation-level RLS, own-account read policy, authenticated read grant, and server-side grant because those belong to the existing relation contract.

The worker must preserve:

- Existing SQL 32 functions.
- Existing index names and predicates.
- Existing append-only trigger name and guard behavior.
- Existing Participation command columns and revision semantics.
- Existing owner schema and relation name.

The worker must not change:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads, product code, tests, or any existing verification report

The worker must not add:

- `public.gamification_household_intervals`.
- Account or Household timezone tables.
- New Participation transitions.
- New RPCs, Source handlers, Registry entries, Sync handlers, Outbox operations, or Query keys.
- A second interval table or local SQLite mirror.
- A hand-written migration or generated type edit.

Any plan that changes one of these excluded surfaces is **NO-GO** for this narrow handoff.

## 8. Safe evidence and commands

The following read-only evidence is safe before or during review:

```text
bd list --all --json
bd show fam-2j83 --json
bd show fam-huka --json
bd show fam-fgbx --json
git status --short --untracked-files=all
git rev-parse HEAD origin/main
gh pr list --state all --search 'fam-2j83' --limit 20 --json number,title,state,headRefName,baseRefName,url
shasum -a 256 <protected paths>
grep -RIn 'gamification_personal_intervals' <owner and evidence paths>
grep -c '^create table if not exists public\\.gamification_personal_intervals' /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
git diff --check
```

The declaration-count check must return exactly `1` after implementation. A scan of `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` and `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` must return no relation declaration or ownership reference.

The required post-implementation generator is:

```text
cd /Volumes/Programme/github/family_app/fam
bun run db:diff
```

This command is safe only as the project generator step after the owner has made the declaration. It may create a generated migration. The worker must record its exit code and generated path, and must not hand-edit the output.

The following commands must wait for a coherent generator result:

```text
cd /Volumes/Programme/github/family_app/fam
bun run db:reset
bun run db:types
```

They were not run in this plan review. A reset or type-generation run against the still-blocked schema would not establish acceptance for this handoff.

The current `bun run test:db <path>` wrapper is not reliable focused evidence for this project. The accepted Task 8.2 report records that the wrapper ignores path arguments and can launch the broad SQL suite. No database test was run in this review. Static scans do not close RLS, generator, migration, local SQLite, Sync, or runtime acceptance.

## 9. Verdict and acceptance condition

**GO for implementation of the relation-only handoff.** The owner, relation name, historical identity, fields, constraints, RLS policy, grants, index, and trigger references are sufficiently evidenced to add one declaration to SQL 32.

This GO is conditional on all of the following:

1. Only `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` changes.
2. The declaration uses the exact existing relation identity and contract above.
3. No local SQLite, migration, generated-type, Sync, Outbox, Registry, product, test, or task file changes.
4. The worker records a post-edit manifest and generator result.
5. A failed generator remains open and names the next dependency. It does not become Task 8.2 acceptance.

This review does not accept:

- Task 8.2.
- Task 11.2.
- Household intervals.
- Account or Household timezone versions.
- Full Participation transitions.
- Local SQLite or Sync parity.
- RLS runtime behavior.
- Generated migration or generated type provenance.
- Release readiness.

## 10. Remaining risks

- The next `bun run db:diff` may stop at `public.gamification_household_intervals` or another later protected dependency.
- The historical migration and generated types prove the existing relation shape, but they do not replace current declarative-source provenance.
- No local SQLite identity exists. Local-first and Pull behavior remain unimplemented and open.
- No current review proves the relation against a fresh local reset or RLS execution.
- The worktree is dirty and uncommitted. Any manifest comparison must preserve all existing work.
- Existing historical reports contain stale SQL 30 evidence for Participation surfaces. Live `fam-2j83` metadata and current Task 11 ownership place this relation in SQL 32. The stale reports must not redirect the handoff.

Skipped: no schema, migration, generated-type, Bead, product, test, or runtime change was made. Risk remains in the next generator dependency and all unexecuted Task 8.2 and Task 11.2 evidence.
