# Gamification Round 5: fam-mxzm Shopping Run leaf 3.2

## Verdict and scope

This report is the evidence artifact for tasks.md leaf 3.2, Shopping-Run examples and counteractions.

The existing accepted fam-mxzm Source tests already cover every requested local example. No test repair was necessary. This item therefore added only this report and did not change the existing focused tests or production files.

The evidence is narrow and local. It does not accept the complete leaf or any later database, synchronization, projection, or runtime gate.

### Requested examples

| Leaf 3.2 example | Focused evidence | Result |
| --- | --- | --- |
| Nonempty successful transfer | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`, `commits inventory, ledger, history, source tombstones and outbox together`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`, `creates one source command for a non-empty atomic transfer` | Pass, local |
| Empty run | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`, `erzeugt für einen leeren Run keinen Outcome`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`, `rejects empty or item-less runs as non-completions` | Pass, local |
| Rollback | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`, parameterized failures for the second inventory insert, history insert, and source tombstone | Pass, local |
| Lost-response Retry | The SQLite test `behält bei einem Retry nach verlorener Antwort denselben Run und Outcome` verifies no new UUID, one Run, one completion operation, two Evidence rows, and two history rows | Pass, local |
| Fachliche correction | The SQLite test `reverses and restores the same persisted Shopping Run source` verifies `reverse`, the same Run ID, and the same logical source | Pass, local |
| Redo or Restoration | The same SQLite counteraction test verifies `restore` returns the persisted Run to `active` and records one `restore` operation | Pass, local |
| Item-level history exclusion | The SQLite test `rekonstruiert keinen Run aus einer reinen Item-Historie` inserts history without Source Evidence and verifies no Run or Evidence is reconstructed | Pass, local |
| Checkbox exclusion | `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.test.tsx`, `hakt Artikel im Einkaufsmodus ab`, verifies the checkbox calls only the toggle mutation and not completion | Pass, screen test |
| Completion-sheet opening exclusion | The screen test `öffnet das Transfer-Sheet ohne einen Shopping-Run zu erzeugen` verifies sheet opening does not call completion | Pass, screen test |
| Later Shopping Session | The SQLite test `erzeugt für eine spätere Einkaufssitzung eine neue Run-ID` verifies `generated-1` and `generated-11` are separate Runs | Pass, local |

The existing SQLite suite also verifies concurrent identical completions serialize to one local Run and one completion operation. A generic negative inventory movement creates no Shopping Run, Evidence, or Operation.

## Binding contract and owner boundary

The live `fam-mxzm` Bead defines this Source contract:

- Entity: `shopping_run_completed`.
- Scope: `household`.
- Local identity: `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts::shopping_runs`.
- Remote relation: `public.shopping_runs`, declared in `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- Source actions: `shopping_run.complete`, `shopping_run.reverse`, and `shopping_run.restore`.
- `shopping_history` is history only. It is not Source Evidence.
- The Source Run ID remains stable through local retry, correction, and restoration.
- A later shopping session receives a new Run ID.

The focused test paths reviewed for this item are:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.test.tsx`.

No second Shopping Run table or duplicate Source path was created. No SQL file, migration, generated type, shared Command, Registry, Sync, Outbox, Pull, Push, Query, or other Source path was changed.

```mermaid
flowchart LR
  A[Explicit completion] --> B[Nonempty transfer]
  B --> C[Persist Run and Source Evidence]
  C --> D[Reverse same Run]
  D --> E[Restore same Run]
  A -. empty, checkbox, sheet, history .-> X[No Source outcome]
  C -. later session .-> N[New Run ID]
```

## Repository state and provenance

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `git rev-parse HEAD origin/main` | 0 | Both resolved to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `git log origin/main -1 --oneline` | 0 | `935540dd docs: finalize gamification implementation plan`. |
| `git status --short --untracked-files=all` | 0 | 270 entries existed before this report. The dirty tree included pre-existing Gamification, schema, migration, generated, test, and report work. |
| `git diff --stat` | 0 | 46 tracked files; 7,582 insertions and 527 deletions before this report. |
| `bd show --json fam-mxzm` | 0 | Bead remains OPEN, P1, with the Shopping Source contract and owner paths. |
| `gh pr list --state open --search fam-mxzm --limit 20 --json number,title,state,headRefName,baseRefName` | 0 | Returned `[]`; no related open PR. |
| `git diff --check` on the six reviewed source and test paths | 0 | No whitespace errors. |

The current worktree is on `main`. No reset, clean, stash, discard, commit, push, migration edit, or generated-type edit was performed.

## SHA-256 hashes

The following hashes were captured before writing this report. The existing source and test files were unchanged by this item.

| Path | Provenance | SHA-256 |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts` | Existing untracked Source test | `7183544a7121e6cb974da9568b847ad89aaab96bf838c56c6c47fcf5a0994342` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx` | Existing dirty hook test | `f3e3482add46e46e460fa082003a199ca34080638f235babd4d0ebd8f6c1f843` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts` | Existing dirty SQLite test | `10c14936aefc204fab136bb7e2b51ad0d4810d461592234b9c89786696d73845` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.test.tsx` | Existing dirty screen test | `5521fe4da05a727582a4b828251f9a760453bc427e696ddae8a5a5bff930ee03` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts` | Existing untracked Source domain | `87323c94f72999430438023fea4adc78fe618d468bea3e99bfb64bb1e13a75b3` |
| `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts` | Existing dirty Source hook | `f4f0aa546be0954f69e0ba62a954e9de5fb6c967f8cbc1e14d7d04949f229ec2` |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-mxzm-3-2-source-tests.md` | New report created by this item; final artifact hash is recorded in the structured worker handoff | Self-hash omitted to avoid a self-referential digest. |

## Focused validation

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/features/shopping-list/screens/shopping-list-screen.test.tsx` | 0 | Four suites passed; 64 tests passed; zero snapshots. Existing React `act(...)` environment warnings appeared in the hook test and did not fail the run. |
| `bunx biome check src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/features/shopping-list/screens/shopping-list-screen.test.tsx src/features/shopping-list/domain-logik/shopping-run.ts src/features/shopping-list/hooks/use-complete-shopping-run.ts` | 0 | Six files checked; no fixes applied. |
| `git diff --check -- src/features/shopping-list/domain-logik/shopping-run.test.ts src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts src/features/shopping-list/screens/shopping-list-screen.test.tsx src/features/shopping-list/domain-logik/shopping-run.ts src/features/shopping-list/hooks/use-complete-shopping-run.ts` | 0 | No whitespace errors. |

Only targeted `bun run test` and Biome commands ran. `bun test` and the full test suite were not run.

## Explicitly open gates

This report claims only focused local and screen-test evidence. The following gates remain `not-executed/open`:

### Database, RLS, privileges, and SQL

- PostgreSQL application of `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- PostgreSQL constraints, seeds, RLS, privileges, membership authorization, and `public.apply_shopping_run` execution.
- Source-Evidence ordering and `projection_pending` recovery through the remote command boundary.
- `bun run test:db` and all pgTAP checks.

### SQLite and generated output

- Generated SQLite migration parity. The accepted 3.1 review records that the generated migration omits nullable `source_revision`, although the TypeScript schema declares it.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- Local migration generation, clean-schema parity, and nullable `source_revision` runtime reads.
- Generated database types.

### Shared Local-first integration

- Shared Registry and Entity metadata.
- Outbox operation registration, Push dispatch, Pull mapping, cursor ordering, source-revision application, and reconciliation.
- Reverse and restore delivery through shared synchronization.
- Realtime hints, membership-loss purge, cursor purge, and full-pull-on-rejoin.
- Cross-device retry and remote Operation-ID serialization.

### Query, projection, and runtime

- Shared Query registration and end-to-end invalidation beyond the local hook calls.
- Projection jobs, retry recovery, and preservation of Source success after Projection failure.
- Native runtime, UI end-to-end runtime, checkbox lifecycle outside the focused screen test, and completion-sheet native runtime.
- Full typecheck, full suite, Task 8.2, Task 11.2, independent review, and Release-1 acceptance.

Static declarations and focused local tests do not close these gates.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review confirmed that the existing owner tests cover all leaf 3.2 examples: nonempty transfer, empty run, rollback, Retry, correction, Redo, item-history exclusion, checkbox exclusion, sheet-opening exclusion, and a later session with a new Run ID. The focused four-suite run and six-file Biome check passed. The generated SQLite `source_revision` parity gap and every database, RLS, Sync, Query, projection, runtime, membership, cross-device, and release gate remain open.

## Handoff

This item created the required report only. Existing Shopping-owned focused tests were preserved because they already covered the requested leaf examples. No tasks.md checkbox, Bead, SQL30/31/32/99 file, migration, generated type, shared path, or unrelated report was changed.

Skipped or not checked: PostgreSQL apply, pgTAP, RLS, privileges, seeds, SQLite migration generation, generated types, shared Registry, Outbox, Push, Pull, cursor, revision application, reconciliation, Query runtime, membership purge, projection recovery, cross-device runtime, native runtime, full typecheck, full suite, independent review, and release checks. Risk: this is narrow local evidence only; complete leaf acceptance remains open.
