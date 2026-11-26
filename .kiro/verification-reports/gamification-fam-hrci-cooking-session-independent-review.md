# Independent review: fam-hrci Cooking Session leaf

## Verdict

**NO-GO for the bounded fam-hrci Cooking Session leaf.**

The local Cooking domain and caller provide useful static evidence. The focused tests and Biome check pass. The leaf does not pass this independent review because the project typecheck reports an error in the owned Cooking domain, the SQL RPC has a nullable-action validation gap, and the author’s complete status manifest is not reproducible from the supplied report. Database, SQLite, Sync, Query, Realtime, membership, and native evidence remains open as the author reported.

This verdict is limited to fam-hrci. It does not accept Task 8.2, Task 11.2, the shared Command or Registry, shared Sync, Query-Key integration, or release readiness.

## Review identity and scope

- Work item: `it_1b2cec30`, Independently review fam-hrci Cooking Session leaf.
- Live Beads state: `fam-hrci` is `OPEN` at P1.
- Live task marker: `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:130` remains `[ ] 2.1`.
- Writable path for this review: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-independent-review.md` only.
- Author report: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-hrci-cooking-session-completion.md`.
- No Cooking code, Shopping code, shared Command, Registry, Sync, SQL 30/31/32/99, migration, generated type, test, task, Bead, or author-report file was changed by this review.
- No commit, push, reset, clean, stash, discard, overwrite, database command, or broad test suite was run.

Read-only inputs included:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- Live `bd show --json fam-hrci` metadata.
- The author completion report.
- The bounded Cooking domain, caller, focused tests, SQL 34, and Cooking pgTAP artifact.
- Shared Command and Registry reports only as dependency evidence.

## Repository state and provenance

The live repository state was read before writing this report.

| Check | Result |
| --- | --- |
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git log origin/main -1 --oneline` | `935540dd docs: finalize gamification implementation plan` |
| Open fam-hrci PR search | `gh pr list --state all --search fam-hrci --limit 10` returned no rows |
| Independent status capture | 206 lines at `2026-11-25T01:45:51Z` UTC |
| Author report status claim | 205 dirty entries |
| Current tracked diff summary | 44 files, 7,206 insertions, 423 deletions |
| Current `git diff --check` on owned paths | exit `0` |

The author report gives a count but no complete baseline or end status manifest artifact. The current count is 206, not the reported 205. A concurrent dirty-tree change may explain the difference, but the missing full manifest prevents attribution and prevents an exact no-drift conclusion for excluded paths.

The author’s exact relevant hash table was independently checked against the current files:

| Path | Author baseline SHA-256 | Author end SHA-256 | Current SHA-256 | Result |
| --- | --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` | `7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911` | `67c0230c5d1a88bd6bcc78785efd79d0132cb655d57829455921451a3bd3ebc3` | `67c0230c5d1a88bd6bcc78785efd79d0132cb655d57829455921451a3bd3ebc3` | end matches |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.test.ts` | `9db07302501ee58a906c5fc1066bd8c26b82f6bad65d530aa3b0160aae1d3f34` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | `95c05b23cef7e1c2927c482ebe72538e7792d76def7428b195adbeade20c0bbb` | end matches |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | `4a06864ce0927ee7a4cd7110a63dfdb546b458d7febb94179fb10b9f762d6ef2` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.test.tsx` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | `58858496fbf1393b82c2159ea8e7e89996e25bcb0fac1b3bf053b13849dc6304` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | missing | `65ac134fc41ac16e6c6b623278c1edbe0a0e4bf1e4609fad791e6b74b1edfee4` | `65ac134fc41ac16e6c6b623278c1edbe0a0e4bf1e4609fad791e6b74b1edfee4` | end matches |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql` | missing | `6661508032c6faac82600d3ea993794f0125a9b08c24f980615334d6ff1213f3` | `6661508032c6faac82600d3ea993794f0125a9b08c24f980615334d6ff1213f3` | end matches |

The baseline hashes for the two files that were missing before the author work cannot be independently recomputed now. The end hashes are exact and current.

## Positive static evidence

### Cooking domain and caller

`/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts`:

- Creates a stable Cooking Session ID at `startSession`.
- Persists account data through `getEncryptedAccountStorage`, which uses a per-account MMKV instance, a SecureStore-held encryption key, and AES-256.
- Reuses active, reopened, and pending-completion sessions for the same household and recipe key.
- Persists completion Evidence and its retry command before dispatch.
- Uses `cooking_session_completed`, household scope, the explicit completion timestamp, and a positive timezone revision.
- Stores the same completion operation, Evidence ID, and payload for retries.
- Creates new operation IDs for Reopen and Re-complete while retaining the same session and logical source identity.
- Does not dispatch for opening, remount, step changes, or Reopen/Re-complete without completion Evidence.
- Leaves a pending command when dispatch fails or returns `projection_pending`.

`/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/cooking-mode-screen.tsx`:

- Creates the Cooking domain for the signed-in account.
- Starts a session before the Plus Cooking flow.
- Calls completion only from the explicit final action.
- Keeps the Finished screen closed when completion rejects.
- Calls Reopen and Re-complete through the domain.
- Contains no canonical `recordActivity()` call.

The screen paths were already dirty according to the author baseline and their hashes remained unchanged.

### SQL 34 static shape

`/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` statically provides:

- `public.cooking_sessions` with stable `id`.
- Household and recipe foreign keys.
- State, timestamp order, source revision, and sync revision checks.
- Household-member read RLS.
- Revoked direct table rights and explicit `SELECT` grants.
- A `security definer` `public.complete_cooking_session` RPC with an empty search path.
- Membership and recipe-household validation.
- Evidence payload identity checks.
- Logical-source advisory locking.
- Command-result reuse for identical operation and payload digest.
- Source Evidence before the shared Command call.
- Reopen and Re-complete using the same Cooking Session ID.
- Propagation of the shared Command result, including `projection_pending`.

The local SQLite path `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` remains intentionally absent and open under the handoff contract.

## Blocking findings

### F-01: owned Cooking domain fails the project typecheck

The author report says the typecheck was blocked only by unrelated Inventory and Shopping errors. The independent command found an additional owned-path error:

```text
bun run typecheck
exit 2
src/features/recipes/domain/cooking-session.ts(242,7): error TS2367: This comparison appears to be unintentional because the types 'OperationId' and 'StableGamificationId' have no overlap.
```

The error is in `assertDistinctOperationAndEvidence`, where the branded `operation.operationId` is compared directly with `evidence.evidenceId`. The focused Jest runner transpiles and executes this code, so all 24 tests can pass while the TypeScript project check fails.

The same typecheck also reports pre-existing or parallel Inventory and Shopping errors. Those remain unrelated. The Cooking error is not unrelated and must be resolved before this leaf can claim a clean typecheck boundary.

### F-02: SQL RPC accepts a null action through three-valued logic

At `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql:93`, the RPC validates:

```sql
if p_action not in ('complete', 'reopen', 'recomplete') then
```

For `p_action = null`, PostgreSQL evaluates the predicate to `null`, so the exception is skipped. The later `case` at lines 123-127 maps any value other than `complete` or `reopen` to the shared `restore` action. The transition checks also use equality predicates that remain `null` for a null action.

After a legitimate Reopen, a caller can therefore supply a null action with the restoration payload. The Cooking RPC can update the row to `completed` and route a `source_outcome.restore` command instead of rejecting the invalid action. The static branch is enough to establish the validation defect. The unexecuted pgTAP file does not cover it.

The guard should explicitly reject null, for example with `if p_action is null or p_action not in (...)`, and the action-to-state mapping should remain closed over the accepted values.

## Additional open findings

### F-03: local Domain Day is device-derived and caller-overridable

`domainDayFor` in `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts` uses the supplied or device-resolved IANA timezone. `CompleteCookingSessionInput` also accepts `domainDay` directly without checking it against `completedAt`, and `timezoneRevision` defaults to `1`.

The shared server Command boundary is expected to validate the authoritative Household timezone revision and Domain Day later. That validation was not executed here. The local domain therefore provides only provisional time evidence, not proof of the authoritative Household Day. A device timezone mismatch can leave durable local Evidence pending after server rejection.

### F-04: test evidence is illustrative, not runtime acceptance

The 24 focused tests use in-memory persistence, mocked dispatchers, and a mocked Cooking screen domain. The two-device test clones one memory snapshot and records commands in a test Map. It does not execute two devices, a remote logical-source lock, or a real Source outcome.

The `projection_pending` test exercises the TypeScript RPC response mapping with a mocked RPC client. It does not fault the database projection boundary. The SQL test file is untracked and was not executed.

## Independently verified commands

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | 2 suites, 24 tests passed |
| `bunx biome check src/features/recipes/domain/cooking-session.ts src/features/recipes/domain/cooking-session.test.ts src/features/recipes/screens/cooking-mode-screen.tsx src/features/recipes/screens/cooking-mode-screen.test.tsx` | 0 | 4 files checked, no fixes |
| `bun run typecheck` | 2 | Owned Cooking error plus unrelated Inventory and Shopping errors |
| `git diff --check -- <six bounded owned paths>` | 0 | No whitespace errors |
| `git rev-parse HEAD origin/main` | 0 | Both equal `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `shasum -a 256 <six bounded owned paths>` | 0 | Current values match author end hashes |
| `git status --short --untracked-files=all` | 0 | 206 lines at independent capture; no full author manifest exists |
| `gh pr list --state all --search fam-hrci --limit 10` | 0 | No matching PR rows |
| `bd show --json fam-hrci` | 0 | Live Bead remains open |

## Five evidence classes and explicitly open checks

The independent review preserves the author’s open status. Static SQL and TypeScript do not close these checks:

1. **Schema, constraints, and seeds:** SQL 34 is statically read. Schema load, seed recognition, and generator acceptance were not run.
2. **RLS and privileges:** SQL policy and grants are statically plausible. pgTAP, direct-write denial, membership, foreign-account, and privilege execution were not run.
3. **SQLite and migration:** The intended local path is absent. SQLite schema, local migration generation, DB reset, and generated database types were not run.
4. **Outbox, Push, Pull, cursor, revision apply, and reconciliation:** These paths remain owned by later infrastructure and were not implemented or executed for Cooking.
5. **Query-Key and invalidation:** The handoff key is documented only. Registration and invalidation were not implemented or executed.

Also open:

- `bun run test:db` and `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-cooking.test.sql`.
- `bun run db:diff`, `bun run db:reset`, and `bun run db:types`.
- SQL 34 runtime RPC behavior, RLS, grants, idempotency, source revision, savepoint fault isolation, and projection recovery.
- Real two-device convergence and retry behavior.
- Realtime hint handling, membership-loss purge, and rejoin full-pull behavior.
- Shared Registry and Sync integration.
- Query invalidation and local cursor behavior.
- Native iOS and Android runtime checks.
- Task 8.2, Task 11.2, Source Registry, shared Sync, and release acceptance.

## Final scope statement

The bounded Cooking source has a credible local contract and passing focused illustrative tests. It does not currently meet a narrow independent GO because an owned typecheck error and an SQL action-validation defect remain, while all database and Local-first evidence classes are open and the author’s exact status manifest cannot be reproduced.

Skipped or not checked: database runtime, pgTAP, RLS execution, SQLite, migrations, generated types, Outbox, Push, Pull, cursor/revision apply, reconciliation, Query invalidation, Realtime, membership purge/rejoin, real two-device execution, fault injection, native runtime, Task 8.2, Task 11.2, Registry, Sync, and release checks. Residual risk remains in the unexecuted server and Local-first surfaces, plus the unresolved dirty-tree manifest delta.
