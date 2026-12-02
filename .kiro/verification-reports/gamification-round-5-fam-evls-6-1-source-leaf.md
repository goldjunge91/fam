# Gamification Round 5: fam-evls leaf 6.1 Recipe Publication Source

## Result

Leaf 6.1 is implemented on the existing fam-evls owner boundary. This continuation reused the accepted Recipe Publication implementation and narrow F-01/F-02 repair. It did not repeat those repairs and found no additional supported owner-scoped defect requiring source changes.

The required acceptance artifact is this file:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-evls-6-1-source-leaf.md`

No `tasks.md` checkbox was changed.

## Binding contract

- Work item: `it_707ea7e8`, `Implement Source Recipe Publication leaf 6.1`.
- Source: `recipe_contributed`.
- Scope: `household`.
- Technical identity: `recipe_publications.id`.
- Local identity table: `src/lib/db/schemas/recipes.ts::recipe_publications`.
- Revision and cursor handoff: `source_revision`, cursor `source_revision,id`.
- Source actions: `recipe.publish`, `recipe.withdraw`, `recipe.republish`.
- Remote dispatcher: `public.publish_recipe`, not executed and open.
- Pull mapping: `public.recipe_publications` to `recipe_publications`, not executed and open.
- Realtime decision: household-hint-scoped pull without direct outcome application.
- Query keys: `['recipes', householdId]` and `['recipe-detail', recipeId]`.
- Membership rule: membership loss purges the household row and cursor; rejoin starts a full pull. Not executed and open.

## Baseline and integrity

Working directory: `/Volumes/Programme/github/family_app/fam`.

- Baseline and final `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Baseline and final `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Branch: `main`.
- The worktree was broadly dirty before this continuation.
- The existing dirty worktree remained intact.
- No reset, clean, stash, discard, overwrite, commit, or push was used.
- Existing `tasks.md` status was already dirty at baseline and remained outside this item.

Baseline manifests created before validation:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-evls-6-1-baseline-status.txt`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-evls-6-1-baseline-diff-stat.txt`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-evls-6-1-baseline-diff-names.txt`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-evls-6-1-baseline-revisions.txt`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-evls-6-1-baseline-hashes.txt`

The baseline status recorded existing changes in Recipes, the local schema, Supabase schemas, generated files, migrations, and other domains. These changes were not reset or overwritten.

## Implemented owner-scoped behavior

### Final-save identity and evidence

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx` creates the Publication ID and completion Operation ID before the first final-save attempt.
- The mounted wizard keeps the Publication identity and new Recipe ID in refs across retries.
- The final aggregate snapshot uses the generated persisted Recipe, Component, Item, and Step IDs.
- The snapshot binds title, root instructions, Components, Items, Product or sub-Component targets, quantities, units, preparation text, and timer metadata.
- `isCompleteRecipePublication` rejects an empty title, missing active Components, invalid active Items, missing positive quantities, missing units, missing active preparation Steps, and unchanged template copies.
- Root, Draft, Partial Failure, Preview, ordinary Edit, and unchanged Template Copy remain non-completions.

### Atomic local aggregate

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` uses the existing exclusive local transaction boundary.
- Root and dependent Recipe writes, Outbox writes, `recipe_publications`, Evidence, and publication operations commit together.
- A dependent child failure rolls back the full aggregate and publication Evidence.
- A complete final save creates exactly one local Publication source.
- Ordinary edits use the existing edit path and do not create another Publication source.

### Stable retry, reversal, and restoration

- The retry path keeps the Publication ID and completion Operation ID.
- The stored full-snapshot digest rejects changed payloads with `operation_payload_mismatch`.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` preserves one logical Source Key across completion, reversal, and restoration.
- Recipe deletion records `reverse` for the same Publication ID.
- Recipe restoration or republish records `restore` for the same Publication ID.
- The accepted F-01 repair persists `source_revision`, `logical_source_key`, `payload_digest`, `projection_state`, and `timezone_revision` explicitly in the local Publication row.
- The accepted F-02 repair requires and type-checks root `instructions` and preparation-step `timerMinutes` in SQL35.

### Declarative Recipe Source

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` declares the household-scoped `public.recipe_publications` Source row.
- `public.publish_recipe` validates membership, Recipe ownership, Publication identity, snapshot identity, full snapshot completeness, and publish, withdraw, or republish transitions.
- Source Evidence is written before the shared projection command is invoked.
- SQL35 remains declarative source only in this item. It was not loaded into a database.

## Owner boundary

### Owned and reviewed

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts::recipe_publications`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
- This evidence report and its baseline manifests.

The owner source and test hashes matched between baseline and final validation. No source edit was needed in this continuation because the live paths already contained the accepted implementation and narrow repair.

### Explicitly excluded

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- Generic Command files and tests.
- Shared Registry, Outbox, Push, Pull, Query, Realtime, Sync, cursor, revision-apply, and reconciliation files.
- Migrations and generated database types.
- `tasks.md`, Beads, other Source domains, and unrelated dirty work.

## Focused validation

All commands ran from `/Volumes/Programme/github/family_app/fam`.

| Context | Exact command | Exit | Result and output |
|---|---|---:|---|
| Baseline | `git status --short --untracked-files=all > .kiro/verification-reports/fam-evls-6-1-baseline-status.txt && git diff --stat > .kiro/verification-reports/fam-evls-6-1-baseline-diff-stat.txt && git rev-parse HEAD origin/main > .kiro/verification-reports/fam-evls-6-1-baseline-revisions.txt && shasum -a 256 src/features/recipes/domain/recipe-publication.ts src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts src/features/recipes/screens/recipe-create-screen.tsx src/features/recipes/screens/recipe-create-screen.test.tsx src/lib/db/schemas/recipes.ts supabase/schemas/35_gamification_recipe.sql > .kiro/verification-reports/fam-evls-6-1-baseline-hashes.txt && git diff --name-status > .kiro/verification-reports/fam-evls-6-1-baseline-diff-names.txt` | 0 | Baseline status, diff summary, revisions, hashes, and tracked diff names captured before validation. |
| Contract | `bd prime` | 0 | Beads workflow and session-close rules read. |
| Contract | `bd show fam-evls` | 0 | Live Bead ownership, handoff, and acceptance read. |
| Focused tests | `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | 3 suites passed, 30 tests passed, 0 snapshots. Output: `/Volumes/Programme/github/family_app/fam/test_logs/test_2352_25-11-26.log`. |
| Biome | `bunx biome check src/features/recipes/domain/recipe-publication.ts src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts src/features/recipes/screens/recipe-create-screen.tsx src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | Six owner TypeScript paths checked. No fixes applied. |
| Final integrity | `date -u '+%Y-%m-%dT%H:%M:%SZ' && git rev-parse HEAD origin/main && shasum -a 256 src/features/recipes/domain/recipe-publication.ts src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts src/features/recipes/screens/recipe-create-screen.tsx src/features/recipes/screens/recipe-create-screen.test.tsx src/lib/db/schemas/recipes.ts supabase/schemas/35_gamification_recipe.sql` | 0 | Final timestamp `2026-11-25T22:15:08Z`; revisions and owner hashes recorded below. |

`bun test` was not run. The full test suite was not run. Only the focused Recipe tests and targeted Biome check were used for implementation validation.

## Final owner hashes

```text
881da264af541a41f39df1de3b075406b898ef3152537e4105d0f9ec5c2b399f  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts
f761511e349c7d6b4d7f3c56428f2fec3b5dd9226d72797bec62c99d889c76fe  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts
d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7  /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts
80f0e4c27cbd37e77127a50e1b9c3cfa97bad2ac259130aa25abd1ac56d6c2bf  /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts
6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883  /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx
5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395  /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx
a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703  /Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts
e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e  /Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql
```

## Unexecuted and open gates

The focused SQLite test uses a test-only compatibility `ALTER TABLE` because the generated local migration predates the declared Source fields. The following gates remain explicitly `not-executed/open`:

### Database, RLS, and privileges

- Loading or resetting SQL35 in local Supabase.
- SQL execution and `public.publish_recipe` runtime.
- RLS policy execution, privilege checks, and direct-write denial checks.
- `bun run db:diff`.
- `bun run db:reset`.
- `bun run db:types`.
- Migration generation, migration application, and clean-database verification.
- Generated database type acceptance.

### SQLite and local-first integration

- Regenerated local SQLite migration containing the five Source fields.
- Applying that migration on a clean local database.
- Local SQLite schema acceptance without compatibility test alterations.
- Shared Entity and local mirror registration outside the Recipe-owned declaration.

### Shared Source transport and runtime

- `recipe.publish`, `recipe.withdraw`, and `recipe.republish` Outbox integration.
- Push dispatch to `public.publish_recipe`.
- Pull mapping, cursor handling, revision application, Realtime hints, and reconciliation.
- Projection confirmation, projection failure preservation, and retry-worker behavior.
- Membership-loss row and cursor purge, rejoin full pull, and multi-device runtime convergence.
- Query-key registration and runtime invalidation beyond existing Recipe hook invalidations.

### Other runtime gates

- Typecheck, native builds, device runtime, and full regression suite.
- No runtime claim is made for remote SQL, RLS, SQLite migration application, Sync, or recovery behavior.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no additional owner-scoped Recipe Publication defect supported by the current source and focused test evidence. The accepted F-01 and F-02 repairs remain present. All excluded integration and runtime gates remain open above.

Not checked: live Supabase execution, RLS, privileges, migrations, generated types, shared Outbox/Push/Pull/Sync, projection recovery, membership purge, Query runtime, native/device runtime, typecheck, and full tests.
Risk: this evidence establishes the fam-evls leaf source wiring and focused local behavior only. It does not establish downstream integration or Release-1 acceptance.
