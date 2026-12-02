# Task 8.2 Backend and Generator Prerequisite Repair

The shared Source Outcome relation is now declared on the fam-fzdc boundary. The project generator, local reset, and database type generator completed without manual migration or type edits.

## Result

This report records the bounded fam-fzdc repair for the Task 8.2 backend and generator prerequisite.

The work item is complete with this evidence artifact.

Task 8.2 itself remains open. The focused Command and Participation tests still stop at the separate `gamification_projection_jobs` relation, which belongs to the protected fam-2j83 Command boundary.

The repair resolved the reported missing relation:

`public.gamification_source_outcomes`

The repair did not add or modify the protected Projection Job contract.

## Work item and requested scope

- Work item: `it_fe2a749f`.
- Bead: `fam-fzdc`.
- Working directory: `/Volumes/Programme/github/family_app/fam`.
- Acceptance artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fzdc-task-8-2-backend-generator-repair.md`.
- Current HEAD: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Current `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- HEAD equals `origin/main`: yes.

The work item requested one shared declarative Source Outcome contract, project generator evidence, local reset, generated database types, focused checks, exact hashes, and open-gate reporting.

The work item prohibited changes to the following paths and surfaces:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- Source-owned SQL 34, 35 and 36.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- Source tests, Tasks, Beads, other reports, Sync and Projection files.
- The fam-2j83 F-01 finding.

Those paths were preserved.

## Sources read before implementation

The following sources were read before changing the repository:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, including Task 8.2 and its ownership note.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-followup-8-2-11-2-readiness.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-2-generator-acceptance.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-generator-race-repair.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-generator-race-repair-independent-review.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites-independent-review.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fgbx-registry-contract.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-mxzm-shopping-source-repair.md`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.
- The historical declarative migrations containing the Source Outcome shape.
- The focused Gamification SQL tests.
- Live `bd show fam-fzdc` and live `bd show fam-2j83` metadata.

The prior release-gate report remains a NO-GO report. It lists generator parity, local database state, RLS, SQLite, Sync, Projection and runtime evidence as open.

## Ownership proof

The ownership decision follows the live task and Bead records.

### Shared Source Outcome ownership

The Task 8.1 ownership note in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:300` excludes `source_evidence` and `source_outcomes` from the general definitions owner.

That note assigns those surfaces to the Source, Registry and Sync integration boundary.

Live `bd show fam-fzdc` assigns fam-fzdc the shared Source Registry and shared Sync integration. Source Beads provide handoff records and do not edit the shared Registry.

The six Source Beads own their Source domains, Source Evidence, Source RPC payload validation and Source tests. They do not own the generic Source Outcome table.

No current declarative file owned by the shared Registry declared `public.gamification_source_outcomes`. The repository had a numbering gap after SQL 36 and before SQL 90. This repair therefore added one new shared declarative file:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/37_gamification_source_registry.sql`

The file contains only the shared generic Source Outcome contract.

### Protected Projection Job ownership

Live `bd show fam-2j83` states that fam-2j83 exclusively owns:

- `gamification_command_results`.
- `gamification_source_operations`.
- `gamification_projection_jobs`.
- The generic Command boundary.
- The Savepoint and Subblock boundary.
- `projection_pending`.
- Reconciliation from stored results.
- Shared Command tests for the ledger, digest, locks, Savepoint and Projection Job.

The focused test run reached `public.gamification_source_outcomes` after this repair. It then stopped at the missing `public.gamification_projection_jobs` relation.

That relation is outside fam-fzdc. No attempt was made to add it to the shared Source Registry file.

```mermaid
flowchart LR
  A[Source-owned Evidence and RPCs] --> B[fam-fzdc shared Source Outcome Registry]
  B --> C[fam-2j83 Command and Projection Job boundary]
  B --> D[Later shared Sync and Local-first Registry]
  C --> E[projection_pending and reconciliation]
  D --> F[Outbox, Push, Pull, Cursor and Query invalidation]
```

## Implemented declarative contract

The new file is:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/37_gamification_source_registry.sql`

It declares exactly one `public.gamification_source_outcomes` table.

The table has 18 columns:

- `id uuid` with `gen_random_uuid()` default.
- `scope_type text`.
- `scope_id uuid`.
- `actor_account_id uuid` with `profiles` foreign key and `ON DELETE SET NULL`.
- `source_type text`.
- `source_definition_version integer`.
- `source_completion_id uuid`.
- `logical_source_key text` as a stored generated value.
- `occurred_at timestamptz`.
- `domain_day date`.
- `timezone_revision bigint`.
- `state text`.
- `source_revision bigint`.
- `last_operation_id uuid`.
- `evidence_id uuid`.
- `sync_revision bigint`.
- `created_at timestamptz`.
- `updated_at timestamptz`.

The declarative constraints are:

- Primary key on `id`.
- Unique generated `logical_source_key`.
- Unique `(scope_type, scope_id, source_type, source_completion_id)`.
- Account scope actor check.
- Account and Household Source scope contract.
- Scope type check for `account` and `household`.
- Source definition foreign key to `(source_type, version)`.
- Positive Source definition version.
- Positive Source revision.
- State check for `active` and `reversed`.
- Positive Sync revision.
- Positive Timezone revision.

The generic Source key remains:

```text
scope_type:scope_id:source_type:source_completion_id
```

The file also declares:

- Row Level Security enabled.
- No direct table rights for `public`, `anon`, `authenticated` or `service_role` before explicit grants.
- An authenticated private read policy limited to an account-owned Source Outcome.
- Column-level authenticated read grants for the non-private pull fields.
- Server grants for the controlled Source and Sync path.
- A table comment describing the shared logical Source Outcome state.

The file does not declare Source Evidence, Source Operations, Projection Jobs, Source RPCs, local SQLite entities, Outbox entries, Push handlers, Pull handlers, Realtime handling or Query invalidation.

No duplicate Source Outcome declaration was added to SQL 30, SQL 31, SQL 32, SQL 34, SQL 35 or SQL 36.

`supabase/schemas/31_gamification_commands.sql` references the generic relation in its Command boundary. It does not declare the relation.

## Generator provenance

All database file generation used the project workflows.

| Command | Exit | Result |
| --- | ---: | --- |
| `bun run db:diff` | 0 | Generated `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125051414_declarative_sync.sql`. |
| `bun run db:reset` | 0 | Reset the disposable local database and applied the new migration. |
| `bun run db:types` | 0 | Generated `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` from the reset local database. |
| `git diff --check` | 0 | No whitespace errors. |

The generated migration is:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125051414_declarative_sync.sql`

The migration contains 108 lines.

A read-only scan found only the new Source Outcome relation, its foreign keys, policy, comment and grants. The generated migration contains no `DROP` statement.

The generator output was not manually edited.

The generated type output was not manually edited.

The type generator printed an unformatted-output warning. No formatter or manual edit was applied because `src/lib/database.types.ts` is a generated artifact.

The reset output explicitly applied:

`20261125051414_declarative_sync.sql`

The earlier generated migration previews remained present and unchanged. The local database reset also applied the existing migration history before applying the new Source Registry migration.

## Generated type evidence

The generated file now contains `gamification_source_outcomes` at approximately lines 2204 through 2289:

`/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`

The generated type includes:

- `actor_account_id` as nullable.
- `evidence_id` as nullable.
- `logical_source_key` as computed and non-insertable.
- `source_revision` as required.
- `timezone_revision` as required.
- Relationships to `profiles` and `gamification_source_definitions`.

The generated file was already dirty before this work. Its final hash therefore records generator output over the complete current local schema, not an isolated one-table diff.

## Focused verification

### Schema and RLS

Command:

```text
supabase test db --local supabase/tests/gamification-schema.test.sql supabase/tests/gamification-rls.test.sql
```

Result:

- Exit `0`.
- 2 files passed.
- 52 assertions passed.
- No full SQL suite ran.

The local Docker configuration warning for `/Users/marco/.docker/config.json` appeared again. It did not change the passing result.

### Command and Participation tests

Command:

```text
supabase test db --local supabase/tests/gamification-schema.test.sql supabase/tests/gamification-rls.test.sql supabase/tests/gamification-commands.test.sql supabase/tests/gamification-participation.test.sql
```

Result:

- Exit `1`.
- Schema test: passed.
- RLS test: passed.
- Command test: 21 assertions passed before the projection-failure path.
- Participation test: 25 assertions passed before the projection-failure path.
- The run stopped because `public.gamification_projection_jobs` is absent.
- The TAP output had no plan after that database exception.

This result proves that the original missing Source Outcome relation is no longer the first blocker. The test reached Source Outcome creation and state handling. It does not prove complete Command or Participation acceptance.

The remaining relation is explicitly owned by fam-2j83. It must remain open until that owner declares the protected Projection Job contract.

### Integrity and scope checks

- `git diff --check`: exit `0` after the final focused run.
- `git rev-parse HEAD origin/main`: exit `0`; both revisions are `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- No commit ran.
- No push ran.
- The approved disposable database reset ran successfully.
- No worktree cleanup command ran.
- `bun run test:db` did not run because its script invokes the broad wildcard SQL suite.
- `bun test` did not run because project instructions prohibit it.
- The full test suite did not run.

## Hash manifest

The following paths were already dirty or untracked before this work. Their end hashes confirm that this repair did not edit them.

| Absolute path | Baseline SHA-256 | End SHA-256 | Provenance |
| --- | --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | Existing untracked, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | Existing untracked, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | Existing untracked, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | Existing untracked, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | Existing untracked, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` | `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d` | `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d` | Existing untracked, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | Existing modified, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/seed.sql` | `4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa` | `4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa` | Existing modified, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | Quarantined preview, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql` | `002971e7b7b59106cd79d579a52b958a611902f93ec65c728dbbf40958b90753` | `002971e7b7b59106cd79d579a52b958a611902f93ec65c728dbbf40958b90753` | Existing generated output, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125042240_declarative_sync.sql` | `7bae82befc85bf25d9ba59f205c72fd95e1904a2ea6bba16d1bfa2119d874481` | `7bae82befc85bf25d9ba59f205c72fd95e1904a2ea6bba16d1bfa2119d874481` | Existing generated output, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125050419_declarative_sync.sql` | `9af2b87bdd48ea993af4e48f8a8abd98dbbdd4ed680be876938019668b79e3fa` | `9af2b87bdd48ea993af4e48f8a8abd98dbbdd4ed680be876938019668b79e3fa` | Existing generated output, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `93be3338bd9136915b10c650871fb191046e5f853e185d510280f36437ce2a61` | `f8379b9ef9d3ebdb7aaacf6baabbe7731cb66f56ee402e7f76dcbe8b934b2504` | Generated by `bun run db:types`, no manual edit |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/37_gamification_source_registry.sql` | absent | `0e027a43b7761d6131c01b57af4b766a7b137b66a9d49f0280bb93e23fd65d5b` | New shared fam-fzdc declarative file |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125051414_declarative_sync.sql` | absent | `f039727c89ac686405877baef7086dc3122c7bf74d4896e199586037f7d92f5c` | Generated by `bun run db:diff`, then applied by local reset |

The generated type hash changed because the file was regenerated from the complete current local database. Existing unrelated dirty schema changes remain included in that generated artifact. This report does not attribute those unrelated changes to fam-fzdc.

## Remaining open gates

The following gates remain open and were not claimed:

### Protected fam-2j83 Command and Projection boundary

- `public.gamification_projection_jobs` declaration.
- Projection Job RLS, privileges and constraints.
- Complete Command and Participation SQL test execution after that relation exists.
- Projection failure, `projection_pending` and Reconciliation acceptance.
- The fam-2j83 worker owns this repair surface.

### Backend and RLS

- Full Task 8.2 acceptance across every current declarative owner file.
- Full Task 8.3 Property 16 acceptance.
- Complete RLS and privilege execution for all Source, Command, Projection and later Projection surfaces.
- Hosted Supabase verification.

### Local-first and Sync

- Drizzle Gamification mirror.
- Entity union and shared Registry integration.
- Local migration parity beyond the generated backend types.
- Outbox, Push, Pull, cursor ordering and revision application.
- Reconciliation and response-loss retry.
- Realtime as a pull or invalidation hint.
- Query-key registration and runtime invalidation.
- Membership-loss purge and full-pull-on-rejoin.
- Account Runner behavior with `householdIds = []`.

### Source and product runtime

- Source RPC runtime for Cooking, Shopping, Meal Plan, Inventory, Recipe and Private Meal Log.
- Source Evidence five-class acceptance.
- SQLite runtime and native device behavior.
- Two-device and offline convergence.
- UI, lifecycle, export, native build and release acceptance.
- Task 11.2, Task 11.3 through 11.7, Task 19 and Release 1.

## Strict final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The final review confirmed:

- The new relation is declared exactly once in the new shared file.
- SQL 30, SQL 31, SQL 32 and Source SQL 34, 35 and 36 were not edited.
- The three quarantined migration previews retain their baseline hashes.
- The generator created only the new Source Outcome migration for this repair.
- The local reset applied the generated migration.
- The type generator produced a Source Outcome type with the expected nullable and computed fields.
- Focused schema and RLS checks pass.
- Command and Participation checks reach the repaired Source Outcome path and stop only at the separately owned Projection Job relation.
- No full test suite, commit, push, migration hand edit, generated-type hand edit, clean or discard ran.

The bounded fam-fzdc evidence is complete. Task 8.2 and Release 1 remain open until the protected fam-2j83 Projection Job dependency and all downstream gates are accepted.

Skipped: full Task 8.2, Projection Job, SQLite, Drizzle, Sync, Outbox, Push, Pull, Realtime, Query, lifecycle, runtime, hosted, native and Release-1 checks. Risk: the local Source Outcome contract now exists, but the focused Command and Participation suites still cannot finish until fam-2j83 declares `public.gamification_projection_jobs`.
