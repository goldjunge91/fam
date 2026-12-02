# Gamification Round 5: fam-mxzm Shopping Run Source leaf 3.1

## Decision and scope

This report covers only tasks.md leaf 3.1, Shopping Run Source wiring owned by fam-mxzm.

The existing narrow Shopping Source implementation was already present in the resumed worktree and had accepted local evidence. This continuation did not redo that repair. It ran the requested focused verification and created this evidence artifact.

No product source, test, schema, migration, generated type, task, Bead, shared Sync, Registry, Outbox, Pull, Push, Query, or unrelated Source path was changed in this continuation. The only new path is this report:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-mxzm-3-1-source-leaf.md`

The tasks.md checkbox remains unchanged. The live Bead `fam-mxzm` remains open and owns the Shopping Source contract.

## Binding contract

The live Bead contract and tasks.md leaf 3.1 define these boundaries:

- Source entity: `shopping_run_completed`.
- Scope: `household`.
- Local identity: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts::shopping_runs`.
- Remote relation: `public.shopping_runs` in `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- Revision and cursor handoff: `source_revision`, then `(source_revision, id)`.
- Source actions: `shopping_run.complete`, `shopping_run.reverse`, and `shopping_run.restore`.
- Remote dispatcher: `public.apply_shopping_run`, still unexecuted.
- `shopping_history` is history only and is not Source Evidence.
- Shared Registry, local mirror generation, Outbox, Push, Pull, Realtime, reconciliation, membership purge, and Query integration remain later owner work.

The accepted local behavior remains bounded to the owner scope:

- A Shopping Run ID and Operation ID are created before the first transfer mutation.
- One Run ID flows through transfer legs, local history rows, Source Evidence rows, and operation rows.
- Only a nonempty transfer with at least one Inventory Item qualifies.
- Inventory and ledger legs precede local Source Evidence persistence inside one exclusive transaction.
- A later failure rolls back the local run, evidence, operation, history, list, inventory, ledger, and outbox writes together.
- Local retry lookup uses persisted Source Evidence. It does not reconstruct a run from `shopping_history`.
- Reverse and restore preserve the same Run ID and Logical Source Key.
- The local hook invalidates the Shopping List, Inventory, Transactions, and existing derived keys.
- The old direct streak path is not used after the local commit.
- Checking, sheet opening, cancellation, empty runs, failed transfers, rollback, item-history-only rows, and unrelated inventory movement do not create a Shopping Run outcome.

Cross-device behavior is a later shared Sync acceptance gate. The local identity and logical key are ready for that handoff, but this item does not claim remote multi-device execution.

```mermaid
flowchart LR
  UI[Explicit Shopping completion] --> ID[Run ID and Operation ID]
  ID --> TX[Exclusive local transfer]
  TX --> LEGS[Inventory and ledger legs]
  LEGS --> EV[Nonempty Source Evidence]
  EV --> CMD[Later Source dispatch]
  TX -. failure .-> RB[Rollback all local writes]
  EV --> RR[Reverse or restore same Run ID]
```

## State and provenance

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Check | Exit | Result |
| --- | ---: | --- |
| `git log origin/main -1 --oneline` | 0 | `935540dd docs: finalize gamification implementation plan` |
| `git rev-parse HEAD origin/main` | 0 | Both resolved to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git status --short --untracked-files=all` | 0 | Pre-existing dirty Gamification, schema, migration, generated, test, and report paths were present and preserved. |
| `git diff --stat` | 0 | 46 tracked files, 7,412 insertions, 527 deletions in the pre-existing dirty tree. |
| `bd show fam-mxzm` | 0 | P1 Bead remains `OPEN`; the Shopping Source owner paths and acceptance contract are present. |
| `gh pr list --state open --search fam-mxzm --limit 20 --json number,title,state,headRefName,baseRefName` | 0 | Returned `[]`; no related open PR. |

The pre-existing dirty tree is not evidence of this item. No destructive Git command was run. No commit or push was run.

## Owned paths and hashes

The following paths were unchanged during this continuation. Baseline and final SHA-256 values match.

| Path | Provenance | Baseline SHA-256 | Final SHA-256 |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` | Existing untracked Source domain | `87323c94f72999430438023fea4adc78fe618d468bea3e99bfb64bb1e13a75b3` | `87323c94f72999430438023fea4adc78fe618d468bea3e99bfb64bb1e13a75b3` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts` | Existing untracked Source test | `7183544a7121e6cb974da9568b847ad89aaab96bf838c56c6c47fcf5a0994342` | `7183544a7121e6cb974da9568b847ad89aaab96bf838c56c6c47fcf5a0994342` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` | Existing dirty hook | `f4f0aa546be0954f69e0ba62a954e9de5fb6c967f8cbc1e14d7d04949f229ec2` | `f4f0aa546be0954f69e0ba62a954e9de5fb6c967f8cbc1e14d7d04949f229ec2` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx` | Existing dirty hook test | `f3e3482add46e46e460fa082003a199ca34080638f235babd4d0ebd8f6c1f843` | `f3e3482add46e46e460fa082003a199ca34080638f235babd4d0ebd8f6c1f843` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | Existing dirty SQLite-focused test | `10c14936aefc204fab136bb7e2b51ad0d4810d461592234b9c89786696d73845` | `10c14936aefc204fab136bb7e2b51ad0d4810d461592234b9c89786696d73845` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | Existing dirty local schema | `cb238b8dea3a9dc4f1c0bb89bcfb6b37e5ae2d35222c63f7fe4e5ebaeeccb6dd` | `cb238b8dea3a9dc4f1c0bb89bcfb6b37e5ae2d35222c63f7fe4e5ebaeeccb6dd` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` | Existing untracked declarative schema | `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d` | `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d` |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-mxzm-shopping-run-completion.md` | Existing accepted completion evidence | `0713ef15c2acf5d4c5477a572021e876481d15e4a070c0bda49977eb72e9d8b3` | `0713ef15c2acf5d4c5477a572021e876481d15e4a070c0bda49977eb72e9d8b3` |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-mxzm-shopping-source-repair.md` | Existing ownership-block report | `19e2f6a0555f17c51b366a82501d9400e109ee8dca7da1fcbf4ef33b08edfe40` | `19e2f6a0555f17c51b366a82501d9400e109ee8dca7da1fcbf4ef33b08edfe40` |

The new report path was absent at baseline and is now created as an untracked evidence artifact.

## Focused verification

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | 0 | Three suites passed; 46 tests passed; no snapshots. Existing React `act(...)` environment warnings appeared in the hook suite and did not fail the run. |
| `bunx biome check src/features/shopping-list/domain-logik/shopping-run.ts src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/lib/db/schemas/shopping.ts` | 0 | Six owned files checked; no fixes applied. |
| `git diff --check -- src/features/shopping-list/domain-logik/shopping-run.ts src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/lib/db/schemas/shopping.ts supabase/schemas/36_gamification_shopping.sql` | 0 | No whitespace errors in the selected tracked paths. |

Only focused tests and Biome were used for product verification. No full suite and no `bun test` were run.

## Open checks and exclusions

The following gates remain explicitly `not-executed/open`. Static source text and focused local tests do not close them:

### SQLite and generated output

- The local schema declares nullable `shopping_runs.source_revision`.
- The generated SQLite migration used by the test adapter still omits `source_revision`.
- The configured generator writes shared global output. That output belongs to fam-fzdc and was not generated or edited here.
- `bun run db:diff` was not run.
- `bun run db:reset` was not run.
- `bun run db:types` was not run.
- SQLite migration generation, registration, clean-schema parity, and nullable-column runtime reads remain open.

### PostgreSQL, RLS, privileges, seeds, and RPC

- SQL36 was not applied to PostgreSQL.
- Constraint execution for nonempty transfers, matching IDs, source state, revisions, and sync revisions remains open.
- RLS, privileges, membership authorization, seeds, and `public.apply_shopping_run` execution remain open.
- The Source Evidence-before-projection ordering and `projection_pending` recovery behavior remain open.
- No `bun run test:db` command ran.

### Shared Local-first integration

- Shared Registry registration remains open.
- Shared Entity metadata, Outbox operations, Push dispatch, Pull mapping, cursor ordering, source-revision application, and reconciliation remain open.
- Reverse and restore delivery through shared synchronization remains open.
- Membership-loss row and cursor purge, rejoin full-pull, and Realtime hint behavior remain open.
- Cross-device retry and remote operation serialization remain open.

### Query and runtime surfaces

- Shared Query registration and end-to-end invalidation remain open beyond the local hook calls.
- Projection jobs, retry, and preservation of Source success after projection failure remain open.
- Native runtime, checkbox lifecycle, sheet lifecycle, and UI end-to-end checks remain open.
- Full typecheck, full test suite, release acceptance, and the independent review gate remain open.

The following exclusions were verified by the existing accepted local evidence and remain within scope:

- Checking items without explicit completion does not create a Source outcome.
- Opening the completion sheet does not create a Source outcome.
- Cancelling the completion does not create a Source outcome.
- Empty runs do not create a Run ID or Source outcome.
- Failed or rolled-back transfers do not leave local run Evidence.
- Item-level `shopping_history` rows do not reconstruct a Run.
- Generic inventory movement does not create a Shopping Run outcome.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The review found no new owner-scoped gap supported by live evidence. The accepted local implementation already covers stable Run identity, nonempty atomic Evidence, retry anchoring, Reversal, Restoration, and non-completion exclusions. The known `source_revision` SQLite parity gap belongs to the shared local-mirror generator handoff and remains open. All database, RLS, Sync, Query-runtime, membership, projection, native, cross-device, and release gates remain open.

## Handoff and risk

This item produced the required report only. No product code was changed because the accepted narrow Shopping Source implementation was already present, and the only live remaining parity finding is outside the fam-mxzm owner boundary.

Skipped or not checked: database apply, pgTAP, generator, migration, generated types, shared Registry/Sync/Outbox/Pull/Push, Query runtime, membership purge, projection recovery, cross-device runtime, native runtime, full typecheck, full suite, and release checks. Risk: complete leaf acceptance still depends on the shared SQLite `source_revision` handoff and all cross-surface gates.
