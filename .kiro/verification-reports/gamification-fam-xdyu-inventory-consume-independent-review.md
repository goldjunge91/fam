# Independent Review: fam-xdyu Inventory Consume Repair

The repaired Inventory Consume slice remains **NO-GO**. F-02 is repaired, but local F-01 still orders later ledger state by event time instead of authoritative ledger order.

## Verdict and scope

- Verdict: **NO-GO for the bounded fam-xdyu repair only**.
- Work item: `it_7629f291`.
- Bead: `fam-xdyu`, live state `OPEN`, priority `P1`.
- Review timestamp: `2026-11-25T04:36:34+01:00`.
- Repository: `/Volumes/Programme/github/family_app/fam`.
- Writable artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-independent-review.md`.
- No source, schema, test, migration, generated type, task, Beads, Shopping, Meal Plan, Cooking, shared Command, Registry, Sync, Query, Projection, or author-report file was changed by this review.
- No commit, push, reset, clean, stash, discard, migration apply, or broad test suite was run.

The verdict covers only the two repaired Inventory Consume blockers. It does not accept the later Registry, Sync, Projection, Participation, native, or release work.

## Repository and live state

| Check | Result |
| --- | --- |
| `git rev-parse HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git rev-parse origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `git log origin/main -1 --oneline` | `935540dd docs: finalize gamification implementation plan` |
| `bd show fam-xdyu` | `OPEN`, `P1`, Inventory Source Consume with Undo and Redo |
| `gh pr list --state all --search "fam-xdyu" --limit 20` | no result |

The initial worktree already contained broad dirty work. It included Shopping, shared Sync, generated types, schemas, migrations, and many verification artifacts. The final tracked status contains the same pre-existing protected categories. The review added only the report named above.

## Sources read

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-repair.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-independent-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`

## F-01: local Undo still trusts event time

**Result: FAIL. This keeps the narrow repair at NO-GO.**

The repair correctly adds a remote guard. `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:781-794` rejects a deleted item when its quantity is not zero, the original row lacks `sync_sequence`, or any later same-item transaction has a greater `sync_sequence`.

The local guard does not use that authoritative order. `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1099-1118` reads `created_at` but not `sync_sequence`. `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1156-1164` searches for later state with `created_at >= source.created_at`.

This is unsafe under the existing transaction contract:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts:117-144` declares `transactions` append-only and uses `sync_sequence` as its remote cursor.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts:58-80` stores `sync_sequence` in the local transaction mirror.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:197-221` assigns the server insertion order independently of client event time.
- The schema comment explicitly allows an older offline event to arrive after a newer event.

Concrete failure sequence:

1. A Consume leaves quantity `0` and receives server `sync_sequence = 10` with `created_at = 2026-11-25T10:00:00Z`.
2. A later Delete or Waste receives `sync_sequence = 11`, but its offline client sends `created_at = 2026-11-25T09:00:00Z`.
3. Pull stores both transactions locally and the item remains a zero-quantity tombstone.
4. Local Consume Undo sees `created_at >= 2026-11-25T10:00:00Z` and finds no row.
5. The local path computes `resultUnits = source.quantity` at line 1172 and enqueues a restore.

The later ledger state exists, but the local mutation does not detect it. The UI and local Outbox can therefore restore inferred stock after an intervening Delete or Waste. The remote RPC may reject the later push, but that does not make the local Undo safe.

The repair needs a local test with an older `created_at` and a greater persisted `sync_sequence`. The local Undo must compare known `sync_sequence` values. If the source or ordering is not server-confirmed, the deleted-state restoration must reject ambiguous order instead of inferring safety.

The repair report's local F-01 regression only covers a deleted item whose quantity remains `3000`. It does not cover the exact full-depletion case with a later ledger row and an older event time. The remote Delete and Waste SQL cases cover the server guard statically, but they do not cover this local mirror path.

## F-02: persisted Undo validation

**Result: PASS for the bounded repair logic.**

The remote Redo path now validates the persisted Undo row at `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql:887-903`:

- `consume_action` must be `undo`.
- `type` must be `in`.
- `quantity` must equal the original Consume quantity.

The local Redo path performs the same persisted checks at `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:1432-1453`. The malformed local fixture uses `2000` for Undo and `3000` for the original Consume. The final focused test rejects it before creating an Outbox mutation.

The SQL regression inserts a structurally valid Undo with the wrong quantity. Its static assertions require Redo rejection, unchanged quantity, and no Redo row. The exact validation is present in SQL08 and the final static check passed.

This is a repair-only pass. It does not accept member-write policy, RLS, SQL runtime, or Source Evidence authorization.

## Focused verification

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Command | Exit | Independent result |
| --- | ---: | --- |
| `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | 0 | 3 suites passed, 61 tests passed, 0 snapshots failed |
| `bunx biome check src/features/inventory/use-inventory-mutations.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.ts src/features/inventory/domain/consume-contract.test.ts` | 0 | 4 files checked, no fixes |
| Focused SQL static guard and assertion check | 0 | 39 assertion lines; F-01 and all F-02 guard strings present |
| `git diff --check` | 0 | no whitespace errors |
| `bun run typecheck` | 2 | 9 errors, all in protected dirty Shopping or shared Sync fixtures |

Captured test logs are:

- `/Volumes/Programme/github/family_app/fam/test_logs/test_2311_25-11-26.log`
- `/Volumes/Programme/github/family_app/fam/test_logs/test_2312_25-11-26.log`

The typecheck errors are in these protected paths:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-move.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.test.ts`

No typecheck error was reported in the owned mutation or domain files. The repository typecheck remains red and is not accepted.

## Four-step repair proof

The repair report documents four steps for both defects:

- F-01 local: final focused regression green, guard disabled red, guard restored green.
- F-01 SQL: guard-presence static check green, guard removed static check red, guard restored static check green.
- F-02 local: final malformed-Undo test green, exact comparison removed red, comparison restored green.
- F-02 SQL: exact action/type/quantity static checks green, validation block removed red, block restored green.

The reviewer independently reran the final green 61-test command and the final SQL static check. The SQL four-step evidence is static only. No database runtime red/green proof exists. The F-02 local red step documented by the repair report reaches a later missing-item error after the comparison is removed. It proves a changed failure path, not an incorrect Redo mutation against a valid item. This limits the strength of that local mutation proof, although the final persisted validation is present.

## Hash and provenance review

The current hashes independently match the repair report's final hashes.

| Path | Repair baseline SHA-256 | Current SHA-256 | Review result |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `d7ea5e82f20672634dc6328b882c021c33e1ee31bfb08f124c1ecc2c3ac8b0e6` | `0cd994ee0c481611dac84a5b95ce7d3aab09fd07a9ad5e5a3686bf6900e16666` | matches repair final |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` | `d027b75fd7485a76afb28bab6e0a1e516ee99a122e3a0dcdd74053eaf9f0b3a7` | `cc856372a71670542185c61e6172f0b9824c78d731bf6a5fa59add50825f8909` | matches repair final |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `0299ff88bd0edcfcd82737eea5fe0168f3adde0915193a18ef52c146ee8befb3` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` | matches repair final |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` | `bbbe0383ad1da607df847b8d2f3d012333ace1f3f0aec0a4cfc6cebd5de1093f` | `5333f39040fe74e41c05061f6a7247207c3e3e76f42e78be9c8305bb03c525d8` | matches repair final |

## Owner boundaries and protected work

The repair report's changed paths stay within the fam-xdyu Source boundary:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`

The local transaction schema hash is unchanged. No duplicate Inventory Evidence table exists. The initial and final tracked status both show the pre-existing Shopping and shared Sync changes. This review did not add or edit those paths.

## Gates intentionally left open

The following gates remain `not-executed/open` and are not accepted by this report:

- PostgreSQL schema application, `bun run db:reset`, `bun run db:diff`, and `bun run db:types`.
- `bun run test:db`, pgTAP runtime, RLS, privileges, and seed checks.
- SQLite schema and migration runtime checks.
- Outbox runtime beyond focused mutation mocks.
- Push, Pull, cursor, `sync_sequence,id`, revision apply, conflict reconciliation, and cross-device retry behavior.
- Realtime hint handling and direct-outcome application decisions.
- Query-key registration and runtime invalidation beyond focused assertions.
- Household membership-loss purge, cursor purge, and full-pull rejoin behavior.
- Shared Command, Registry, and account-lifecycle integration.
- Projection, `projection_pending`, Projection retry, and Source-success preservation.
- Account and Household Participation checks.
- Native Dev Client and runtime checks.
- Task 8.2 generator acceptance.
- Task 11.2 Participation and timezone acceptance.
- Release and final acceptance gates.

## Final statement

F-02 passes the repair-only review. F-01 fails because local Undo can miss a later Delete or Waste when its event timestamp is older than the Consume timestamp, so the repair receives a narrow **NO-GO**.

Skipped or open: database runtime, RLS, SQLite, migration, generated-type, Sync, Query, Projection, native, Task 8.2, Task 11.2, release checks, and an independent replay of source-toggling steps. Residual risk is the local event-time ordering gap and all unexecuted integration gates.
