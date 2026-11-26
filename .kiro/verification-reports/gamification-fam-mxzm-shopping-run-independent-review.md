# Independent review: fam-mxzm Shopping Run leaf

## Summary

The bounded local Shopping Run Source behavior passes the requested focused checks. Full leaf acceptance remains open because SQLite revision parity and all cross-surface gates remain unexecuted.

## Verdict

**Narrow GO for the local Shopping Run Source-domain slice.**

**NO-GO for complete fam-mxzm leaf acceptance or Release 1 acceptance.**

The local slice proves stable run identity, nonempty Evidence, atomic rollback, local retry serialization, reverse and restore state, history exclusion, and the requested static invalidation calls. The generated SQLite migration does not contain `source_revision`, and the author report records the failed parity attempt. Database, RLS, privileges, seeds, migrations, generated types, Outbox, Push, Pull, Cursor, Revision-Apply, Reconciliation, membership purge, projection recovery, shared Query runtime, native behavior, and release checks remain open by scope.

```mermaid
flowchart LR
  I[Checked Shopping Items] --> T[Exclusive local transaction]
  T --> X[Inventory and ledger legs]
  X --> E[Run and Source Evidence]
  E --> H[Non-Evidence history rows]
  H --> O[Source tombstones and outbox]
  T -. failure .-> R[Rollback all local writes]
```

## Review identity and write boundary

- Work item: `it_00549993`, **Independently review fam-mxzm Shopping Run leaf**.
- Review timestamp: `2026-11-25T02:10:33Z`.
- Working directory: `/Volumes/Programme/github/family_app/fam`.
- The only path written by this review is `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-mxzm-shopping-run-independent-review.md`.
- No Shopping code, Cooking code, shared Command, Registry, Sync, SQL 30/31/32/99, migration, generated type, test file, task, Bead, or author report was edited. No commit, push, reset, clean, stash, discard, or database apply was performed.

## Inputs read

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-mxzm-shopping-run-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`
- `/Volumes/Programme/github/family_app/fam/test/node-sqlite-adapter.ts`
- `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql`
- Live `bd show --json fam-mxzm`.

The accepted fam-fgbx evidence was used only for the dependency boundary. It accepts the six static handoff records, not Source implementation, shared Registry, Sync, Projection, or release behavior.

## Baseline and provenance

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Check | Result |
| --- | --- |
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git log origin/main -1 --oneline` | `935540dd docs: finalize gamification implementation plan` |
| `git status --short --untracked-files=all` | 211 entries before this report; pre-existing dirty work preserved |
| `git diff --shortstat` | 44 tracked files, 7,219 insertions, 423 deletions |
| `gh pr list --state all --search fam-mxzm --limit 20` | exit `0`, no matching pull request |
| `bd show --json fam-mxzm` | exit `0`, Bead remains `OPEN`, P1 |
| Review report path before writing | absent |
| `git diff --check` on reviewed tracked paths | exit `0` |

The worktree contains unrelated Gamification, Sync, schema, migration, generated, and verification files. Their presence was not treated as fam-mxzm acceptance evidence.

### SHA-256 anchors

The following hashes were captured before writing this report and remained unchanged after the focused test and Biome runs.

| Path | SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-mxzm-shopping-run-completion.md` | `0713ef15c2acf5d4c5477a572021e876481d15e4a070c0bda49977eb72e9d8b3` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` | `87323c94f72999430438023fea4adc78fe618d468bea3e99bfb64bb1e13a75b3` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts` | `7183544a7121e6cb974da9568b847ad89aaab96bf838c56c6c47fcf5a0994342` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` | `f4f0aa546be0954f69e0ba62a954e9de5fb6c967f8cbc1e14d7d04949f229ec2` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx` | `f3e3482add46e46e460fa082003a199ca34080638f235babd4d0ebd8f6c1f843` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | `10c14936aefc204fab136bb7e2b51ad0d4810d461592234b9c89786696d73845` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | `cb238b8dea3a9dc4f1c0bb89bcfb6b37e5ae2d35222c63f7fe4e5ebaeeccb6dd` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` | `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d` |

## Evidence review

| Requirement | Result | Evidence |
| --- | --- | --- |
| Run ID and Operation ID before transfer | **GO, local** | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts:226` creates both IDs before `append` at line 409. Domain validation is at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts:92-95`. |
| Nonempty atomic transfer Evidence | **GO, local** | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts:99-134,196-228` rejects empty, mismatched, and duplicate IDs. The SQLite suite verifies Evidence follows inventory legs at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts:212-223`. |
| Transfer rollback | **GO, local** | The focused SQLite suite injects failures into inventory, history, and source tombstone writes at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts:225-257`. It compares all affected tables before and after rollback. |
| Retry identity | **NARROW GO, local only** | The local retry path uses persisted Evidence as the anchor at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts:212-217`. The test confirms no new IDs or duplicate rows at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts:343-363`. It does not prove cross-device or remote Operation-ID replay. |
| Concurrent identical completion | **GO, local** | SQLite `BEGIN IMMEDIATE` plus the exclusive queue serializes the two calls. The focused test verifies one Run, one Operation, two Evidence rows, two history rows, and six outbox rows at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts:491-516`. |
| Reverse and restore | **GO, local Source state** | `applyShoppingRunCounteraction` retains the Run ID and logical key at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts:448-580`. The focused test verifies the same Run through reverse, retried reverse, and restore at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts:396-453`. Physical transfer reversal and shared command delivery remain open. |
| `shopping_history` exclusion | **GO, local** | `findShoppingRunForItems` joins `shopping_run_evidence`, not history, at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts:306-338`. The history-only test proves no Run or Evidence is reconstructed at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts:365-394`. |
| Generic negative movement exclusion | **NARROW GO, local path** | The sole production caller is the explicit `handleCompleteRun` path in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.tsx:279-294`. A direct generic `out` transaction creates no Run, Evidence, or Operation at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts:518-529`. Broader inventory runtime coverage remains outside this leaf. |
| Local query invalidation | **STATIC GO, runtime open** | The hook invalidates the required `shopping_list_items`, `fridge_items`, and `transactions` keys at `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts:449-455`, plus derived shopping keys. The focused tests do not assert the declared `mockInvalidateQueries`; shared registration and end-to-end invalidation remain open. |
| SQL36 static shape | **STATIC GO, execution open** | `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql:6-49` declares the Run identity, counts, nonempty array constraints, duplicate-ID checks, revision index, and source state. Lines 51-57 declare RLS read policy and grants. Lines 64-263 declare `public.apply_shopping_run`, payload checks, membership check, source row update, Source Evidence insert, and shared command call. No database execution was performed. |
| Focused tests | **GO** | `bun run test /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` exited `0`: 3 suites, 46 tests passed. Existing React `act(...)` warnings appeared. |
| Biome | **GO** | `bunx biome check /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx /Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` exited `0`: six files checked, no fixes applied. |

## Source revision parity finding

**Open and blocking for complete leaf acceptance.**

The local TypeScript schema declares nullable `source_revision` at `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts:157-186`. The generated SQLite migration used by `/Volumes/Programme/github/family_app/fam/test/node-sqlite-adapter.ts` creates `shopping_runs` without that column at `/Volumes/Programme/github/family_app/fam/drizzle/local/20261124085401_purple_sebastian_shaw/migration.sql:45-63`.

The author report records the attempted runtime `source_revision` read. That focused run exited `1` because the generated SQLite schema lacked the column. The runtime access was then reverted, and the final 46-test run passed without exercising `source_revision`.

This is a real parity gap, not a test failure in the final run. The required repair belongs to the schema and generated migration workflow, which this review was forbidden to change.

## SQL36 and cross-surface open gates

The static SQL file is present and has the requested shape. The following checks remain explicitly open:

- Applying SQL36 to PostgreSQL.
- PostgreSQL schema constraints, RLS, privileges, seeds, and RPC behavior.
- Projection failure handling and proof that Source success survives a projection error.
- SQL savepoint or equivalent recovery behavior around the shared command call.
- `projection_pending` persistence and retry.
- SQLite migration generation and clean local schema parity.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- Generated database types.
- Shared Source Registry integration.
- Outbox registration for Source operations.
- Push dispatcher, Pull mapping, cursor ordering, source-revision application, and reconciliation.
- Reverse and restore delivery through shared sync.
- Household membership-loss row and cursor purge.
- Full pull after household rejoin.
- Query registration and runtime invalidation beyond the local hook calls.
- Cross-device identity and retry behavior.
- Native, UI end-to-end, membership, Task 8.2, Task 11.2, and Release 1 checks.

The SQL36 function comment says the shared handler may return `projection_pending`, but this review did not execute the function or accept that behavior from static text.

## Owner-boundary notes

- The canonical local identity remains `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts::shopping_runs`.
- No second Shopping Run table file exists in the reviewed owner path.
- `shopping_history` remains a history record, not Source Evidence.
- The sole production hook caller is the explicit Shopping List completion handler.
- Shared files, generated files, migration previews, and other Gamification paths were already dirty. This review did not attribute them to fam-mxzm.
- The author hook diff also removes the prior local streak recording and celebration calls. This review does not accept that separate behavior change as evidence for the Shopping Source contract; it needs its own owner decision or regression evidence before merge.

## Final review statement

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no failing focused local behavior after the reported repair. It found one concrete open parity gap: the generated SQLite migration omits `source_revision`; all database, sync, projection, membership, query-runtime, native, and release checks remain open.

### Validation record

- `bun run test ...` exact three-file command: exit `0`, 46 tests passed.
- `bunx biome check ...` exact six-file command: exit `0`, no fixes.
- `git diff --check` reviewed tracked paths: exit `0`.
- Author report hash before and after review: `0713ef15c2acf5d4c5477a572021e876481d15e4a070c0bda49977eb72e9d8b3`.
- Reviewed author-path hashes stayed unchanged.
- No database, migration apply, generated-type, full-suite, or release command ran.

Risk: the narrow local Source behavior is supported, but the missing generated SQLite `source_revision` column and every cross-surface gate prevent complete leaf acceptance.
