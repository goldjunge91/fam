# Independent Review: `public.gamification_household_participation`

**GO für die relation-only Reparatur.** Diese Entscheidung nimmt Task 8.2 und Task 11.2 nicht ab.

## 1. Scope und Ergebnis

Diese Prüfung bewertet nur die Reparatur von `public.gamification_household_participation`.

Gelesene Quellen:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-2-generator-acceptance.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-participation-repair.md`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`
- Live metadata from `bd show fam-2j83`

Live Beads metadata confirms:

- `fam-2j83` is `OPEN` at priority `P1`.
- The Bead owns Participation and `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `gh pr list --state all --search 'fam-2j83' --limit 20` returned no pull request.
- `HEAD` and `origin/main` are both `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- The worktree contains pre-existing dirty and untracked work.

The current Task 8.2 report remains blocked and does not claim acceptance.
Its earlier generator evidence is superseded for this relation by the later repair report and the fresh generator run below.

## 2. Relation declaration and contract

The only declarative table declaration is in:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:137`

The independent declaration count was:

```text
grep -c '^create table if not exists public\\.gamification_household_participation' supabase/schemas/32_gamification_participation.sql
exit: 0
result: 1
```

No other file under `/Volumes/Programme/github/family_app/fam/supabase/schemas/` declares this table.

The relation block spans `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:137-160`.
It contains:

- `id uuid primary key default gen_random_uuid()`.
- `owner_account_id uuid not null`.
- `household_id uuid not null`.
- `state text not null default 'disabled'`.
- `participation_revision bigint not null default 0`.
- `last_operation_id uuid`.
- `effective_at timestamptz not null default now()`.
- `sync_revision bigint not null default 1`.
- `created_at` and `updated_at` timestamps.

The key and constraint contract is present at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:148-159`:

- `owner_account_id` references `public.profiles(id)` with `on delete cascade`.
- `household_id` references `public.households(id)` with `on delete cascade`.
- `(owner_account_id, household_id)` is unique.
- `state` permits only `enabled` and `disabled`.
- `participation_revision >= 0`.
- `sync_revision > 0`.

The current relation references remain coherent:

- Revision index: `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:186-190`.
- Pair insert and conflict guard: `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:267-279`.
- Pair-locked read: `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:283-286`.
- Pair-scoped state update: `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:313-320`.
- Participation assertions: `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql:103-143`.
- Command assertions: `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql:124-139` and `:449-467`.
- Generated Row, Insert, Update and relationships: `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:2025-2079`.

The generated type entry contains both foreign-key relationships:

- `gamification_household_participation_household_id_fkey` to `households.id`.
- `gamification_household_participation_owner_account_id_fkey` to `profiles.id`.

## 3. RLS and grants

The access contract is present at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:173-182`:

- RLS is enabled.
- All table rights are revoked from `public`, `anon`, `authenticated` and `service_role` before explicit grants.
- `gamification_household_participation_own_read` permits authenticated reads only where `owner_account_id = (select auth.uid())`.
- `authenticated` receives `SELECT` only.
- `service_role` receives the server-side table privileges.
- No direct authenticated client write right is granted.
- No additional membership policy is invented by this relation-only repair.

The existing migration records the same contract:

- Table and checks: `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql:327-342`.
- Foreign keys: `:2497-2501`.
- Own-read policy: `:2991`.
- Grants: `:3333-3337`.

## 4. Repair integrity and protected paths

The author repair report states that it changed only these paths:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-household-participation-repair.md`

It explicitly excludes these paths:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Beads and product files

The protected paths contain no Household Participation declaration in SQL 30, SQL 31 or SQL 99:

```text
grep -n -E 'gamification_household_participation' \
supabase/schemas/30_gamification.sql \
supabase/schemas/31_gamification_commands.sql \
supabase/schemas/99_privileges.sql
exit: 0
result: no matches
```

The generated types and tests contain references, but no declarations:

```text
src/lib/database.types.ts: 3 matching lines
supabase/tests/gamification-commands.test.sql: 2 matching lines
supabase/tests/gamification-participation.test.sql: 2 matching lines
.kiro/specs/gamification/tasks.md: 0 matching lines
```

Independent pre-run hashes at `2026-11-24T21:59:02Z` were:

```text
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql
e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql
d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad  /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md
```

The same hashes were returned after the independent generator run at `2026-11-24T22:00:06Z`.
The latest migration remained unchanged:

```text
migration count: 137
latest: /Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql
latest migration mtime: 2026-11-24T17:56:36+0100
```

The repaired SQL 32 mtime is `2026-11-24T22:51:02+0100`.
All protected paths predate that edit:

- SQL 30 and SQL 99: `2026-11-24T21:27:25+0100`.
- SQL 31: `2026-11-24T22:14:53+0100`.
- Generated types: `2026-11-24T18:08:40+0100`.
- Command tests: `2026-11-24T18:00:25+0100`.
- Participation tests: `2026-11-24T17:59:39+0100`.
- `tasks.md`: `2026-11-24T19:34:17+0100`.

The repair baseline and author report provide scope and hash provenance.
The current hashes and modification times independently support that protected paths were not changed by this repair.

`git diff --check` returned exit `0` before this report was written.
No migration was hand-edited or generated by the repair.
No test, database reset, type generation, Beads update, commit, push or worktree cleanup was performed by this review.

## 5. Independent `bun run db:diff` evidence

Command:

```text
bun run db:diff
```

Run window:

- Pre-run provenance: `2026-11-24T21:59:02Z`.
- Post-run provenance: `2026-11-24T22:00:06Z`.
- Exit code: `1`.
- Underlying script: `bun scripts/db-diff.ts`.
- Debug output: `/Volumes/Programme/github/family_app/fam/supabase/.temp/pgdelta/debug/20261124-220001`.

The shadow loader applied the existing migration history.
It did not report `public.gamification_household_participation` as missing.
The relation therefore passes this generator stage.

The only reported blocker was:

```text
32_gamification_participation.sql: relation "public.gamification_personal_intervals" does not exist
at line 192: create index if not exists gamification_personal_intervals_active_idx
loadOrder cannot fix same-file order — edit or split the file.
```

The command produced no migration.
The migration inventory stayed at `137` files.
The latest migration stayed `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql`.

This is the exact remaining dependency:

`public.gamification_personal_intervals` at `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql:192-194`.

## 6. Task boundaries

Task 8.2 remains open:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:307` is unchecked.
- The required generator, local reset, type generation and focused schema checks are not complete.
- `bun run db:diff` still exits `1`.

Full Task 11.2 remains open:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:396` is unchecked.
- Personal and Household intervals remain incomplete.
- Timezone-version completion, transition behavior and full focused runtime evidence remain open.
- This relation-only repair adds no interval, timezone, projection, reset or transition acceptance.

Not reviewed or accepted: `bun run db:reset`, `bun run db:types`, focused pgTAP execution, runtime behavior, full Task 8.2 acceptance and full Task 11.2 acceptance.

## Final verdict

**GO for `public.gamification_household_participation` only.**

The relation is declared exactly once in SQL 32.
Its pair key, foreign keys, constraints, RLS, grants and current references agree.
Protected SQL, migrations, generated types, tests and task specification remained outside the repair scope.
The generator passes this relation and stops only at `public.gamification_personal_intervals`.

The remaining dependency must be resolved before Task 8.2 can proceed.
This report does not close or accept Task 8.2 or Task 11.2.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Skipped or not checked: local reset, generated type regeneration, focused pgTAP execution, runtime behavior and full Task 11.2 acceptance. The remaining risk is the missing `public.gamification_personal_intervals` relation and the unfinished generator sequence.
