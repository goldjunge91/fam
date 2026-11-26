# Fam-2j83 Projection Job and F-01 race repair

This report records the bounded fam-2j83 Projection Job and F-01 test repair. The Projection Job contract is present, but the focused Command test remains blocked before the race assertion by a local dblink fixture lock.

## Scope and status

- Work item: `it_99be1199`.
- Bead: `fam-2j83`.
- Repository: `/Volumes/Programme/github/family_app/fam`.
- Acceptance artifact: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-projection-job-race-repair.md`.
- Final evidence timestamp: `2026-11-25T22:07:47Z`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Bead remains open.
- This report makes no full Task 8.2, Task 11.2, RLS, SQLite, Sync, runtime, hosted, or Release-1 acceptance claim.

The bounded outcome is:

- `public.gamification_projection_jobs` exists in the current fam-2j83 owner schema.
- Projection Job constraints, server-only grants, RLS, `projection_pending`, and reconciliation code are present.
- The F-01 test contains an explicit server-observable start barrier.
- The F-01 test preserves the confirmed half-open interval `[started_at, ended_at)`.
- The test fixture cleanup was moved into the main pgTAP session.
- The remote fixture setup still deadlocks on `auth.users` before the F-01 race assertion.
- The remaining runtime evidence is therefore open.

## Owner boundary

Owned by this item:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`.
- The generic Command boundary, Projection Job contract, savepoint recovery, `projection_pending`, reconciliation, and shared F-01 race proof.

The current resume changed only `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`. The change moves the fixed-ID fixture cleanup from the remote dblink session to the main pgTAP session before dblink setup, and repeats cleanup after dblink disconnect. This removes the first cleanup deadlock without changing the race assertions or production SQL.

Protected and excluded paths were not edited in this resume:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/37_gamification_source_registry.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`.
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` by hand.
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/` by hand.
- `/Volumes/Programme/github/family_app/fam/tasks.md` and `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
- Contracts, Beads, Source files, fam-fzdc files, and unrelated reports.

No commit, push, reset, clean, stash, discard, or forceful overwrite ran.

## Projection Job contract evidence

The current owner file `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` contains the contract at lines 102 through 139 and the recovery implementation at lines 448 through 549.

The declaration provides:

- `household_evidence_id` and `private_evidence_id` foreign keys.
- Exactly one Evidence reference through `gamification_projection_jobs_one_evidence_check`.
- Unique job per household Evidence and private Evidence.
- `pending`, `running`, `completed`, and `failed` status values.
- Non-negative attempts and positive sync revision.
- RLS enabled.
- No `public`, `anon`, `authenticated`, or `service_role` default table rights.
- Explicit server-only grants.
- Savepoint recovery that keeps Source state committed, stores `projection_pending`, and creates a pending retry Job.
- Reconciliation that promotes the stored result and closes the Job.

The focused Command test checks these points at lines 101 through 161. Its test trigger forces one Projection failure and verifies the pending Job, Source state, saved Command result, reconciliation, and retry behavior at lines 465 through 579.

## F-01 synchronization evidence

The current test already contains the required explicit synchronization. The sequence is:

```mermaid
sequenceDiagram
  participant M as Main pgTAP session
  participant D as Disable dblink session
  participant S as Source dblink session
  participant DB as PostgreSQL
  M->>M: Hold session advisory lock source-start
  D->>DB: Start Disable and hold transaction during pg_sleep
  M->>M: Observe Source query marker in pg_stat_activity
  S->>DB: Wait on advisory xact lock at query start
  M->>D: Commit Disable
  M->>M: Release source-start session lock
  S->>DB: Run Source Command
  S-->>M: Return accepted
```

The implementation details are:

- The main session acquires `pg_advisory_lock(hashtextextended('gamification:f01:source-start', 701))`.
- The Source query uses a materialized CTE with `pg_advisory_xact_lock` on the same key.
- `tests.wait_for_session_query('gamification_race_source', 'gamification_f01_source_start')` observes the Source query before the Disable commit.
- The Disable transaction commits only after that observation.
- The main session releases the session advisory lock after the Disable commit.
- The Source Command then crosses the explicit start barrier.
- `race_source_occurred_at` is `date_trunc('milliseconds', race_disable_effective_at - interval '1 millisecond')`.
- The assertions preserve `started_at <= occurred_at` and `occurred_at < ended_at`.
- The stored `ended_at` must equal the Disable `effective_at`.
- The Source result must remain `accepted`, active, and at Source revision `1`.

The sequential F-01 check remains in the same file. It accepts a timestamp inside the confirmed interval and rejects the exact Disable endpoint after millisecond normalization.

## Existing reset and generator evidence

The reset completed before this resume. The existing reset output recorded:

```text
Command: bun run db:reset
Exit: 0
Applied migration: /Volumes/Programme/github/family_app/fam/supabase/migrations/20261125052443_declarative_sync.sql
Target: disposable local Supabase stack
```

The type generator ran only through the project workflow:

```text
Command: bun run db:types
Attempt 1: Exit 1, Failed to acquire connection
Attempt 2: Exit 1, Failed to acquire connection
Command: supabase gen types typescript --local --debug >/dev/null
Exit: 1, Failed to acquire connection
After named orphan-session cleanup:
Command: bun run db:types
Exit: 0
Result: generated through scripts/db-types.sh; no manual edit
```

The initial generator failures came from orphaned dblink sessions left by the stalled Command test. The local database container was healthy and port `54322` was reachable. Terminating only the named orphaned race sessions released the connection, after which the project generator completed.

## Targeted command results

| Command | Exit or state | Evidence |
| --- | ---: | --- |
| `bun run db:reset` | `0` | Applied `20261125052443_declarative_sync.sql`; recorded before this resume. |
| `bun run db:types` | `0` after orphan cleanup | Generated types through the project script. |
| `supabase test db --local supabase/tests/gamification-schema.test.sql` | `0` | One file, 22 tests, all successful. |
| `git diff --check` | `0` | No whitespace errors in tracked changes. |
| `supabase test db --local supabase/tests/gamification-commands.test.sql` | no exit | First stalled attempt left PIDs 27464, 27473, and 27474. |
| `supabase test db --local supabase/tests/gamification-commands.test.sql` after cleanup edit | no exit | Second attempt left PIDs 31288, 31291, and 31292 before the F-01 assertion. No third attempt was started. |
| `supabase test db --local supabase/tests/gamification-participation.test.sql` | not run | The user requested no further long test. |
| `bun run test:db` | not run | The package script expands to the broad SQL wildcard suite. |
| Full unit, integration, or database suite | not run | Explicitly outside this bounded item. |

The Command test had no returned TAP exit because the test process stayed inside dblink setup. It did not reach the explicit F-01 start-barrier assertion in the stalled runs.

## Orphan and lock evidence

The first stalled run showed:

- Driver PID `27464`, application `psql`, state `active`, wait event `DblinkGetResult`.
- Disable PID `27473`, application `gamification_race_disable`, state `active`, wait event `Lock`, relation lock.
- Source PID `27474`, application `gamification_race_source`, state `idle`.
- `pg_blocking_pids(27473)` returned driver PID `27464`.
- The driver held `AccessExclusiveLock` on `auth.users`.
- The Disable session requested `RowExclusiveLock` on `auth.users`.

After the cleanup edit, the second stalled run showed:

- Driver PID `31288`, application `psql`, state `active`, wait event `DblinkGetResult`.
- Disable PID `31291`, application `gamification_race_disable`, state `active`, wait event `Lock`, relation lock, during remote fixture setup.
- Source PID `31292`, application `gamification_race_source`, state `idle`.

Only these named local test sessions were terminated:

```text
364:true
365:true
27464:true
27474:true
27473:true
31288:true
31291:true
31292:true
```

The final verification returned no `gamification_race%` sessions.

The remaining blocker is the test harness transaction boundary. The main pgTAP driver holds relation locks while a dblink session tries to create the committed auth and household fixture. The cleanup move fixed the first cleanup path, but remote fixture setup still waits on the same lock class. This is a local test execution blocker, not evidence that the Projection Job declaration is missing.

## Current hashes

Captured at `2026-11-25T22:07:47Z`:

| Absolute path | SHA-256 | Provenance |
| --- | --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d` | Existing current fam-2j83 owner file, unchanged during final resume |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | Existing protected file, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `02ff535d00c153c9a8f1e4ec64ed4e51e51866665391c859a72171a069770984` | Current resume cleanup edit; prior hash `9c6459f708dd12be35a4d31960fffe8f3473b5ce8583c4e945bf75651f504764` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `212b178c617ef545b7424e0e79b92e4aba2682cb41084f5c670c72be00af3403` | Existing protected test, unchanged |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql` | `f24f82d523f7ff185531f444227891b4d51165d5f63d8e11217e7708da5e1e6a` | Existing schema test, unchanged |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f2c08e8006a927e09a80e35f550db09fa221cf46fc74020696059212a9f8a77f` | Generated by `bun run db:types`; no manual edit |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125052443_declarative_sync.sql` | `4185b796df951b0bea16ca1b7d4aa0106017dbb40359342e891f097fc04185b2` | Existing generated migration applied by reset; not hand-edited |

The current working tree contains unrelated pre-existing dirty and untracked work. The final report preserves it and does not interpret it as this item.

## Open gates and handoff

Keep these gates open:

- Task 8.2 full acceptance.
- Task 11.2 full acceptance.
- Command test runtime completion after a safe transaction-boundary repair.
- Participation test execution.
- Complete RLS and privilege acceptance.
- SQLite and Drizzle parity.
- Outbox, Push, Pull, Cursor, Realtime, Revision-Apply, and Reconciliation integration.
- Source handlers and Source RPCs.
- Runtime, hosted, native, lifecycle, UI, and Release-1 checks.

The next worker or conductor must not treat the static barrier as runtime proof. The next bounded repair should isolate the dblink fixture setup from the pgTAP driver's relation locks, then run the Command test once with an execution guard and inspect all named sessions after completion.

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

The strict review found that the Projection Job declaration and F-01 barrier are in the correct owner boundary. It also found that the focused Command runtime remains unproven because the dblink fixture setup deadlocks before the barrier observation.

Skipped or not checked: the Command test after the latest cleanup edit, the Participation test, broad SQL tests, full Task 8.2 and Task 11.2 gates, and all downstream RLS, SQLite, Sync, runtime, hosted, native, and Release-1 surfaces. Risk: the static F-01 synchronization is sound, but its runtime assertion still needs a separate transaction-boundary repair.
