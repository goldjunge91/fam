# fam-xdyu Inventory Consume repair

Both Inventory Consume integrity defects are repaired within the owned paths. Focused TypeScript tests and static SQL checks pass; database runtime gates remain open.

## Result

- Work item: `it_28e4f8ba`
- Scope: fam-xdyu Inventory Consume Undo and Redo integrity
- Repository: `/Volumes/Programme/github/family_app/fam`
- Verification batch timestamp: `2026-11-25T04:26:02+01:00`
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Bead state at start: `fam-xdyu`, `OPEN`, P1
- Dependency: `fam-fgbx`
- Matching pull request search: no result from `gh pr list --state all --search 'fam-xdyu Inventory Consume' --limit 20`

The independent review at `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-independent-review.md` was read before implementation. The author handoff at `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-completion.md` was also read.

## Scope and protected paths

Changed only these four existing owned paths and this new repair artifact:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-xdyu-inventory-consume-repair.md`

Inspected but did not change:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts::transactions`

The local transaction schema already contains the Consume provenance checks and indexes. Its hash is unchanged, so no local schema edit was needed for these two cross-row integrity defects.

Not changed:

- Shared Command, Registry, Outbox, Push, Pull, Realtime, Query, Projection, or account-lifecycle paths.
- Shopping, Meal Plan, Cooking, Recipe, or other Source paths.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- Migrations and `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- Tasks, Beads, and the prior author report.

No commit, push, reset, clean, stash, discard, migration apply, or generated-type edit was performed.

## F-01 repair: safe Consume Undo after deletion or waste

The defect allowed a deleted local or remote row to be treated as if the Consume had removed all stock. That could overwrite an unknown remaining quantity.

### Local repair

`/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` now reads the Consume row's persisted `created_at`. When the current item is deleted, local Undo proceeds only when:

- The persisted quantity is exactly zero.
- The Consume row has a valid timestamp.
- No same-item transaction exists at or after the Consume timestamp.

Otherwise the mutation rejects with `Der Consume-Undo ist nach einer zwischenzeitlichen Bestandsänderung nicht sicher.`. A Consume that itself depleted the item remains undoable because the exact zero state has no later ledger entry.

### Remote repair

`/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` now rejects a deleted current item when:

- Its persisted quantity is not zero.
- The original Consume has no server insertion sequence.
- Any later same-item transaction has a greater `sync_sequence`.

The server uses `sync_sequence`, not client event time, to identify later persisted ledger state. The exact full-depletion case still restores the original Consume quantity and clears the tombstone.

### Regression coverage

- Local test rejects Undo after a later deleted item state while preserving the Outbox boundary.
- SQL test rejects Undo after a later Delete and after a later Waste.
- Both SQL tests assert that the item quantity remains zero and no Undo row is written.

## F-02 repair: exact persisted Undo validation before remote Redo

The defect allowed Redo to accept an Undo row without comparing its persisted quantity to the original Consume.

`/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` now validates the selected persisted Undo row with `is distinct from` checks for:

- `consume_action = 'undo'`.
- `type = 'in'`.
- `quantity = original_transaction.quantity`.

The existing relation, household, item, reversal, and Consume Operation ID predicates remain in place. The original Consume quantity still drives the Redo amount, so the stable Consume Operation ID and reversal semantics remain unchanged.

Regression coverage includes:

- A local mutation test that rejects a persisted Undo quantity smaller than the original Consume.
- A SQL test that inserts a structurally valid but incorrectly sized Undo row through the member-visible transaction path, calls Redo, and asserts:
  - Redo raises `P0001`.
  - The current quantity remains unchanged.
  - No Redo transaction is written.

## Four-step repair proof

Each defect was implemented, tested green, disabled in isolation, observed red, reinstated, and tested green again.

### F-01 local proof

| Step | Exact command | Exit | Evidence |
| --- | --- | ---: | --- |
| Implemented | `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'verweigert Consume-Undo nach einer späteren Löschung trotz gelöschtem Artikel'` | 0 | Focused regression passed after reinstatement. |
| Repair disabled | Same command after replacing only the new local deleted-state guard with the former unconditional result calculation. | 1 | Test received a resolved `hh-1` instead of a rejection. |
| Reinstated | Same command after restoring only the local guard. | 0 | One focused test passed; 35 were skipped. |

### F-01 SQL proof

| Step | Exact command | Exit | Evidence |
| --- | --- | ---: | --- |
| Implemented | `assertions=$(grep -Ec "^select (is|ok|throws_ok|set_eq|results_eq|has_table|has_function|has_index|has_column)[[:space:]]*\\\\(" supabase/tests/32_inventory_consume_atomic.test.sql) && test "$assertions" = 39 && grep -Fq "Consume-Undo ist nach einer zwischenzeitlichen Bestandsänderung nicht sicher" supabase/schemas/08_inventory.sql && grep -Fq "later_transaction.sync_sequence > original_transaction.sync_sequence" supabase/schemas/08_inventory.sql` | 0 | Guard present. |
| Repair disabled | Same command after removing only the SQL08 F-01 guard. | 1 | Required guard text and comparison were absent. |
| Reinstated | Same command after restoring only the SQL08 F-01 guard. | 0 | Guard present; focused SQL assertion count remained 39. |

### F-02 local proof

| Step | Exact command | Exit | Evidence |
| --- | --- | ---: | --- |
| Implemented | `bun run test src/features/inventory/use-inventory-mutations.test.tsx -t 'verweigert Consume-Redo mit einer falsch großen Undo-Menge'` | 0 | Focused malformed-Undo regression passed after reinstatement. |
| Repair disabled | Same command after removing only `undo.quantity !== original.quantity` from the local validation. | 1 | Test reached the item read and failed with an unrelated undefined-row error instead of the expected validation error. |
| Reinstated | Same command after restoring only the exact quantity comparison. | 0 | One focused test passed; 35 were skipped. |

### F-02 SQL proof

| Step | Exact command | Exit | Evidence |
| --- | --- | ---: | --- |
| Implemented | `assertions=$(grep -Ec "^select (is|ok|throws_ok|set_eq|results_eq|has_table|has_function|has_index|has_column)[[:space:]]*\\\\(" supabase/tests/32_inventory_consume_atomic.test.sql) && test "$assertions" = 39 && grep -Fq "undo_transaction.consume_action is distinct from 'undo'" supabase/schemas/08_inventory.sql && grep -Fq "undo_transaction.type is distinct from 'in'" supabase/schemas/08_inventory.sql && grep -Fq "undo_transaction.quantity is distinct from original_transaction.quantity" supabase/schemas/08_inventory.sql` | 0 | All three checks present. |
| Repair disabled | Same command after removing only the SQL08 exact Undo validation block. | 1 | At least one required comparison was absent. |
| Reinstated | Same command after restoring only that validation block. | 0 | All three checks present; focused SQL assertion count remained 39. |

The SQL proof is static only. No database reset, migration application, or pgTAP runtime execution was performed.

## Verification commands

The final checks ran after both repairs were reinstated. The final batch timestamp recorded above is the handoff timestamp for these checks.

The exact final static SQL command was:

```sh
assertions=$(grep -Ec "^select (is|ok|throws_ok|set_eq|results_eq|has_table|has_function|has_index|has_column)[[:space:]]*\\(" supabase/tests/32_inventory_consume_atomic.test.sql) && test "$assertions" = 39 && grep -Fq "Consume-Undo ist nach einer zwischenzeitlichen Bestandsänderung nicht sicher" supabase/schemas/08_inventory.sql && grep -Fq "later_transaction.sync_sequence > original_transaction.sync_sequence" supabase/schemas/08_inventory.sql && grep -Fq "undo_transaction.consume_action is distinct from 'undo'" supabase/schemas/08_inventory.sql && grep -Fq "undo_transaction.type is distinct from 'in'" supabase/schemas/08_inventory.sql && grep -Fq "undo_transaction.quantity is distinct from original_transaction.quantity" supabase/schemas/08_inventory.sql && printf 'SQL static checks passed: assertions=%s; F-01/F-02 guards present\\n' "$assertions"
```

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run test src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.test.ts src/features/inventory/use-inventory-transactions.test.ts` | 0 | 3 suites passed; 61 tests passed; 0 snapshots failed. |
| `bunx biome check src/features/inventory/use-inventory-mutations.ts src/features/inventory/use-inventory-mutations.test.tsx src/features/inventory/domain/consume-contract.ts src/features/inventory/domain/consume-contract.test.ts` | 0 | 4 files checked; no fixes. |
| `git diff --check` | 0 | No whitespace errors. |
| Focused SQL static check | 0 | 39 pgTAP assertions counted; F-01 and F-02 SQL guards present. |
| `bun run typecheck` | 2 | Only protected dirty-work errors remained. No error was reported in the owned mutation or domain files. |

The final focused test log was `test_2311_25-11-26.log` in the project test-log output.

The typecheck errors remain in protected dirty paths:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-move.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.test.ts`

## Baseline and final hashes

The baseline was captured before repair edits. Existing dirty paths were preserved.

| Path | Baseline SHA-256 | Final SHA-256 | Provenance |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` | `d7ea5e82f20672634dc6328b882c021c33e1ee31bfb08f124c1ecc2c3ac8b0e6` | `0cd994ee0c481611dac84a5b95ce7d3aab09fd07a9ad5e5a3686bf6900e16666` | Existing dirty file, modified by this repair |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx` | `d027b75fd7485a76afb28bab6e0a1e516ee99a122e3a0dcdd74053eaf9f0b3a7` | `cc856372a71670542185c61e6172f0b9824c78d731bf6a5fa59add50825f8909` | Existing dirty file, modified by this repair |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.ts` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` | `ad4148cdf9e312b9dab1cd27ff88a0d986c4f7cbe9aaf58d46d1e69949a5dca5` | Pre-existing untracked file, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/inventory/domain/consume-contract.test.ts` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` | `ccaed813f44f290b37c3e55e24557e0660f84b4c670fbeec1c34c2cc27b6f3fd` | Pre-existing untracked file, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | `3413520a6670eeef8d3e59f5dcbe2613a9dc9f7d3d08d7056f85dc368018e817` | Pre-existing dirty file, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql` | `0299ff88bd0edcfcd82737eea5fe0168f3adde0915193a18ef52c146ee8befb3` | `def382faf9e86f77aea46a93b368dd8fa0db0135b8837c23b0a038085a242955` | Existing dirty file, modified by this repair |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/32_inventory_consume_atomic.test.sql` | `bbbe0383ad1da607df847b8d2f3d012333ace1f3f0aec0a4cfc6cebd5de1093f` | `5333f39040fe74e41c05061f6a7247207c3e3e76f42e78be9c8305bb03c525d8` | Pre-existing untracked file, modified by this repair |

The repair artifact itself is new and was created at the absolute path named by the work item.

## Open gates and residual risk

These checks remain `not-executed/open` by scope or because they require the local database and shared owners:

- PostgreSQL schema application and `bun run db:reset`.
- `bun run db:diff`; no migration was generated.
- `bun run db:types`; generated types were not changed.
- `bun run test:db`; pgTAP, SQL runtime, RLS, privilege, and seed checks.
- Local SQLite schema and migration runtime checks.
- Outbox transaction runtime beyond the focused hook mocks.
- Push, Pull, cursor, revision apply, conflict reconciliation, and cross-device retry behavior.
- Realtime hint handling and the no-direct-outcome-apply decision.
- Query-key registration and runtime invalidation beyond existing hook assertions.
- Household membership-loss purge, cursor purge, and full-pull rejoin behavior.
- Shared Command and Registry integration.
- Projection, `projection_pending`, Projection retry, and Source-success preservation.
- Account and Household Participation checks.
- Native Dev Client and runtime checks.
- Release and final acceptance gates.

The repository typecheck remains red only in protected dirty Shopping and shared Sync/Inventory fixtures listed above. The SQL fixes have static and focused test evidence, but hosted or local PostgreSQL execution is still required before database runtime acceptance.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional defect within the owned paths. It confirmed that full-depletion Undo still restores the exact original quantity, later same-item ledger state blocks deleted Undo, remote Redo checks persisted Undo action/type/quantity, stable Consume Operation IDs remain unchanged, and no protected path was edited.

Skipped: database, RLS, SQLite runtime, migration, generated-type, Sync, Query, Projection, native, and release checks remain open. Residual risk is limited to those unexecuted integration surfaces and the protected pre-existing typecheck failures.
