# Independent review: fam-evls Recipe Publication

Verdict: **NO-GO for this leaf**.
The focused tests pass, but two contract gaps remain in the local Source write and RPC validator.

## Scope

- Work item: `it_0daa356e`.
- Bead: `fam-evls`, live state `OPEN`.
- Review date: 2026-11-25 CET.
- Review mode: independent, report-only, no source changes.
- Allowed write: this report only.
- Review target: Recipe Publication paths, SQL35, focused evidence, hashes, status, and open gates.
- Excluded ownership: Private Meal Log, other Source files, shared Command, Registry, Sync, SQL30/31/32/99, migrations, generated types, tests, tasks, Beads, and author reports.

The broad dirty worktree existed before this review. The reviewer preserved all existing changes.

## Live baseline and status

- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Branch: `main`.
- Open pull requests: none returned by the live `gh pr list` check for `fam-evls`.
- The author report records the same baseline and final HEAD.
- The author report records no commit, push, reset, clean, stash, discard, or overwrite.
- Live `git diff --check` returned exit `0`.

## Verification performed

The exact focused command was rerun:

```text
bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx
```

Result:

- Exit code: `0`.
- Suites: `3 passed`.
- Tests: `29 passed`.
- The full test suite was not run.
- `bun test` was not run.

The test evidence is useful, but it does not execute Supabase SQL, RLS, remote RPCs, or Sync.

## Verified positive behavior

### Full final-save Evidence snapshot

The current implementation creates a normalized snapshot in
`/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`.

The snapshot includes these fields:

- Recipe ID and Household ID.
- Title and root preparation instructions.
- Component IDs and names.
- Item IDs and component targets.
- Product or sub-component targets.
- Quantities and units.
- Preparation step IDs and text.
- Timer metadata.

The screen builds the final snapshot after real local IDs exist in
`/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`.
The focused screen test checks instructions, product target, quantity, unit, and step text.
The SQLite test checks stored instructions, quantity, unit, and timer metadata.

`isCompleteRecipePublication` rejects incomplete components, items, targets, quantities, units, and steps.
Unchanged template copies, drafts, previews, roots, edits, and partial attempts do not create completion Evidence.

### Atomic local save

`saveRecipePublicationAggregate` uses
`enqueueMutationStepsInExclusiveTransaction` in
`/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`.

The focused SQLite test triggers a child-step failure. It confirms that recipe rows, publication rows, Evidence, operation rows, Outbox rows, and Outbox history roll back together.

### Stable identity and retry behavior

The screen stores Publication and new Recipe IDs in refs.
The identity is created before the first final-save attempt.
The domain test confirms distinct Publication and Operation IDs.
The SQLite test confirms an unchanged retry is idempotent.
A changed snapshot rejects with `operation_payload_mismatch`.

### Withdrawal and restoration

The domain keeps one logical Source Key across completion, reversal, and restoration.
The SQLite test keeps one Publication ID and records `complete`, `reverse`, and `restore` operations.
The Recipe delete and restore hooks call the local counteraction boundary.

## Findings

### F-01, P1: Local Source fields are declared but not persisted

`persistRecipePublicationCompletion` inserts only the base columns into `recipe_publications`.
The insert is in
`/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`.
It omits these declared Source fields:

- `source_revision`.
- `logical_source_key`.
- `payload_digest`.
- `projection_state`.
- `timezone_revision`.

The local schema declares these fields in
`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`.
Their defaults are `0`, empty text, empty text, `projection_pending`, and `1`.

`createRecipePublicationRecord` computes `sourceRevision: 1`, but the insert does not write it.
Therefore, a new local Publication starts with `source_revision = 0`.
It also starts with an empty local Source Key and empty local digest.

The Evidence table stores the logical Source Key and digest separately.
The Bead still names `recipe_publications` as the local Source table.
The cursor contract is `source_revision,id`.
The local Source row therefore cannot provide the required first revision or Source identity.

Counteractions update state and `last_operation_id` only.
They do not advance `source_revision` or repair the omitted Source fields.

This is a leaf-level defect, not only an unexecuted integration gate.
It remains after the local migration and runtime gates are later completed.

### F-02, P1: SQL35 does not validate all required final-save fields

The helper in
`/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
validates title, arrays, component IDs, item targets, quantities, units, and step text.
It does not require or type-check root `instructions`.
It does not require or type-check `timerMinutes` on preparation steps.

The TypeScript path always includes those snapshot properties.
The authenticated `public.publish_recipe` RPC remains a direct trust boundary.
A direct RPC caller can therefore submit a structurally accepted snapshot without those fields.
That Evidence does not satisfy the full final-save snapshot contract.

The SQL helper also does not model the TypeScript `active` filtering semantics.
The UI currently sends only active rows, so this mismatch is not exercised by the focused tests.

## Static SQL review

The SQL file contains the expected structural elements:

- Household-scoped `recipe_publications`.
- Stable generated logical Source Key.
- State, digest, revision, and timezone checks.
- Household-member read RLS.
- Revoked direct table writes.
- Authenticated execution for `public.publish_recipe`.
- Source row insertion before the shared projection command.
- Stable Publication ID for publish, withdraw, and republish.

This static structure is positive evidence only.
SQL35 was not loaded into a database during this review.

## Owner boundary and downstream gates

The following items remain open by the author report and the live source state.
They are not silently treated as implemented.

| Gate | Current evidence | Status |
|---|---|---|
| Supabase schema load | SQL35 exists as source only | Open |
| RLS and privileges | Static SQL only | Open |
| `public.publish_recipe` runtime | No RPC execution | Open |
| Local SQLite migration | The current generated migration does not contain the newer local Source fields | Open |
| `bun run db:diff` | Not run for this leaf | Open |
| `bun run db:reset` | Not run for this leaf | Open |
| `bun run db:types` | Not run for this leaf | Open |
| Recipe publish Outbox operation | No `recipe.publish`, `recipe.withdraw`, or `recipe.republish` operation exists in the current shared Entity/Outbox contract | Open downstream integration |
| Push dispatcher | No `public.publish_recipe` dispatch exists in the current Recipe path | Open downstream integration |
| Pull mapping and revision apply | Not executed | Open downstream integration |
| Realtime and reconciliation | Not executed | Open downstream integration |
| Projection pending and failure recovery | Not executed | Open |
| Membership-loss purge and rejoin full pull | Not executed | Open |
| Query invalidation runtime | Existing keys are `['recipes', householdId]`, `['recipe-detail', recipeId]`, and `['sync-status']`; runtime behavior was not exercised | Open |
| Typecheck, Biome, native build, device runtime | Not run | Open |

The shared Outbox, Push, Pull, Registry, and Query integration belongs to the downstream owner.
Their absence is recorded as an open handoff, not assigned to fam-evls.

## Hash and ownership check

The current hashes match the final hashes recorded by the author report.
The existing `use-recipes.test.tsx` hash also remains unchanged from the author baseline.

| Absolute path | Current SHA-256 |
|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` | `108dfd3586f4db448cbb0077e5396e9db50a843dc299979a6aca86641657c95` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts` | `30755fc3af67332bea04ed839595867ec69587886fa1c2df3729a99e4af25995` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` | `d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.test.tsx` | `9d89c4c933abfe1b2eef37db317422516171d7bdbb3a956df063456104bad671` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | `2dcfbf55450075700bb3b2d4044c37181468d26131e84c0f22b514205383a56d` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx` | `6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883` |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | `5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | `a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` | `3be516092ae7898f931e98be9d98e946726cd602afe219c59621023dd2ebd26b` |

No source, test, schema, migration, generated-type, Bead, or author-report file was edited by this review.

## Final decision

**NO-GO for fam-evls only.**
The 29 focused tests support the domain, UI, retry, reversal, and rollback claims.
F-01 breaks the local Source cursor and identity contract.
F-02 leaves the final-save snapshot validator incomplete at the RPC boundary.
The downstream and runtime gates remain open for later owners and release acceptance.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.
The strict review found F-01 and F-02.

Not checked: live Supabase execution, RLS, migrations, generated types, Sync, Query runtime, projection recovery, membership purge, device runtime, typecheck, Biome, native build, and broad tests.
Risk: the report is a narrow leaf review and does not establish Release-1 acceptance.
