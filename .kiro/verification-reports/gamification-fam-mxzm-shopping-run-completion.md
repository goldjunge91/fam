# fam-mxzm Shopping Run completion report

## Status and scope

This report covers tasks.md line 3.1, Shopping Run Source behavior owned by fam-mxzm.

The resumed work preserved the existing dirty worktree. No commit, push, reset, clean, stash, discard, migration edit, or generated-type edit was performed.

Changed or completed within this item:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-mxzm-shopping-run-completion.md`

The domain files were already untracked and present when this session resumed after the previous model stopped. The hook, tests, and local schema were already dirty at resume. SQL36 was absent at resume and was created in this session.

These paths were not changed by this item: shared Command files, Registry, Sync, Cooking, SQL 30/31/32/99, migrations, generated database types, tasks.md, Beads, and unrelated paths.

## Implemented behavior

- A Shopping Run ID and Operation ID are created before the first transfer mutation.
- One Run ID is attached to every transfer leg, local history row, Evidence row, and Operation row.
- A nonempty transfer requires matching Evidence, transfer-leg, and Inventory Item IDs.
- Inventory and ledger mutations are appended before Source Evidence is persisted in the same exclusive transaction.
- A later failure rolls back inventory, ledger, history, Evidence, Operations, source tombstones, and outbox writes together.
- Empty input returns before database access and creates no IDs or outcome.
- A completed source row with matching persisted Evidence is a retry no-op. It creates no new IDs, inventory rows, history rows, Evidence rows, or Operations.
- Concurrent identical completions serialize through the existing exclusive transaction and produce one Run.
- `shopping_history` stores a Run reference but remains explicitly non-Evidence. A history-only row cannot reconstruct a Run.
- Reverse and restore retain the same Run ID and Logical Source Key. Repeated counteractions reuse the stored Operation result.
- The Source contract uses `shopping_run_completed` in household scope.
- The local identity remains `src/lib/db/schemas/shopping.ts::shopping_runs`.
- The owned SQL36 declaration contains `source_revision`, the `source_revision,id` ordering index, nonempty transfer constraints, duplicate-ID validation, household-member RLS read policy, and `public.apply_shopping_run` for complete, reverse, and restore.
- The completion hook invalidates `shopping_list_items`, `fridge_items`, and `transactions` for the household, along with existing local derived keys.
- A focused exclusion test proves an independent generic negative inventory movement creates no Shopping Run outcome. UI checkbox, sheet-open, item-history-only, empty-run, rollback, and unrelated movement paths do not call the completion mutation.

## Validation commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `git rev-parse HEAD origin/main` | 0 | Both were `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git log origin/main -1 --oneline` | 0 | `935540dd docs: finalize gamification implementation plan`. |
| `bd show fam-mxzm` | 0 | Bead is OPEN, P1, and owns the Shopping Source contract. |
| `gh pr list --state all --limit 20 --search fam-mxzm` | 0 | No matching pull request was returned. |
| `bun run test src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` before resumed edits | 0 | 3 suites, 45 tests passed. |
| The same focused `bun run test` command after an attempted source_revision runtime read | 1 | Expected gate: generated SQLite test schema had no `source_revision` column. Runtime access was reverted. |
| The same focused `bun run test` command after the revert and test repair | 0 | 3 suites, 46 tests passed. |
| `bunx biome check src/features/shopping-list/domain-logik/shopping-run.ts src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/lib/db/schemas/shopping.ts` | 0 | 6 files checked. No fixes applied. |
| `git diff --check` on the owned Shopping paths | 0 | No whitespace errors. |
| SQL36 marker validation for `public.shopping_runs`, `source_revision`, `public.apply_shopping_run`, and `shopping_runs_member_read` | 0 | Static declaration markers passed. No database execution was performed. |

The React hook test still prints existing React `act(...)` environment warnings. They do not fail the focused run.

## Hashes and provenance

`HEAD` hashes for tracked owned paths before the prior implementation work:

- `src/features/shopping-list/hooks/use-complete-shopping-run.ts`: `4a0ad5485781886bea2f275362cbe16201dddcb213e91767f934ba784aa5c855`
- `src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`: `dd0fdd351a1ec2b6949b071e1274ac80278713d359c0b09df0546fdebcecc17f`
- `src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`: `5a76227cae8c11f8465e780d92473e28559f823fd72c47f2fdc044eaef8f2fc0`
- `src/lib/db/schemas/shopping.ts`: `27f9e3fa44bd91e55ca5dd35e6cc6c16052b73aebe9f13831d08ca69f14c8084`

The two domain files were absent from HEAD but already existed as untracked files at resume. SQL36 was absent from HEAD and absent at resume. Their exact resume hashes were not present in the interrupted session transcript. Final hashes are:

- `src/features/shopping-list/domain-logik/shopping-run.ts`: `87323c94f72999430438023fea4adc78fe618d468bea3e99bfb64bb1e13a75b3`
- `src/features/shopping-list/domain-logik/shopping-run.test.ts`: `7183544a7121e6cb974da9568b847ad89aaab96bf838c56c6c47fcf5a0994342`
- `src/features/shopping-list/hooks/use-complete-shopping-run.ts`: `f4f0aa546be0954f69e0ba62a954e9de5fb6c967f8cbc1e14d7d04949f229ec2`
- `src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`: `f3e3482add46e46e460fa082003a199ca34080638f235babd4d0ebd8f6c1f843`
- `src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`: `10c14936aefc204fab136bb7e2b51ad0d4810d461592234b9c89786696d73845`
- `src/lib/db/schemas/shopping.ts`: `cb238b8dea3a9dc4f1c0bb89bcfb6b37e5ae2d35222c63f7fe4e5ebaeeccb6dd`
- `supabase/schemas/36_gamification_shopping.sql`: `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d`

## Explicitly open checks

The following checks remain open by instruction and were not claimed as implemented:

- Applying SQL36 to PostgreSQL.
- PostgreSQL RLS, privilege, seed, RPC, and projection-failure tests.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- SQLite migration generation and parity. The TypeScript schema declares `source_revision`, but the generated SQLite test schema does not currently contain that column. Runtime reads and writes therefore remain open.
- Shared Outbox registration, Push dispatch, Pull mapping, cursor handling, source-revision application, reconciliation, and cross-device behavior.
- Shared Registry integration and any shared Sync or entity metadata.
- Query registration and end-to-end invalidation behavior beyond the local completion hook.
- Household membership-loss purge, cursor purge, and full-pull-on-rejoin behavior.
- Remote `projection_pending` behavior and proof that a Projection failure preserves Source success.
- Native runtime behavior, checkbox and sheet lifecycle checks, and UI-level end-to-end checks.
- Full typecheck and full test suite. Only the required focused tests and Biome checks ran.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The review checked transaction ordering, retry anchoring, reverse and restore state transitions, duplicate IDs, history exclusion, generic negative movement exclusion, query-key invalidation, SQL36 markers, forbidden path status, and whitespace. The final focused tests, Biome check, static SQL marker check, and diff check passed after that review.

## Risk and handoff

The local Source behavior and focused evidence are complete within the fam-mxzm owner boundary. The SQL36 file is declarative only. Database, migration, generated-schema, shared Sync, Query, membership, projection, and runtime acceptance require later owner work.
