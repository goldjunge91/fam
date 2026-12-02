# Gamification Release 1 Round 5: Next-Wave Independent Review

## Verdict

**Conditional GO for a bounded six-leaf implementation wave only.**

**NO-GO for complete Source-leaf acceptance, Task 8.2, Task 11.2, or Release 1.**

The six Source Beads are independent siblings after `fam-fgbx`. Their owner paths are disjoint by the live Bead contracts. Their current evidence supports bounded implementation work, not complete acceptance.

Recommended implementation wave:

- Task `2.1`, Cooking Session Source wiring.
- Task `3.1`, Shopping Run Source wiring.
- Task `4.1`, Meal-Plan completion Source wiring.
- Task `5.1`, Inventory Consume Source wiring.
- Task `6.1`, Recipe Publication Source wiring.
- Task `7.1`, Private Meal Log Source wiring.

Each implementation item needs a fresh independent review. The review must remain limited to the item’s owner paths and current evidence. It must not accept missing database, RLS, generator, SQLite, Sync, Projection, lifecycle, runtime, or Release-1 gates.

## Review boundary

This review covers:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-followup-8-2-11-2-readiness.md`.
- Live Bead status, ownership, and dependency edges.
- The current worktree and main-branch state.
- The six Source author and independent-review artifacts.
- The proposed 30-minute implementation and 15-minute review budgets.
- The six-item ledger cap.

This review did not edit source, tests, schemas, migrations, generated types, task files, Beads, author reports, or the fam-2j83 review reports.

The only permitted output is this report:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-next-wave-independent-review.md`

## Live baseline

The live checks ran from `/Volumes/Programme/github/family_app/fam`.

| Check | Result |
|---|---|
| `HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| `origin/main` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| Main subject | `docs: finalize gamification implementation plan` |
| Branch | `main` |
| Task marker rows | 72 |
| Checked task markers | 2, `R` and `8.1` |
| Open task markers | 70 |
| Handoff records | 6 |
| Open Gamification Beads | 17 |
| Open Source Beads | 6 |
| Pull requests matching the reviewed Beads | None from live `gh pr list` |
| Worktree | Broad pre-existing dirty and untracked state |
| Target report before this review | Absent |

The worktree contains changes from several owners. The review treats those changes as protected input, not as acceptance evidence.

The current readiness report states that Task 8.2 and Task 11.2 remain open. It also records missing fresh generator, reset, type-generation, full schema, RLS, and race evidence.

## Dependency result

The live Bead graph reports this sequence:

```mermaid
flowchart LR
  A[fam-2j83 author and review] --> B[fam-fgbx static handoff contract]
  B --> S1[2.1 Cooking]
  B --> S2[3.1 Shopping]
  B --> S3[4.1 Meal Plan]
  B --> S4[5.1 Inventory]
  B --> S5[6.1 Recipe]
  B --> S6[7.1 Meal Log]
  S1 --> I[fam-fzdc shared Registry and Sync]
  S2 --> I
  S3 --> I
  S4 --> I
  S5 --> I
  S6 --> I
  I --> P[Later projections]
  P --> L[Later lifecycle and UI gates]
```

Live dependencies:

- `fam-fgbx` depends on `fam-2j83`.
- `fam-hrci` depends on `fam-fgbx`.
- `fam-mxzm` depends on `fam-fgbx`.
- `fam-6vov` depends on `fam-fgbx`.
- `fam-xdyu` depends on `fam-fgbx`.
- `fam-evls` depends on `fam-fgbx`.
- `fam-4w37` depends on `fam-fgbx`.
- `fam-fzdc` depends on all six Source Beads.

The six Source Beads have no dependency edges between one another. Their live status is `open`. The static `fam-fgbx` review has a narrow GO, but its Bead remains open. The conductor must accept that separate contract item before treating the Source wave as unblocked.

No dispatch may bypass either gate:

1. Fresh acceptance of the current `fam-2j83` author and independent review.
2. Acceptance of the bounded `fam-fgbx` static handoff contract.

The checked `R` marker does not replace the live Bead or ledger acceptance.

## Candidate implementation leaves

The six candidates below use one Source owner each. Their path sets do not overlap by the live task and Bead contracts. Shared infrastructure remains excluded.

| Task leaf | Bead | Owner paths | Current evidence | Dispatch result |
|---|---|---|---|---|
| `2.1` | `fam-hrci` | Cooking screen, Cooking Source domain, SQL34, intended Cooking local path, Source tests | Narrow repair GO only. The complete Cooking review is NO-GO. The local `cooking-sessions.ts` path is missing. | Eligible for bounded implementation only after both gates. Keep acceptance open. |
| `3.1` | `fam-mxzm` | Shopping Run hook/domain, SQL36, `shopping.ts::shopping_runs`, Source tests | Narrow local Source GO. Complete leaf is NO-GO because generated SQLite `source_revision` parity is missing. | Eligible for bounded implementation only. Do not claim Sync or SQLite completion. |
| `4.1` | `fam-6vov` | Meal-plan hook/command, SQL14 completion fields, `meal-planner.ts::meal_plans`, Source tests | Complete leaf review is NO-GO. The latest repair review covers formatter evidence only. | Eligible for bounded implementation only. Keep server and Sync gates open. |
| `5.1` | `fam-xdyu` | Inventory mutation/domain, SQL08 consume path, `inventory.ts::transactions`, Source tests | Inventory repair review is NO-GO. Local Undo still orders later state by event time instead of authoritative `sync_sequence`. | Eligible only as a repair-focused implementation slice. Add the ordering defect to its explicit scope. |
| `6.1` | `fam-evls` | Recipe screen/hooks/domain, SQL35, `recipes.ts::recipe_publications`, Source tests | Complete leaf review is NO-GO. Latest independent review is GO only for two repair defects. | Eligible for bounded implementation only. Do not accept SQL, Sync, or Projection behavior. |
| `7.1` | `fam-4w37` | Calorie API/domain, SQL09 private Meal Log path, `tracking.ts`, Source tests | Private Meal Log review is NO-GO. Latest repair review is GO only for four named repairs. | Eligible for bounded implementation only. Retry payload, invalidation, and distinct-ID gaps remain relevant. |

### Owner-path constraints for the six candidates

The six implementation workers must not edit these shared surfaces:

- `supabase/schemas/30_gamification.sql`.
- `supabase/schemas/31_gamification_commands.sql`.
- `supabase/schemas/32_gamification_participation.sql`.
- `supabase/schemas/99_privileges.sql`.
- `src/lib/database.types.ts`.
- Shared Registry and Sync files owned by `fam-fzdc`.
- `src/lib/sync/account-lifecycle.ts`, owned by `fam-ghw2`.
- Shared Command tests and the generic Command boundary, owned by `fam-2j83`.
- Duplicate local tables or alternate Source-Evidence files.

The Source workers must use the existing local identities named in `tasks.md`. They must not create second tables for Shopping Runs, Meal Plans, Inventory transactions, Recipe Publications, or private Meal Logs. Cooking and private Meal Logs currently lack proven local mirror paths. That gap is an implementation risk, not permission to change another owner’s path.

The shared Registry, Outbox, Push, Pull, Cursor, Realtime, Query invalidation, and reconciliation work remains with `fam-fzdc` after all six Source handoffs.

## Evidence and acceptance status

Current artifacts support narrow slices only:

- `fam-hrci`: action-guard repairs have a narrow GO. The complete Source leaf is NO-GO.
- `fam-mxzm`: local Run behavior has a narrow GO. Complete leaf is NO-GO due SQLite revision parity and unexecuted integration gates.
- `fam-6vov`: formatter repair has a narrow GO. Complete leaf is NO-GO.
- `fam-xdyu`: Inventory repair remains NO-GO because local Undo trusts `created_at` instead of persisted `sync_sequence`.
- `fam-evls`: two named repair defects have a narrow GO. Complete leaf is NO-GO.
- `fam-4w37`: four named repairs have a narrow GO. Complete leaf is NO-GO.

No Source Bead currently has complete five-class evidence:

1. Schema, constraints, and seeds.
2. RLS and privileges.
3. SQLite and migration.
4. Outbox, Push, Pull, Cursor, Revision Apply, and reconciliation.
5. Query keys and invalidation.

The narrow review artifacts do not close any Source task marker. They also do not accept Task 8.2, Task 11.2, or Release 1.

## Budget and ledger-cap review

The requested budget is 30 minutes for implementation and 15 minutes for independent review.

The current readiness report recommends up to 45 minutes for implementation. The proposed 30-minute budget is therefore stricter than the earlier readiness recommendation.

The 30-minute implementation budget is acceptable only for a bounded slice:

- Fix or complete the named Source owner paths.
- Reuse existing local patterns.
- Add only focused tests needed for the slice.
- Record every unexecuted integration gate as open.

Thirty minutes is not sufficient evidence for a complete Source Bead. It cannot cover the full five-class contract, local database reset, generated types, RLS, Sync, two-device behavior, recovery, or Release 1.

The 15-minute independent review budget is acceptable only for a focused review of:

- The changed owner paths.
- The matching task leaf and Bead acceptance.
- The dependency edge.
- The dirty-tree boundary.
- Focused test and generator provenance.
- Explicit open gates.

Fifteen minutes is not sufficient for a full database, runtime, native, multi-device, or Release-1 review. The reviewer must state those limits.

The six-task ledger cap supports six implementation items in one wave. It does not support six implementation items plus six simultaneously open review items if the cap counts both categories. The safe sequence is:

1. Dispatch at most the six Source implementation leaves.
2. Close or otherwise finish each implementation item with its evidence.
3. Start each review in a fresh session after its author evidence exists.
4. Reuse a freed ledger slot for the review, or run reviews in a later six-item wave.
5. Never bind a reviewer to an author session.

If the conductor’s cap counts only active implementation items, six fresh reviews may follow. The report still recommends fresh review sessions and one review per implementation item.

## Leaves that must remain parked

### Required parked gates

- Task `8.2` must remain open. The readiness report lacks a fresh coherent `db:diff`, `db:reset`, `db:types`, focused schema/RLS, and end-manifest chain.
- Task `11.2` must remain open. F-01, F-02, and the full Participation and Timezone acceptance remain unresolved.
- Task `8.3` must remain parked behind Task `8.2`.
- Task `9.1` must remain behind the Source handoffs and the later `fam-fzdc` local-mirror ownership.
- Tasks `9.2` and `9.3` must remain behind `9.1`.
- Task `10` must remain behind all six Source test leaves, Task `8.3`, and Task `9.3`.
- Task `11.1` must remain behind Task `10`.
- Tasks `11.3` through `11.7` must remain behind their stated Command, Source, Participation, and Timezone prerequisites.
- Tasks `12` through `19` must remain parked behind the Source, local mirror, Command, Participation, Projection, lifecycle, and UI gates.

### Source test leaves

The six test leaves must not be dispatched as independent acceptance items before their matching implementation leaves:

- `2.2`, Cooking examples and counteractions.
- `3.2`, Shopping examples and counteractions.
- `4.2`, Meal-Plan completion and telemetry exclusions.
- `5.2`, Inventory examples and negative exclusions.
- `6.2`, Recipe publication examples and partial-save exclusions.
- `7.2`, Private Meal Log examples and child exclusions.

They may follow their matching implementation item. Their reviews must still keep database, RLS, SQLite, Sync, Query, runtime, and multi-device gates explicit unless those checks actually run.

### Owner-conflicting work

Do not dispatch any item that would modify another owner’s surface:

- Do not let a Source worker repair the shared Command boundary or Participation files.
- Do not let a Source worker add the shared Registry or Sync integration.
- Do not let a Source worker modify generated database types or migrations by hand.
- Do not let `fam-fzdc` start before all six Source Beads are accepted.
- Do not let projections start before the integrated local mirror and Command/Participation gates.
- Do not let lifecycle or UI work start before its stated upstream graph and the Mock Gate.

## Unexecuted gates

This review did not run:

- `bun run db:diff`.
- `bun run db:reset`.
- `bun run db:types`.
- `bun run test:db`.
- Full Source SQL or RLS suites.
- Full TypeScript typecheck or repository-wide Biome checks.
- SQLite migration or clean-database verification.
- Shared Registry, Outbox, Push, Pull, Cursor, Realtime, Query invalidation, or reconciliation checks.
- Projection recovery and `projection_pending` checks.
- Membership purge, rejoin, reset, delete, export, lifecycle, native, or two-device checks.
- Hosted Supabase or production runtime checks.
- Release-gate verification.

These checks remain `not-executed/open`.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no dependency edge between the six Source Beads. It found no overlapping Source owner path in the task or Bead contracts. It found that all six Beads remain open and that every complete Source review remains open or narrowly scoped. It found that Task 8.2 and Task 11.2 require explicit continued parking.

The conservative recommendation is therefore:

- Dispatch only the six bounded implementation leaves `2.1`, `3.1`, `4.1`, `5.1`, `6.1`, and `7.1`.
- Require fresh `fam-2j83` and `fam-fgbx` acceptance before dispatch.
- Use 30 minutes for each bounded implementation and 15 minutes for each fresh review.
- Treat the six-item cap as a cap on active ledger items. Reuse slots for reviews if needed.
- Keep all parent task rows, test leaves, Task 8.2, Task 11.2, `fam-fzdc`, projections, lifecycle, UI, and Release 1 open until their own evidence exists.

Skipped: all mutating generators, database resets, type generation, product tests, database tests, and runtime checks. Risk: the proposed wave is implementation-ready only in bounded slices; no Source leaf is currently acceptance-ready.
