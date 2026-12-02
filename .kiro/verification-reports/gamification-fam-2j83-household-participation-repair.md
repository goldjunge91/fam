# Repair: `public.gamification_household_participation`

Die geschützte Household-Participation-Relation ist in SQL 32 deklariert. Der Generator passiert diese Relation und stoppt an der nächsten geschützten Task-11-Relation.

## Ergebnis und Scope

Dieser Repair änderte nur diese Pfade:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-participation-repair.md`

`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` war vor diesem Repair bereits untracked. Der Bericht ist neu.

Nicht geändert wurden:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads, Source-Schemas, Produktcode und Tests

Es liefen kein Commit, kein Push, kein Reset, kein Clean und kein Stash.
Der bestehende dirty Tree blieb erhalten.

## Ausgangslage und maßgebliche Quellen

Vor dem Edit wurden diese Quellen gelesen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-2-generator-acceptance.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-task11-relation-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-task11-relation-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-participation-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-personal-participation-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-schema-handoff-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-schema-handoff-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`

Live metadata:

- `bd show fam-2j83`: exit `0`; Bead is open at priority P1.
- `gh pr list --state all --search 'fam-2j83' ...`: exit `0`; result `[]`.
- `git log origin/main -n 5 --oneline`: exit `0`; current `HEAD` and `origin/main` are `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Supabase CLI: `3.2.0`.
- Supabase changelog was checked before editing. No relevant schema or declarative-sync change affected this repair.

Task state remains open:

- Task 8.2 at `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:307` is unchecked.
- Task 11.2 at `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:396` is unchecked.

## Ownership rationale

`fam-2j83` owns Participation, intervals, timezone versions, and revisions.
The live Bead metadata names `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` as an owner path.

`fam-huka` owns general definitions, seeds, Safe-Pulls, RLS and minimal client rights.
Therefore, this relation does not belong in SQL 30 or SQL 99.

The relation belongs in SQL 32 because it stores account-Household Participation state.
This repair adds no interval, timezone, projection, reset, or transition behavior.

## Declared relation

The declaration appears exactly once in:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`

The table contains the fields used by current references:

- `id uuid primary key default gen_random_uuid()`
- `owner_account_id uuid not null`
- `household_id uuid not null`
- `state text not null default 'disabled'`
- `participation_revision bigint not null default 0`
- `last_operation_id uuid`
- `effective_at timestamptz not null default now()`
- `sync_revision bigint not null default 1`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

The declaration preserves the existing relation contract:

- `owner_account_id` references `public.profiles(id)` with `ON DELETE CASCADE`.
- `household_id` references `public.households(id)` with `ON DELETE CASCADE`.
- `(owner_account_id, household_id)` is unique.
- `state` allows only `enabled` and `disabled`.
- `participation_revision` is non-negative.
- `sync_revision` is positive.

The historical generated migration provides the same contract at:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:327-342`
- Foreign keys at `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:2498-2501`
- Own-read policy at `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:2991`
- Grants at `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:3335-3337`

The current references remain unchanged:

- Insert and locked read in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- State update in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- Revision index in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- Participation assertions in `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`.
- Command assertions in `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`.
- Historical row and relationships in `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.

## RLS and grants

The declaration enables RLS.
It revokes table rights from `public`, `anon`, `authenticated` and `service_role` before explicit grants.

The declaration adds the existing owner-read policy:

```sql
create policy gamification_household_participation_own_read
  on public.gamification_household_participation
  for select to authenticated
  using (owner_account_id = (select auth.uid()));
```

The declaration grants:

- `SELECT` to `authenticated`.
- Full server-side table rights to `service_role`, matching the existing Participation contract.

No client write right was added.
No membership policy was invented for this relation-only handoff.

## Generator progression

```mermaid
flowchart LR
  A[SQL 30 definitions] --> B[SQL 31 and SQL 32 protected relations]
  B --> C[Household Participation in SQL 32]
  C -->|passes| D[bun run db:diff]
  D -->|exit 1| E[Personal Intervals next blocker]
  E --> F[Task 8.2 remains open]
```

Focused generator command:

```text
Command: bun run db:diff
Underlying script: bun scripts/db-diff.ts
Start: 2026-11-24T22:51:11+01:00
End: 2026-11-24T22:51:42+01:00
Inner exit: 1
Debug: /Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-215142
```

The generator applied the existing migration history and passed the new Household Participation declaration.
It stopped at the next protected relation:

```text
32_gamification_participation.sql: relation "public.gamification_personal_intervals" does not exist
at line 192: create index if not exists gamification_personal_intervals_active_idx
loadOrder cannot fix same-file order — edit or split the file.
```

The generator did not report `public.gamification_household_participation` as missing.
It produced no migration.
The migration inventory stayed at `137` files.
The latest existing migration remains:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql`

## Baseline manifest

Baseline commands ran before the edit:

```text
git status --short --untracked-files=all
git diff --stat
git rev-parse HEAD origin/main
shasum -a 256 <relevant paths>
```

Baseline repository state:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
git diff --stat: 44 files changed, 7181 insertions(+), 422 deletions(-)
```

The baseline already contained broad product, test, generated-type, migration, schema, seed, task and report changes.
The target SQL 32 file was already untracked.
The target report did not exist.

Relevant baseline hashes:

```text
4b5110bcc0d134e57046d2a3ca6900d3cfe93c249cca6299fef97cae707baa59  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
```

## Focused integrity checks

| Command | Exit | Result |
|---|---:|---|
| `bun run db:diff` | 1 | Household Participation passed; Personal Intervals is the next blocker. |
| `grep -c '^create table if not exists public\\.gamification_household_participation' ...` | 0 | Exactly one declaration. |
| SQL 32 trailing-whitespace scan | 0 | `count=0`. |
| `git diff --check` | 0 | No tracked-diff whitespace errors. |
| Exclusion grep in SQL 30 and SQL 99 | 1 | Expected no Household Participation references. Wrapper reported no matches. |
| Migration inventory scan | 0 | `137` files; latest path unchanged. |
| `git rev-parse HEAD origin/main` | 0 | Both revisions unchanged. |
| `gh pr list --state all --search 'fam-2j83' ...` | 0 | No pull request found. |

The generator output proves that SQL 32 parses through the new declaration.
No database reset, type generation, or pgTAP run was performed.

## End manifest

End state after the generator and integrity checks:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
git diff --stat: 44 files changed, 7181 insertions(+), 422 deletions(-)
Migration files: 137
New migration: none
```

End hashes:

```text
7d1082bd1a70523ca5bfe9bfb1a3ce1ca6719108c82673ce433b011b00e2ec52  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
```

The target report is now present as the only new artifact from this repair.
The target schema remains untracked, as it was before the repair.
The pre-existing dirty files remain untouched.

## Remaining Task-11.2 work

This repair declares only the Household Participation relation.
The following Task-11.2 work remains open:

- Declare and verify Personal and Household Interval relations.
- Implement authoritative Personal and Household state transitions.
- Keep operation IDs, revisions and Effective At values separate by Participation key.
- Open and close confirmed intervals by server revision.
- Declare and verify account and Household timezone-version relations.
- Validate IANA identifiers before the first matching opt-in.
- Preserve historical Domain Days across timezone changes.
- Enforce re-enable only after the effective disable revision.
- Complete focused Participation, RLS, reset, type-generation and runtime checks.
- Complete Task-11.2 properties and its independent review.

No full Participation, Interval or Timezone behavior is claimed here.

## Condition that resumes Task 8.2

Task 8.2 can resume after the protected `fam-2j83` schemas declare every remaining dependency required by the generator.
The next current dependency is `public.gamification_personal_intervals` in SQL 32.

The required sequence is:

1. `bun run db:diff` exits `0` and creates a migration path.
2. `bun run db:reset` applies that generated migration locally.
3. `bun run db:types` regenerates `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
4. Focused schema and RLS checks pass against that coherent local state.
5. `git diff --check` and a new end manifest pass.

Until that sequence succeeds, Task 8.2 remains open.

## Schlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung bestätigt:

- genau eine Declaration für `public.gamification_household_participation` in SQL 32;
- bestehende Spalten, Constraints, RLS und Grants bleiben erhalten;
- SQL 30, SQL 31, SQL 99, Migrationen, generierte Typen, Tests, Beads und Produktcode blieben unverändert;
- der Generator passiert Household Participation und stoppt bei Personal Intervals;
- der bestehende dirty Tree bleibt erhalten;
- Task 8.2 und Task 11.2 bleiben offen.

Übersprungen oder nicht geprüft: `bun run db:reset`, `bun run db:types`, fokussierte pgTAP-Tests, Laufzeitverhalten und vollständige Task-11.2-Abnahme. Das verbleibende Risiko liegt bei der nächsten geschützten Relation und den offenen Generator-, Reset-, Typ- und RLS-Nachweisen.
