# fam-evls Recipe Publication completion evidence

## Scope

- Work item: `it_ab1fb970`, Implement tasks.md 6.1 Recipe Publication.
- Owner: `fam-evls`.
- Source: `recipe_contributed`.
- Scope: `household`.
- Technical identity: `recipe_publications.id`.
- Local owner: `src/lib/db/schemas/recipes.ts::recipe_publications`.
- Remote owner: `public.recipe_publications` in `supabase/schemas/35_gamification_recipe.sql`.
- Acceptance artifact: this file.

The worktree was already dirty before this item. Existing dirty work outside the listed Recipe paths remains untouched.

## Baseline

- Working directory: `/Volumes/Programme/github/family_app/fam`.
- Baseline HEAD: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Baseline `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Baseline main subject: `935540dd docs: finalize gamification implementation plan`.
- Open pull requests: none from the initial live `gh pr list --state open` check.
- Bead: `fam-evls` was open and carried the Recipe Publication contract.
- SQL35 and this acceptance artifact were absent at baseline.

The initial relevant SHA-256 values were:

```text
d2c743d4d3c55ccb950cf7c9b0b66202dcc9ef2880d1edf9c247e518f2187ea3  src/features/recipes/domain/recipe-publication.ts
af6ea43793f9eccf944ddc8529b8f353c751b55175b4bcdbb918c95d742319f9  src/features/recipes/domain/recipe-publication.test.ts
8c3f3ebaad4dac148afa03edae0bf6f26c5943d9889f15fec60f383af8ef5de0  src/features/recipes/hooks/use-recipes.ts
9d89c4c933abfe1b2eef37db317422516171d7bdbb3a956df063456104bad671  src/features/recipes/hooks/use-recipes.test.tsx
b79ec20d0cbbcff5988a0e9155995f0a71e1738278d571eb006c5b8834e8223d  src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
ca077725ff9a46ab7823a94d7225db95a9203d0cc1c95ef21d1a86313f7b6699  src/features/recipes/screens/recipe-create-screen.tsx
85ccc257f16d950e3d94dcc12aa6e3bc44451ada1fb34e851551a33fdbee17cb  src/features/recipes/screens/recipe-create-screen.test.tsx
d4b26451744c2f30d2bbbbf1e766cb13e27831adba58a81d0d85b7f7c81579da  src/lib/db/schemas/recipes.ts
```

## Implemented behavior

### Complete final-save evidence

- `createRecipePublicationIdentity` creates distinct Publication and Operation IDs before the first final-save attempt.
- The screen keeps the identity and new Recipe ID in refs across retries of the mounted wizard.
- The normalized snapshot now includes:
  - Recipe ID and Household ID.
  - Title and root preparation instructions.
  - Every active Component and its name.
  - Every active Item, target, quantity, and unit.
  - Every active preparation Step, text, and timer metadata.
- Completion requires every active Component to contain an active Item.
- Every active Item needs exactly one Product or sub-Component target.
- Every active Item needs a finite positive quantity and a non-empty unit.
- Every active Step needs non-empty preparation text.
- Draft, root-only, preview, partial, edit, and unchanged template-copy attempts remain non-completions.
- The Source command payload carries the complete normalized snapshot.
- Its digest therefore changes when instructions, component names, item targets, quantities, units, step text, or timers change.

### Atomic local aggregate save

- New complete Recipes use `saveRecipePublicationAggregate`.
- Root, Components, Items, Steps, step links, local mirror writes, Outbox entries, Publication, Evidence, and Operation rows use one exclusive local transaction.
- A child insert failure rolls back Recipe rows, Publication rows, Evidence rows, Operation rows, and Outbox rows.
- Incomplete saves may persist normal Recipe draft data without creating Publication Evidence.
- Existing Recipe edits continue through the existing edit path and do not create a second Publication source.

### Retry, reversal, and restoration

- A retry with the same Publication ID and unchanged full snapshot is idempotent.
- Existing Publication rows compare the stored Evidence digest before returning.
- A changed snapshot under the same Publication ID raises `operation_payload_mismatch`.
- Retry comparison uses the original stored `occurred_at` and `domain_day`.
- Withdraw maps to `reverse` and keeps the Publication ID.
- Restore or Republish maps to `restore` and keeps the Publication ID.
- The logical Source Key remains `household:<householdId>:recipe_contributed:<publicationId>`.
- A distinct Recipe receives a distinct Publication ID.
- Multi-device domain coverage proves one Publication ID and one Logical Source Key for the same Recipe Publication.

### Declarative SQL contract

`supabase/schemas/35_gamification_recipe.sql` adds the owned static contract:

- `public.recipe_publications` with full snapshot, digest, state, source revision, timezone revision, and sync metadata.
- Household-member read RLS and no direct client writes.
- Snapshot validation for title, Components, Items, targets, quantities, units, Steps, IDs, and unchanged template-copy exclusion.
- `public.publish_recipe` with `publish`, `withdraw`, and `republish` actions.
- Operation-ledger idempotency through the shared Gamification command boundary.
- Source Evidence written before the shared projection command.
- Stable Publication ID, full snapshot payload, digest, source revision, and `projection_pending` handoff fields.

The SQL file is declarative source only. It was not loaded into Supabase and does not claim runtime acceptance.

## Focused test evidence

The following cases are covered by the owned domain, SQLite, and Recipe screen tests:

| Case | Evidence |
|---|---|
| Full final save | `recipe-publication.test.ts`, `use-recipes.publication.sqlite.test.ts`, `recipe-create-screen.test.tsx` |
| Root-only | `recipe-publication.test.ts` classification coverage |
| Draft | `recipe-publication.test.ts` classification coverage |
| Preview | `recipe-publication.test.ts` classification coverage |
| Child failure | SQLite trigger rollback test |
| Edit | Existing Recipe screen edit test; no Publication call for an existing Recipe |
| Unchanged template copy | Domain classification and completion predicate tests |
| Withdraw | SQLite counteraction test and domain Source transition test |
| Restore or Republish | SQLite counteraction test and domain Source transition test |
| Retry | Domain retry digest test and SQLite changed-snapshot rejection test |
| Multiple devices | Domain same-Publication-ID Logical Source Key test |
| New Recipe identity | Domain distinct-identity test |
| Quantity and unit binding | Domain predicate and digest tests; screen snapshot assertion |
| Root preparation content binding | Domain digest test and SQLite snapshot assertion |

## Exact commands and results

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Timestamp context | Command | Exit | Result |
|---|---|---:|---|
| Baseline | `git status --short --untracked-files=all` | 0 | Existing broad dirty worktree recorded and preserved. |
| Baseline | `git log origin/main -5 --oneline` | 0 | Main was at `935540dd`. |
| Baseline | `git rev-parse HEAD origin/main` | 0 | Both revisions were `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| Baseline | `bd show fam-evls` | 0 | Bead open; Recipe Source ownership and acceptance read. |
| Baseline | `gh pr list --state open --limit 20 --json number,title,headRefName,baseRefName,url` | 0 | No open PR returned. |
| First test attempt | `bun run test src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts src/features/recipes/screens/recipe-create-screen.test.tsx` | 1 | Test insertion placement and stale generated SQLite schema exposed; repaired without touching migrations. Screen suite passed in that run. |
| Repair check | `bun run test src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | 0 | 3 tests passed. |
| Final focused tests | `bun run test src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | 3 suites and 29 tests passed. |
| Affected hook suite | `bun run test src/features/recipes/hooks/use-recipes.test.tsx` | 0 | 1 suite and 9 tests passed. |
| Final hygiene | `git diff --check` | 0 | No whitespace errors. |

The command `bun test` was not used. The full test suite was not used.

## Final manifest

Final capture timestamp: `2026-11-25T04:16:09Z`.

- Final HEAD: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Final `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Final `git diff --check`: exit `0`.
- No commit, push, reset, clean, stash, discard, or overwrite was performed.

Changed or newly authored paths within this item:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
- This report.

The existing dirty `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.test.tsx` path was inspected but not changed by this item.

Final SHA-256 values:

```text
108dfd3586f4db448cbb0077e5396e9db50a843dc299979a6aca86641657c95d  src/features/recipes/domain/recipe-publication.ts
30755fc3af67332bea04ed839595867ec69587886fa1c2df3729a99e4af25995  src/features/recipes/domain/recipe-publication.test.ts
d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7  src/features/recipes/hooks/use-recipes.ts
9d89c4c933abfe1b2eef37db317422516171d7bdbb3a956df063456104bad671  src/features/recipes/hooks/use-recipes.test.tsx
2dcfbf55450075700bb3b2d4044c37181468d26131e84c0f22b514205383a56d  src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883  src/features/recipes/screens/recipe-create-screen.tsx
5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395  src/features/recipes/screens/recipe-create-screen.test.tsx
a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703  src/lib/db/schemas/recipes.ts
3be516092ae7898f931e98be9d98e946726cd602afe219c59621023dd2ebd26b  supabase/schemas/35_gamification_recipe.sql
```

## Explicitly open or not executed

The following remain open and are not claimed by this item:

- Supabase schema loading, SQL execution, RLS execution, privilege checks, and RPC runtime checks.
- `bun run db:diff`, `bun run db:reset`, `bun run db:types`, migration generation, migration application, and generated database types.
- Remote `public.publish_recipe` execution.
- Shared Command, Registry, Outbox, Push, Pull, Cursor, Revision Apply, Realtime, Sync, and Reconciliation integration.
- Runtime `projection_pending` fault injection, projection worker behavior, retry worker behavior, and source preservation after a real projection failure.
- Membership-loss purge, cursor purge, rejoin full pull, and multi-device runtime convergence.
- Query-key registration and runtime invalidation beyond existing Recipe hook invalidation.
- Typecheck, Biome, native builds, device runtime, and full test suite.
- No changes to shared Command/Registry/Sync, Shopping, Meal Plan, Inventory, Cooking, Private Meal Log, SQL30/31/32/99, migrations, generated types, tasks.md, Beads, or other worker-owned files.

The local SQLite test used the existing generated local schema. The new source cursor fields are declared in the owned Drizzle schema, but generator and migration acceptance remains open by instruction.

## Strict final review sentence

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional Recipe-owned issue after the focused tests. The remaining risks are the explicitly open database, RLS, Sync, Query, projection, runtime, migration, generator, and lifecycle gates listed above.
