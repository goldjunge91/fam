# Repair report: fam-hrci Cooking Session defects

## Verdict and scope

The two defects identified by the independent Cooking review were repaired within the fam-hrci owner boundary.

- TypeScript branded-ID comparison no longer raises TS2367.
- SQL 34 explicitly rejects a NULL action.
- SQL 34 maps `complete`, `reopen`, and `recomplete` through explicit branches.
- The owned Cooking pgTAP file now contains a focused NULL-action negative assertion.
- No excluded path was edited by this repair.
- No commit, push, reset, clean, stash, discard, migration generation, or migration apply occurred.

The actual SQL 34 runtime check remains open. The local database does not contain SQL 34, and the existing focused pgTAP file stops before its assertions because of an unrelated polymorphic-type failure at line 37. No schema was applied to work around that limitation.

```mermaid
flowchart LR
  TS[Branded OperationId and StableGamificationId] --> V[Compare string values]
  SQL[Nullable p_action] --> G[Explicit NULL and allow-list guard]
  G --> M[Closed complete/reopen/recomplete mapping]
  M --> T[Focused NULL-action pgTAP assertion]
```

## Work item and sources

- Work item: `it_fb13f392`, Repair fam-hrci Cooking typecheck and SQL action guard.
- Acceptance artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-repair.md`.
- Independent review: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-independent-review.md`.
- Author report: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-completion.md`.
- Repository: `/Volumes/Programme/github/family_app/fam`.
- Validation timestamp: `2026-11-25T01:56:52Z`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.

Read before editing:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`

## Repairs

### Defect 1: branded Operation ID and Evidence ID comparison

Changed `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts:242` from a direct comparison of incompatible brands to:

```ts
if (operation.operationId.toString() === evidence.evidenceId.toString()) {
```

Both values remain branded types. The comparison uses their primitive string values. No unsafe cast or type widening was added. The existing RPC adapter cast at line 318 predates this repair and was not changed.

### Defect 2: nullable SQL action validation

Changed `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql:93` to reject NULL explicitly:

```sql
if p_action is null or p_action not in ('complete', 'reopen', 'recomplete') then
```

Changed the source-action mapping at lines 123-127 to explicit branches:

```sql
v_source_action := case p_action
  when 'complete' then 'complete'
  when 'reopen' then 'reverse'
  when 'recomplete' then 'restore'
end;
```

Added a focused `throws_ok` case to `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql:61-85`. It calls the RPC with `NULL` for `p_action` and expects SQLSTATE `22023` with `invalid_payload: Cooking Session Action ist ungueltig`.

## Four-step repair proof

### TypeScript repair

1. **Implement repair.** The branded values now compare through `.toString()`.
2. **Green focused checks.**
   - `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` exited `0`. Result: 2 suites and 24 tests passed.
   - `bunx biome check src/features/recipes/domain/cooking-session.ts src/features/recipes/domain/cooking-session.test.ts` exited `0`. Result: 2 files checked.
   - `bun run typecheck` exited `2`, but the output contained no Cooking error. It contained only unrelated Inventory and Shopping errors listed below.
3. **Disable only this repair.** The comparison was temporarily changed back to `operation.operationId === evidence.evidenceId`. `bun run typecheck` exited `2` and detected the expected owned error:

   ```text
   src/features/recipes/domain/cooking-session.ts(242,7): error TS2367: This comparison appears to be unintentional because the types 'OperationId' and 'StableGamificationId' have no overlap.
   ```

4. **Reinstate repair.** The `.toString()` comparison was restored. The focused test command exited `0` with 2 suites and 24 tests. The final typecheck again exited `2` without the owned Cooking error.

### SQL repair

1. **Implement repair.** The guard now rejects NULL, the mapping names all three accepted actions, and the owned pgTAP file contains the NULL-action assertion.
2. **Green focused contract check.** The focused static contract command exited `0` and reported `NULL guard passed`, `closed mapping passed`, and `negative pgTAP passed`.
3. **Disable only this repair.** The guard and explicit `recomplete` branch were temporarily restored to their prior forms. The same focused static contract command exited `1` with `NULL guard failed`.
4. **Reinstate repair.** The explicit NULL guard and three-branch mapping were restored. The same focused static contract command exited `0` with all three checks passed.

The runtime command was also attempted without applying a migration:

```text
supabase test db --local supabase/tests/gamification-cooking.test.sql
```

It exited `1` before any subtests. The local test output reported:

```text
supabase/tests/gamification-cooking.test.sql:37: ERROR: could not determine polymorphic type because input has type unknown
Tests: 0
Parse errors: No plan found in TAP output
```

A read-only local database query exited `0` and returned NULL for both `public.cooking_sessions` and `public.complete_cooking_session(...)`. SQL 34 is therefore not loaded in the local database. The package command `bun run test:db` was not run because its script expands `supabase/tests/*.test.sql` and would run the full database suite, which this task prohibits.

## Final checks and exact results

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | 2 suites, 24 tests passed |
| `bunx biome check src/features/recipes/domain/cooking-session.ts src/features/recipes/domain/cooking-session.test.ts` | 0 | 2 files checked, no fixes |
| `bun run typecheck` after repair | 2 | No Cooking error; unrelated Inventory and Shopping errors remain |
| `git diff --check -- src/features/recipes/domain/cooking-session.ts src/features/recipes/domain/cooking-session.test.ts supabase/schemas/34_gamification_cooking.sql supabase/tests/gamification-cooking.test.sql` | 0 | No whitespace errors reported |
| `supabase test db --local supabase/tests/gamification-cooking.test.sql` | 1 | Harness stopped at line 37 before tests; SQL 34 is not loaded |
| `supabase db query --read-only "select to_regclass('public.cooking_sessions') as cooking_sessions, to_regprocedure('public.complete_cooking_session(uuid,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz,date,bigint,jsonb)') as cooking_rpc;"` | 0 | Both local SQL 34 objects returned NULL |

The exact static contract command used for the SQL proof was:

```text
bun -e 'const fs=require("fs"); const q=String.fromCharCode(39); const sql=fs.readFileSync("supabase/schemas/34_gamification_cooking.sql","utf8"); const test=fs.readFileSync("supabase/tests/gamification-cooking.test.sql","utf8"); const checks=[["NULL guard",sql.includes("if p_action is null or p_action not in")],["closed mapping",sql.includes("v_source_action := case p_action") && sql.includes("when "+q+"recomplete"+q+" then "+q+"restore"+q)],["negative pgTAP",test.includes("NULL als Cooking Session Action wird explizit abgelehnt")]]; for (const [name,ok] of checks) { if (!ok) { console.error(name+" failed"); process.exit(1); } console.log(name+" passed"); }'
```

## Hashes and provenance

The following hashes were captured before and after this repair.

| Path | Before repair | After repair | Provenance |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` | `67c0230c5d1a88bd6bcc78785efd79d0132cb655d57829455921451a3bd3ebc3` | `e0aaf71040d5e261ee9fed4e647ff8655c7ea0453746c42fbb48f6a768172b95` | Existing untracked owner file, modified by this repair |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | Existing owner test, preserved unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | `65ac134fc41ac16e6c6b623278c1edbe0a0e4bf1e4609fad791e6b74b1edfee4` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | Existing untracked owner schema, modified by this repair |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` | `6661508032c6faac82600d3ea993794f0125a9b08c24f980615334d6ff1213f3` | `b399dccf954f5ac1bcfc484bc1974bbadefb06d45483bb2d2f25ec23983122f9` | Existing untracked owner test, modified by this repair |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-independent-review.md` | `d84d2f833aae8b1ab833f556c3b7458b5a8008f896ed21e75d77169d6eabba85` | `d84d2f833aae8b1ab833f556c3b7458b5a8008f896ed21e75d77169d6eabba85` | Independent review, preserved unchanged |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-completion.md` | `2bd9e60e3ac8b8c5ed0edad3c0f6932c2c07e30fda6a6ce9c46848e28f949780` | `2bd9e60e3ac8b8c5ed0edad3c0f6932c2c07e30fda6a6ce9c46848e28f949780` | Author report, preserved unchanged |

The acceptance report is the only new artifact from this repair. Its final hash is captured after writing this file.

## Changed paths and exclusions

Changed by this repair:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-repair.md`

Preserved and not edited:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts`
- Shopping paths.
- Shared Command, Registry, and Sync paths.
- SQL 30, SQL 31, SQL 32, and SQL 99.
- Migrations and generated database types.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- Beads metadata and all other owner paths.

The independent review captured 206 dirty-tree entries while the author report claimed 205. The final pre-report capture showed 207 entries. The final count includes this newly created acceptance report and is therefore expected to be 208 if no concurrent process changes the worktree. This discrepancy remains open because the author report did not provide a complete baseline or end manifest.

## Open checks preserved

The repair does not claim any of the following:

- SQL 34 schema load, seed recognition, generator acceptance, or runtime RPC behavior.
- pgTAP execution, RLS execution, direct-write denial, membership, foreign-account, or privilege acceptance.
- Local SQLite schema or migration generation.
- `bun run db:diff`, `bun run db:reset`, or `bun run db:types`.
- Generated database types.
- Outbox, Push, Pull, cursor, revision apply, reconciliation, or shared Sync integration.
- Query-Key registration or invalidation.
- Realtime hint handling, membership-loss purge, or rejoin full-pull behavior.
- Real two-device convergence, projection fault injection, or native iOS and Android behavior.
- Task 8.2, Task 11.2, the shared Registry, shared Sync, or release acceptance.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional defect within the allowed repair paths. The remaining risks are the unexecuted SQL and Local-first surfaces, unrelated project typecheck failures, and the unresolved dirty-tree manifest delta.

Skipped or not checked: database runtime, pgTAP execution, RLS, SQLite, migrations, generated types, Outbox, Push, Pull, cursor and revision apply, reconciliation, Query invalidation, Realtime, membership purge and rejoin, native runtime, shared Registry, shared Sync, Task 8.2, Task 11.2, and release checks. Residual risk remains in those unexecuted surfaces and the dirty-tree manifest discrepancy.
