# Independent review: fam-evls tasks.md leaf 6.2 Recipe Publication Source tests

## Verdict

**Conservative narrow GO for the owner-scoped leaf 6.2 test evidence only.**
The focused Recipe domain, local SQLite, and create-screen suites pass 31 tests.
The tests cover the requested complete-save, identity, retry, counteraction, and
partial-save examples within the existing Recipe owner boundary.

This verdict does not accept the Recipe implementation as a whole. It does not
close database, RLS, migration, generated-type, shared transport, Projection,
runtime, Task 8.2, Task 11.2, or Release-1 gates.

## Scope and binding contract

This review covers only:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:252-257`, leaf 6.2;
- the author evidence report at `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round-5-fam-evls-6-2-source-tests.md`;
- the live `fam-evls` owner contract and its Recipe Source boundary;
- the Recipe Source tests and implementation paths needed to verify the leaf.

Leaf 6.2 requires focused evidence for:

- complete final Save;
- Root-only, Draft, Preview, Child Failure, Edit, Copy, and other partial-save exclusions;
- Withdraw and Restore;
- Retry with stable Publication and Operation identity;
- the same Publication ID across devices;
- new IDs for distinct recipes.

The live owner contract identifies `recipe_contributed` in household scope,
`recipe_publications.id` as the technical identity, and
`src/lib/db/schemas/recipes.ts::recipe_publications` as the existing local
identity. The contract requires stable Publication and Operation IDs on Retry,
Withdraw as Reversal, Republish as Restoration of the same Publication ID, and
explicitly leaves SQL, RLS, Sync, and Query evidence open.

The reviewed owner paths are:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts`;
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts`;
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`;
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts`;
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`;
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx`;
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`.

The shared Registry, Command, Outbox, Push, Pull, Realtime, cursor, revision,
reconciliation, Query-Key, lifecycle, and Projection paths are excluded.

## Repository state and change boundary

Live checks ran from `/Volumes/Programme/github/family_app/fam`.

- `git rev-parse HEAD origin/main` returned
  `935540dd24387a0ab5abcdbd293ddddd428f0f76` for both revisions.
- `bd show fam-evls --json` returned the live Bead in `OPEN` state.
- `gh pr list --state all --search fam-evls --limit 20` returned no matching PR.
- The worktree was already broadly dirty before this review.
- The author report states that only the two Recipe test files changed for this
  leaf and that `tasks.md` did not change.
- The author report also records `tasks.md` as `MM` at baseline and final.
- The current status still shows the broad pre-existing dirty worktree.
- The current Recipe implementation, Recipe screen, local schema, SQL35, and
  screen-test hashes match the author final hashes below.
- This independent review did not edit author tests, production code, schemas,
  migrations, generated types, `tasks.md`, Beads metadata, or shared paths.
- The only file created by this review is this independent-review report.

The current worktree must not be treated as a clean global diff. Existing dirty
work remains outside this leaf's attribution.

## Narrow evidence matrix

### Complete final Save

Evidence exists in both domain and local-boundary tests:

- `recipe-publication.test.ts` creates a complete household Source with
  `sourceType=recipe_contributed`, `scopeType=household`, the expected logical
  Source key, and the supplied Publication and Operation IDs.
- `use-recipes.publication.sqlite.test.ts` persists one Recipe, one Publication,
  one Evidence row, one completion Operation, and the expected Recipe Outbox
  mutations for a complete snapshot.
- The stored snapshot includes instructions, item quantity and unit, and step
  timer metadata.
- The local save uses one exclusive transaction. A complete snapshot is the
  only path that calls `persistRecipePublicationCompletion`.

The tests support one complete local Source for a final Save. They do not prove
remote SQL execution or server-side completion.

### Root-only and other partial saves

The domain matrix explicitly classifies `root`, `draft`, `preview`, `edit`,
`partial_failure`, and `template_copy` as non-completions. The complete predicate
rejects empty Components, Items, and Steps, invalid child targets, missing
quantities or units, and unchanged template copies.

The SQLite test submits a Root-only snapshot and an unchanged template-copy
snapshot with no mutations. Both return `contributed=false`, and the test
asserts zero rows in:

- `recipe_publications`;
- `recipe_publication_evidence`;
- `recipe_publication_operations`.

The domain and SQLite checks prove the requested local exclusion behavior.
Draft and Preview are tested through the domain classification matrix, not a
full UI runtime state transition.

### Child Failure and atomic rollback

The domain test supplies an incomplete child Item and verifies:

- the attempt is classified as `partial_failure`;
- the complete predicate returns false;
- Source-command creation throws before completion Evidence exists.

The SQLite test installs a test-only failing `recipe_steps` trigger. The failed
aggregate Save must leave zero rows in Recipes, Components, Items, Steps,
Publications, Evidence, Operations, Outbox, and Outbox history. This is a local
transaction rollback example. It does not accept the generated migration or
remote transaction behavior.

### Edit

The create-screen source allocates Publication identity only for a new recipe.
When `isEditing` is true, it uses the existing Recipe ID, leaves the publication
candidate null, and follows the established update path.

The existing create-screen test exercises an existing Recipe edit, updates the
existing component and item, deletes a removed step, does not create a new
Recipe, and navigates to the existing Recipe. The domain matrix also classifies
`edit` as a non-completion.

This supports the narrow claim that ordinary edits do not create a new local
Publication Source. The screen test does not independently execute a real
Publication boundary because the UI hook is mocked.

### Copy

The domain predicate rejects `templateCopyUnchanged=true`. The local SQLite
example submits that marker and verifies no Publication, Evidence, or Operation
row is created. This covers the unchanged-template-copy exclusion only.

### Withdraw and Restore

The domain test creates a complete Source, then creates `reverse` and `restore`
commands with the same Publication ID, the same logical Source key, and distinct
Operation IDs.

The SQLite test persists a complete Publication, applies a local `reverse`, then
applies a local `restore`. It observes this Operation sequence:

```text
complete -> active
reverse  -> reversed
restore  -> active
```

It also verifies one Publication row, one logical Source key, the unchanged
payload digest, and `projection_pending` after the counteractions. The existing
Recipe delete, restore, and republish hooks delegate to this local counteraction
boundary. Real remote Withdraw or Republish execution remains open.

### Retry and payload stability

The domain retry test verifies that the same command keeps the same Publication
ID, Operation ID, Source key, payload, and digest. It rejects a changed payload
with `operation_payload_mismatch`.

The SQLite test saves the same input twice and verifies an identical result,
one Publication row, one Evidence row, and one Operation row. It then changes
an item quantity under the same identity and verifies rejection with
`operation_payload_mismatch`.

This supports local idempotency and digest protection. It does not prove shared
server Command idempotency.

### Same Publication ID across devices

The domain test constructs two local device submissions with one Publication ID
and two distinct Operation IDs. Both produce the same logical Source key. This
is a deterministic domain example, not real multi-device transport, server
serialization, or convergence evidence.

### New IDs for distinct recipes

The domain test creates two identities and verifies distinct Publication IDs and
distinct logical Source keys for distinct recipes. The screen source also keeps
the new Recipe ID and Publication identity in refs for the mounted new-recipe
flow.

## Exact independent validation

The following checks ran during this independent review:

| Exact command | Exit | Result |
| --- | ---: | --- |
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts /Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | 3 suites, 31 tests, 0 snapshots passed. Log: `/Volumes/Programme/github/family_app/fam/test_logs/test_2389_25-11-26.log`. |
| `bunx biome check src/features/recipes/domain/recipe-publication.ts src/features/recipes/domain/recipe-publication.test.ts src/features/recipes/hooks/use-recipes.ts src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts src/features/recipes/screens/recipe-create-screen.tsx src/features/recipes/screens/recipe-create-screen.test.tsx` | 0 | Six reviewed Recipe paths checked. No fixes applied. |
| `git diff --check` | 0 | No whitespace errors in the tracked dirty diff. |
| `shasum -a 256` over the eight Recipe owner paths and `tasks.md` | 0 | Current hashes recorded below. |
| `git rev-parse HEAD origin/main` | 0 | Both revisions are `935540dd24387a0ab5abcdbd293ddddd428f0f76`. |
| `gh pr list --state all --search fam-evls --limit 20` | 0 | No matching PR returned. |
| `bd show fam-evls --json` | 0 | Live Bead remains `OPEN`. |

The author report records an intermediate test-only ID-factory defect and an
intentional rollback check. The repaired final author command passed 31 tests.
This independent review did not edit or repeat the negative proof.

`bun test` was not run. The full test suite, typecheck, build, device runtime,
Supabase execution, and database test suite were not run.

## Hash and path integrity

Current hashes match the author final hashes for the eight Recipe owner paths:

| Path | Author baseline SHA-256 | Current/final SHA-256 | Review result |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.ts` | `881da264af541a41f39df1de3b075406b898ef3152537e4105d0f9ec5c2b399f` | `881da264af541a41f39df1de3b075406b898ef3152537e4105d0f9ec5c2b399f` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/domain/recipe-publication.test.ts` | `f761511e349c7d6b4d7f3c56428f2fec3b5dd9226d72797bec62c99d889c76fe` | `a5eafc4ca3a6a5400f0d5ef714bba47174a7119ae65692534d35a65a9d209f5b` | author test change |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts` | `d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7` | `d1c6672d0ac5e430e50655f8949d63113d721d9d5d9e68250409494b39dd6ab7` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.publication.sqlite.test.ts` | `80f0e4c27cbd37e77127a50e1b9c3cfa97bad2ac259130aa25abd1ac56d6c2bf` | `936db2b64d78d34c472ad17662b9d251b46255bd33eefe4a5e24d2cfc7fbb58e` | author test change |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx` | `6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883` | `6849cb19eff8e26b5437fce64abb4d9e2dbe603d9f891be85a15d3a1abba7883` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx` | `5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395` | `5fdd052736732af30121400b5f73022abfd5e38e6f0461bd4d2bf5069dc4f395` | unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | `a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703` | `a178c849730d5cb573ae58800a40fa1f61e8cd6d8fc26382ba7f9dabb2b52703` | unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | unchanged |

The current `tasks.md` hash is
`9bd6f83aa15b0fa3d28a67cedf88be32dddba9e6c15ea1ec84db988c11e2bb0c`, and its
pre-existing `MM` status remains. No checkbox or task-file edit was made by this
review. No author, source, shared, schema, migration, generated, or task path
changed during this review.

## Gates deliberately preserved as open

This narrow leaf verdict does not close any of the following:

- SQL35 loading, `public.publish_recipe` execution, SQL constraints, RLS,
  privileges, direct-write denial, or hosted database behavior;
- `bun run db:diff`, `bun run db:reset`, `bun run db:types`, generated types,
  migration generation, migration application, or clean local schema acceptance;
- the test-only SQLite compatibility `ALTER TABLE`; regenerated local migration
  and clean SQLite schema acceptance remain open;
- shared Entity registration, Registry integration, Command integration, Outbox,
  Push, Pull, cursor handling, revision application, Realtime hints, Sync, and
  reconciliation;
- Query-Key registration and runtime invalidation beyond existing Recipe hooks;
- Projection confirmation, Projection failure preservation, retry worker
  behavior, membership-loss purge, rejoin full pull, or runtime multi-device
  convergence;
- Task 8.2, Task 11.2, other Source leaves, and Release-1 acceptance;
- typecheck, native builds, device runtime, and the full regression suite.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

No additional defect was found within the requested fam-evls leaf 6.2 test and
evidence boundary. The exact focused command passed 31 tests, Biome passed, the
current owner hashes match the author final hashes, and the dirty worktree and
all excluded gates remain explicitly bounded.

Not checked: live Supabase, RLS, privileges, generated migrations, generated
types, shared Registry and Command transport, Outbox, Push, Pull, cursor,
revision, reconciliation, Query-Key, Realtime, Projection recovery, lifecycle
purge, runtime multi-device convergence, Task 8.2, Task 11.2, typecheck, native
runtime, and the full suite.

Risk: this artifact proves focused local and static Recipe Publication behavior
only. It does not prove downstream database, Sync, Projection, runtime, or
Release-1 acceptance.
