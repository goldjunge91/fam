# Independent review: fam-hrci Cooking Session repair

## Narrow verdict

**GO for the repaired fam-hrci defect scope only.** The owned TypeScript comparison no longer triggers TS2367, SQL 34 rejects a NULL action and maps all three accepted actions through closed branches, and the focused checks pass. This verdict does not accept the Cooking leaf's broader runtime contract, Task 8.2, Task 11.2, Registry, Sync, or release readiness.

The database, RLS, SQLite, migration, generated-type, Outbox, Push, Pull, cursor, revision, reconciliation, Query-Key, Realtime, native, and manifest checks remain open.

## Review identity and boundary

- Work item: `it_1e7bd2ba`, Re-review fam-hrci Cooking repair.
- Live Bead: `fam-hrci` remains `OPEN`, priority P1.
- Repository: `/Volumes/Programme/github/family_app/fam`.
- Writable artifact: this report only.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `gh pr list --state all --search 'fam-hrci' --limit 20`: no rows.
- No code, SQL, test, migration, generated type, task, Bead, Shopping, shared Command, Registry, Sync, or author-report file was edited by this review.
- No commit, push, reset, clean, stash, discard, migration generation, migration apply, or broad test suite ran.

The initial worktree was already heavily dirty and contained unrelated Shopping, shared Sync, and other untracked paths. Those paths remain outside this review.

## Inputs read

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql`
- Live `bd show fam-hrci` metadata.
- Prior migration-quarantine evidence for `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql`.

## Repaired scope evidence

### TypeScript branded-ID comparison

The current `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:242` compares primitive string values:

```ts
if (operation.operationId.toString() === evidence.evidenceId.toString()) {
```

The incompatible branded values are no longer compared directly. No unsafe cast or type widening was added.

The live `bun run typecheck` command exited `2`. Its captured diagnostics are limited to unrelated Inventory and Shopping paths. No diagnostic references the Cooking domain or TS2367. The relevant unrelated paths are:

- `src/features/inventory/use-inventory-mutations.ts`
- `src/features/shopping-list/domain-logik/shopping-run.test.ts`
- `src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `src/lib/sync/inventory-move.integration.test.ts`
- `src/lib/sync/inventory-quantity.test.ts`

This confirms the repaired Cooking comparison is absent from the current typecheck failure set.

### SQL NULL guard and closed action mapping

The current `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` contains:

- Line 93: `if p_action is null or p_action not in ('complete', 'reopen', 'recomplete') then`.
- Lines 123-126: explicit mapping for `complete -> complete`, `reopen -> reverse`, and `recomplete -> restore`.
- No fallback branch that maps an unaccepted action to `restore`.

The owned pgTAP file contains the focused NULL-action assertion at lines 61-84:

```text
NULL als Cooking Session Action wird explizit abgelehnt
```

An independent static contract check returned exit `0`:

```text
NULL guard passed
closed mapping passed
negative pgTAP passed
```

The check verified the NULL guard, all three explicit mappings, and the negative pgTAP assertion.

## Focused verification

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | 2 suites and 24 tests passed |
| `bunx biome check src/features/recipes/domain/cooking-session.ts src/features/recipes/domain/cooking-session.test.ts` | 0 | 2 files checked, no fixes |
| `bun run typecheck` | 2 | Inventory and Shopping diagnostics only; no Cooking TS2367 |
| Independent static SQL and pgTAP contract check | 0 | NULL guard, closed mapping, and negative assertion passed |
| `git rev-parse HEAD origin/main` | 0 | Both revisions are `935540dd24387a0ab5abcdbd293ddddd428f0f76` |

## Four-step repair proof

The repair report records the required four-step proof for both repaired defects:

1. Implement the TypeScript branded-ID comparison and SQL action changes.
2. Run green focused tests, Biome, typecheck evidence, and the static SQL contract check.
3. Disable only the relevant repair.
   - The direct branded comparison reproduced the owned TS2367.
   - Removing the explicit NULL guard caused the static SQL check to fail.
4. Reinstate the repairs and rerun the green focused checks.

This review confirms that the proof is recorded in
`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-repair.md`.
It did not repeat the disabled states because this review may not edit the owned source or test files.

## Path and hash evidence

The current hashes match the repair report's final hashes:

| Path | Current SHA-256 | Review result |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` | `e0aaf71040d5e261ee9fed4e647ff8655c7ea0453746c42fbb48f6a768172b95` | repaired source present |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | repaired schema present |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` | `b399dccf954f5ac1bcfc484bc1974bbadefb06d45483bb2d2f25ec23983122f9` | NULL negative assertion present |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | unchanged quarantine preview |

The SQL schema hash in the table above is the current value from the repair report. The current file was independently hashed during this review.

## Shopping and shared-path boundary

The repair report lists only these repaired source paths:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-repair.md`

It explicitly excludes Shopping, shared Command, Registry, Sync, migrations, generated types, tasks, Beads, and other owner paths. The initial worktree already showed dirty Shopping and shared Sync entries. This review wrote only the designated report and observed no new changes in those paths.

Because the author did not provide a complete reproducible worktree manifest, historical no-drift attribution for every pre-existing dirty path remains open. That manifest limitation does not identify a new Cooking repair defect.

## Migration quarantine

The target migration remains untracked:

```text
?? supabase/migrations/20261125005732_declarative_sync.sql
```

`git ls-files --stage` returned no index entry for the migration. Its current hash is `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9`, matching the prior independent migration evidence. That evidence records the same hash before and after its repair, with no migration application command.

The migration remains the previously quarantined preview. No migration generation or application occurred in the Cooking repair or this review. Migration state was not re-queried against the local database.

## Checks deliberately preserved as open

The repair report's open checks remain open and are not accepted here:

- SQL 34 load, seed recognition, schema generator acceptance, and runtime RPC behavior.
- pgTAP execution, RLS execution, direct-write denial, membership, foreign-account, and privilege acceptance.
- Local SQLite schema, local migration generation, `db:reset`, and generated database types.
- Outbox, Push, Pull, cursor, revision apply, reconciliation, and shared Sync integration.
- Query-Key registration and invalidation.
- Realtime hint handling, membership-loss purge, and rejoin full-pull behavior.
- Real two-device convergence and projection fault injection.
- Native iOS and Android behavior.
- Complete worktree manifest reconciliation.

The repair report records that the attempted local database test stopped before subtests because the local database did not contain SQL 34 and the fixture encountered an unrelated polymorphic-type error. This review preserves that open status and does not convert static evidence into runtime acceptance.

## Explicit non-acceptance

This report does not accept:

- Task 8.2.
- Task 11.2.
- The shared Command boundary.
- The shared Source Registry.
- Shared Sync or account lifecycle integration.
- Query-Key or invalidation integration.
- Release-1 or release readiness.

Skipped or not checked: database runtime, pgTAP execution, RLS and privilege execution, SQLite, migrations, generated types, Outbox, Push, Pull, cursor and revision apply, reconciliation, Query-Key registration, invalidation, Realtime, membership purge and rejoin, native runtime, full manifest reconciliation, Task 8.2, Task 11.2, Registry, Sync, and release checks.

The narrow repaired-defect verdict is **GO**. The broader Cooking and release gates remain open.
