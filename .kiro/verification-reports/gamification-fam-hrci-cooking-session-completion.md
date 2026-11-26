# Verification report: fam-hrci Cooking Session completion

Cooking Session completion now has durable local Evidence and a default RPC dispatcher. The dedicated SQL contract adds household-scoped remote Evidence, reversal/restoration, idempotent retries, and strict no-evidence rejection.

## Contract and scope

- Work item: `it_e9f0ffa3`, Implement tasks.md 2.1 Cooking Session completion.
- Owner: `fam-hrci`.
- Acceptance artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-completion.md`.
- Budget: 50 minutes.
- Repository: `/Volumes/Programme/github/family_app/fam`.
- Main and `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- No commit, push, reset, clean, stash, discard, or overwrite occurred.
- Existing dirty work remains in place.

The binding Cooking handoff remains:

```text
entity_name=cooking_session_completed | scope=household | technical_id=cooking_sessions.id | remote_relation=public.cooking_sessions (SQL declared here, DB execution not-executed/open) | local_table=src/lib/db/schemas/cooking-sessions.ts::cooking_sessions (not-executed/open) | revision_column=source_revision | cursor_key=source_revision,id | outbox_operation=cooking_session.complete/cooking_session.reopen/cooking_session.recomplete | push_dispatcher=public.complete_cooking_session (declared here, DB execution not-executed/open) | pull_mapping=public.cooking_sessions->cooking_sessions (not-executed/open) | realtime_decision=household-hint-scoped-pull-no-direct-outcome-apply | query_key=['gamification','household-source','cooking_session_completed',householdId] (not-executed/open) | purge_rule=membership-loss-purges-household-row-and-cursor-and-rejoin-starts-full-pull
```

The shared Command, Registry, Outbox, Sync, Pull, and Query-Key owners remain unchanged.

```mermaid
flowchart LR
  UI[Cooking Mode] --> E[Durable local Evidence]
  E --> R[complete_cooking_session]
  R --> C[Shared Source Command]
  C --> O[Source Outcome]
  C -. projection_pending .-> E
```

## Implemented behavior

### Cooking Session domain

`/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`

- Creates one stable Cooking Session ID at session start.
- Persists the session in encrypted account storage.
- Reuses the session for remounts and repeated starts of the same unfinished recipe session.
- Writes final Evidence before dispatching the Source command.
- Uses `cooking_session_completed` with household scope.
- Computes the explicit completion time and household Domain Day.
- Carries a positive timezone revision in Evidence and command payloads.
- Uses the real `public.complete_cooking_session` RPC by default.
- Keeps the local Source result when the RPC returns `projection_pending`.
- Keeps the operation ID and payload stable for retries.
- Rejects reusing one ID for Evidence and its Operation ID.
- Implements `reopen` as Source reversal.
- Implements `recomplete` as Source restoration.
- Keeps the same logical Source ID through both counteractions.
- Keeps opening, remount, step changes, background return, and a Finished screen without Evidence as non-completions.

The existing Cooking screen caller was already dirty at baseline. It already used the Cooking Session domain and no longer called `recordActivity`; this turn preserved that caller and its focused tests.

### Remote Cooking Source schema

`/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`

- Declares `public.cooking_sessions` with stable `id`.
- Stores household, recipe, actor, completion time, Domain Day, state, revision, operation, Evidence, and sync fields.
- Adds household-member read RLS.
- Denies direct client writes.
- Grants only `SELECT` and RPC execution to authenticated clients.
- Declares `public.complete_cooking_session`.
- Validates membership, recipe household ownership, timestamps, timezone revision, payload, and Evidence identity.
- Locks the logical Source key with an advisory transaction lock.
- Reuses stored command results for identical Operation ID and payload.
- Rejects changed payloads with the same Operation ID.
- Writes Source Evidence before calling the shared Source Command boundary.
- Uses operation-specific Evidence rows for counteractions and second-device no-ops.
- Preserves the same `cooking_sessions.id` through reversal and restoration.
- Returns `projection_pending` from the shared boundary without rolling back Source Evidence.
- Keeps a second device on one logical Source Outcome.

### Focused tests and Evidence

`/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts`

- Covers explicit completion.
- Covers opening, remount, and step-change exclusions.
- Covers missing-Evidence rejection.
- Covers reversal and restoration.
- Covers retry with unchanged Operation ID, Evidence ID, and payload digest.
- Covers two devices sharing one logical Source key.
- Covers a later cooking session receiving a new Session ID.
- Covers `projection_pending` retention and RPC payload mapping.

`/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql`

- Defines focused pgTAP checks for the Cooking table and RPC.
- Covers direct-write denial, membership, completion, retry, two devices, reversal, restoration, later sessions, and no-Evidence rejection.
- The SQL test file was added but not executed. Runtime acceptance remains open.

## Baseline and end hashes

The baseline was captured before editing. Existing Cooking screen paths were already modified before this work.

| Path | Baseline SHA-256 | End SHA-256 | Provenance |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` | `7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911` | `67c0230c5d1a88bd6bcc78785efd79d0132cb655d57829455921451a3bd3ebc3` | existing untracked, modified |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` | `9db07302501ee58a906c5fc1066bd8c26b82f6bad65d530aa3b0160aae1d3f34` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | existing untracked, modified |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | pre-existing dirty, preserved |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | pre-existing dirty, preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | missing | `65ac134fc41ac16e6c6b623278c1edbe0a0e4bf1e4609fad791e6b74b1edfee4` | new |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` | missing | `6661508032c6faac82600d3ea993794f0125a9b08c24f980615334d6ff1213f3` | new |
| `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-completion.md` | missing | created by this report | new |

`HEAD` and `origin/main` remained equal at `935540dd24387a0ab5abcdbd293ddddd428f0f76`.

## Commands and exits

All commands ran from `/Volumes/Programme/github/family_app/fam` unless stated otherwise.

| Command | Exit | Result |
| --- | ---: | --- |
| `bd show fam-hrci` | 0 | Read the bound item, acceptance path, and conductor decision. |
| Baseline `git status --short --untracked-files=all; git diff --stat; git rev-parse HEAD origin/main; shasum -a 256 ...` | 0 | Recorded dirty-tree state, revisions, and baseline hashes before edits. |
| `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | Baseline: 2 suites, 22 tests passed. |
| `bunx biome check src/features/recipes/domain/cooking-session.ts src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.tsx src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | Final targeted formatting and import checks passed. |
| `git diff --check -- <owned paths>` | 0 | No whitespace errors on owned paths. |
| `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | Final targeted run: 2 suites, 24 tests passed. |
| `bun run typecheck` | 2 | Blocked by pre-existing dirty Inventory and Shopping type errors. No Cooking path appeared in the reported errors. |
| `git rev-parse HEAD origin/main` | 0 | Both remained `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| Final `shasum -a 256` on owned code, SQL, and test paths | 0 | Hashes recorded above. |
| Final `git status --short --untracked-files=all` | 0 | 205 dirty entries remain. Existing unrelated work was preserved. |

## Explicitly open and not executed

The following checks remain open. Static declarations and focused TypeScript tests do not close them.

- `bun run test:db` was not run. Its package script expands `supabase/tests/*.test.sql`, which would run the full database suite instead of one targeted file.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` was not executed.
- `bun run db:diff` was not run. No migration was generated.
- `bun run db:reset` was not run.
- `bun run db:types` was not run. `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` was not edited.
- Remote SQL execution and hosted Supabase checks were not run.
- SQL 34 runtime behavior, RLS behavior, privileges, idempotency, Source revision, and savepoint fault injection remain open.
- Local SQLite path `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` remains intentionally absent and `not-executed/open`.
- Local SQLite migrations, generated database types, Outbox operations, Push dispatch, Pull mapping, cursor handling, revision apply, and reconciliation remain `not-executed/open`.
- The shared Registry and Sync files remain untouched and open for `fam-fzdc`.
- Query-Key registration and invalidation remain `not-executed/open`.
- Realtime remains a household hint for Pull. Direct outcome application is not implemented here.
- Membership-loss purge and rejoin full-pull behavior remain `not-executed/open`.
- Two-device runtime validation remains open. The domain and SQL test cases are static or mocked evidence only.
- Projection failure runtime validation remains open. The domain test covers the `projection_pending` response shape, but no database fault injection ran.
- Native iOS and Android runtime checks were not run.

## Strict pre-final check

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional allowed-path defect after the final targeted Biome and test run. The known risks are the unexecuted database and Local-first surfaces, plus unrelated pre-existing typecheck failures.

Skipped or not checked: database runtime, RLS execution, SQLite, Sync, Query invalidation, Realtime, membership purge/rejoin, migrations, generated types, and native runtime. Risk: these surfaces remain open and require their named later owners or a targeted database environment.
