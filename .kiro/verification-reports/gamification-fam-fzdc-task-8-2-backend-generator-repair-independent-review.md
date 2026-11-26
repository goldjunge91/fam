# Independent review: fam-fzdc Task 8.2 backend and generator repair

Review date: 2026-11-25, 06:19-06:21 CET
Working directory: `/Volumes/Programme/github/family_app/fam`

## Verdict

**Narrow GO for the bounded fam-fzdc backend and generator repair only.**

The current declarative Source Outcome relation is owned by fam-fzdc, appears exactly once in the current schema files, exists in the local database, and has generated migration and type evidence that matches the repair report. The exact focused schema and RLS command passes with 52 assertions. The broader Command and Participation command reaches the repaired Source Outcome path and fails only at the separately owned missing `public.gamification_projection_jobs` relation.

This GO does not accept full Task 8.2, Task 8.2/11.2, the protected fam-2j83 Command or Projection Job boundary, Source implementation, SQLite, Drizzle, Sync, runtime, hosted behavior, or Release 1. Those surfaces remain open.

## Binding scope and ownership

The binding task is Task 8.2 at `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:307`. Its acceptance requires a local Supabase state and generated types that match the declarative schemas. Its named verification is `bun run db:reset`, `bun run db:types`, focused schema tests, and `git diff --check`.

The reviewed author artifact is:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-fzdc-task-8-2-backend-generator-repair.md`

Live ownership was checked with `bd show`:

- `fam-fzdc` is open and owns the shared Registry and Sync integration.
- `fam-2j83` is open and exclusively owns the generic Command boundary, `gamification_command_results`, `gamification_source_operations`, `gamification_projection_jobs`, Projection Job behavior, `projection_pending`, and reconciliation.
- Source SQL 34, 35 and 36 remain with their Source Beads.
- This review did not edit any owner path.

The repository was already extensively dirty and untracked before this review. `HEAD` and `origin/main` both resolve to `935540dd24387a0ab5abcdbd293ddddd428f0f76`. No reset, clean, stash, discard, commit, push, migration apply, or worktree cleanup ran.

## Exact-one relation and protected blocker

A read-only search across the current declarative schema directory found exactly one current declaration:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/37_gamification_source_registry.sql:5` declares `public.gamification_source_outcomes`.

The current schema directory contains no declaration of `public.gamification_projection_jobs`. `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` references `gamification_source_outcomes` but does not declare it. Historical generated migrations were not counted as current owner declarations.

The live local read-only database query returned:

- `source_outcomes=gamification_source_outcomes`
- `projection_jobs=NULL`

The missing `public.gamification_projection_jobs` relation is therefore a confirmed protected fam-2j83 blocker. This review did not edit or repair it.

## Source Outcome contract

The current SQL37 declaration has 18 columns:

- Stable UUID identity, scope type and scope ID.
- Nullable actor account and evidence references.
- Source type, definition version and completion ID.
- Stored generated logical Source key.
- Occurrence time, domain day and timezone revision.
- Active or reversed state, source revision and last operation ID.
- Sync revision, creation time and update time.

The declaration contains the following constraints:

- Primary key on `id`.
- Unique generated `logical_source_key`.
- Unique `(scope_type, scope_id, source_type, source_completion_id)`.
- Account actor consistency check.
- Account versus household Source scope check.
- Scope type check for `household` and `account`.
- Positive definition, source, sync and timezone revision checks.
- `active` or `reversed` state check.
- Composite foreign key to the versioned Source Definition.
- Actor foreign key to `public.profiles(id)` with `ON DELETE SET NULL`.

The live local database inspection confirmed the same columns and constraints. The generated logical key is nullable in `information_schema` and in the generated Row type because PostgreSQL does not infer `NOT NULL` for this stored generated expression. It remains protected by its unique constraint and is not insertable in the generated Insert and Update types. This is consistent with the declarative source and is not treated as a repair defect.

## RLS and privileges

The live local database inspection confirmed:

- Row-level security is enabled on `public.gamification_source_outcomes`.
- Exactly one policy exists: `gamification_source_outcomes_private_read` for authenticated account-scope reads where `scope_id = auth.uid()`.
- No table-level rights are present for `anon` or `authenticated`.
- `authenticated` receives column-level SELECT only for the intended non-private pull fields: ID, scope, Source type, definition version, completion ID, occurrence time, domain day, timezone revision, state, Source revision and Sync revision.
- `service_role` receives the controlled table CRUD grant.
- The generated migration reproduces the RLS enablement, private read policy, column grants, service grant and table comment.

The focused schema and RLS tests independently passed, so these checks are more than static file inspection for the local database state.

## Generator and local reset provenance

The author repair report records this exact generator chain:

| Command | Recorded exit | Recorded result |
|---|---:|---|
| `bun run db:diff` | 0 | Generated `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125051414_declarative_sync.sql`. |
| `bun run db:reset` | 0 | Reset the disposable local database and applied the target migration. |
| `bun run db:types` | 0 | Generated `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`. |
| `git diff --check` | 0 | No whitespace errors. |

Independent live evidence corroborates that chain:

- `supabase migration list --local` exited 0.
- `20261125051414` appears in both the Local and Local DB columns.
- The live database contains the Source Outcome relation with the generated column, foreign keys and constraints.
- The generated type block at `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts:2204-2289` contains the same fields, nullable actor and evidence references, computed logical key, and Source Definition relationships.
- The target migration contains the Source Outcome table, RLS, policy and grants and has no destructive statement.

This independent review did not rerun `bun run db:diff`, `bun run db:reset`, or `bun run db:types`. Those commands can write generated migrations, mutate the disposable local database, and rewrite the generated type artifact. Replaying them would violate the report-only boundary and could overwrite protected dirty work. Therefore the exact command exits for those three steps remain author-recorded provenance, corroborated by the live migration state, schema state and generated output. The review does not claim direct observation of the original generator process or prove absence of an intermediate manual edit from command history.

## Hash and quarantine manifest

The following current hashes match the repair report's end manifest:

| Absolute path | Current SHA-256 | Review result |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql` | `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | Preserved quarantine file |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql` | `002971e7b7b59106cd79d579a52b958a611902f93ec65c728dbbf40958b90753` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125042240_declarative_sync.sql` | `7bae82befc85bf25d9ba59f205c72fd95e1904a2ea6bba16d1bfa2119d874481` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125050419_declarative_sync.sql` | `9af2b87bdd48ea993af4e48f8a8abd98dbbdd4ed680be876938019668b79e3fa` | Preserved |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/37_gamification_source_registry.sql` | `0e027a43b7761d6131c01b57af4b766a7b137b66a9d49f0280bb93e23fd65d5b` | Repair file present |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125051414_declarative_sync.sql` | `f039727c89ac686405877baef7086dc3122c7bf74d4896e199586037f7d92f5c` | Target generated migration present |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f8379b9ef9d3ebdb7aaacf6baabbe7731cb66f56ee402e7f76dcbe8b934b2504` | Generated output matches repair report |

The preserved preview `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` still contains foreign-owner changes, including Projection Job and Source Outcome operations. Its byte identity is preserved, but the live migration list reports that this existing preview is present in both Local and Local DB. That local disposable-database state does not make the preview safe, accepted, or suitable as Task 8.2 evidence. The target migration `20261125051414` is separate and contains no destructive statement.

## Exact focused command exits

Checks independently run during this review:

| Exact command | Exit | Result |
|---|---:|---|
| `supabase migration list --local` | 0 | Target migration is present in Local and Local DB. |
| `supabase test db --local supabase/tests/gamification-schema.test.sql supabase/tests/gamification-rls.test.sql` | 0 | Two files passed, 52 assertions passed. |
| `supabase test db --local supabase/tests/gamification-schema.test.sql supabase/tests/gamification-rls.test.sql supabase/tests/gamification-commands.test.sql supabase/tests/gamification-participation.test.sql` | 1 | Schema and RLS passed. Command reached 21 passed subtests, Participation reached 25 passed subtests, then both stopped because `public.gamification_projection_jobs` is absent. TAP had no plan after the database exception. |
| `git diff --check` | 0 | No whitespace errors. |

The combined focused command therefore reports 98 passed assertions before the protected blocker and no failed assertions in the executed TAP portions. It does not prove complete Command or Participation acceptance.

## Open gates and exclusions

The following remain open by scope or by missing current evidence:

- Full Task 8.2 acceptance beyond this bounded Source Outcome repair.
- Task 11.2 and all Participation, Interval and Timezone acceptance.
- The fam-2j83 `gamification_projection_jobs` declaration, constraints, RLS, privileges, recovery and reconciliation.
- Complete Command and Participation tests after the protected relation exists.
- Source Evidence and Source RPC runtime behavior.
- SQLite and Drizzle mirrors, local migrations and generated local parity.
- Outbox, Push, Pull, cursor, revision apply, Realtime and Query invalidation.
- Projection recovery, `projection_pending`, retries and Source-success preservation.
- Membership purge, rejoin, lifecycle, account switching and export.
- Runtime, two-device, offline, hosted, native and Release-1 checks.

Skipped in this review:

- `bun run db:diff`, `bun run db:reset` and `bun run db:types` replay, because they write or mutate artifacts outside the single-report boundary.
- `bun run test`, `bun run test:db`, the full test suite, typecheck, Biome and builds.
- Hosted Supabase, runtime authorization beyond the local focused tests, SQLite, Drizzle, Sync, lifecycle, UI, native and release checks.

## Strict pre-final review

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found no defect in the bounded fam-fzdc repair evidence. Exactly one current Source Outcome declaration exists. The target generated migration and local database agree. Generated types expose the expected fields. The focused schema and RLS command passes. The broader command fails only at the protected missing Projection Job relation. Preserved quarantine hashes match. The old preview's local application status remains a separate disposable-database risk and is not treated as acceptance.

Final decision: **Narrow GO for the fam-fzdc Task 8.2 backend and generator repair only. Keep Task 8.2, Task 8.2/11.2, fam-2j83 Projection Job/F-01, SQLite, Drizzle, Sync, runtime and Release 1 open.**

Skipped: replay of mutating generator/reset/type commands, full Task 8.2 and Task 11.2 acceptance, Projection Job repair, SQLite, Drizzle, Sync, runtime, hosted, native and Release-1 checks. Risk: the local Source Outcome contract is verified, but complete Command and Participation acceptance remains blocked by the protected missing `public.gamification_projection_jobs` relation and the generated migration provenance remains corroborated rather than replayed.
