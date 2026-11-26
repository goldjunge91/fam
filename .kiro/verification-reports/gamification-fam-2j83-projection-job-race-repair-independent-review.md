# Independent review: fam-2j83 Projection Job and F-01 race repair

## Verdict

**NO-GO for narrow runtime acceptance.**

The live Projection Job declaration and the F-01 synchronization design are statically present in the fam-2j83 owner boundary. The focused Command test did not return an exit or reach the F-01 race assertion. The dblink fixture setup still blocks on local relation locks. Therefore the repair has no completed runtime proof and cannot receive a narrow overall GO.

This is a bounded review of the Projection Job and F-01 race repair only. It does not accept Task 8.2, Task 11.2, RLS, SQLite, Sync, runtime, hosted, native, or Release-1 gates.

## Review inputs and boundaries

- Author report reviewed: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-projection-job-race-repair.md`.
- Author evidence timestamp: `2026-11-25T22:07:47Z`.
- Current `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Current `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Reviewed owner files only:
  - `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
  - `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- Protected boundaries were not edited. No reset, clean, stash, discard, commit, push, or forceful overwrite ran.
- The pre-existing dirty and quarantined worktree remains preserved.

## Current hashes

The following current SHA-256 values match the hashes recorded in the author report:

| Path | SHA-256 |
| --- | --- |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `02ff535d00c153c9a8f1e4ec64ed4e51e51866665391c859a72171a069770984` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `212b178c617ef545b7424e0e79b92e4aba2682cb41084f5c670c72be00af3403` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql` | `f24f82d523f7ff185531f444227891b4d51165d5f63d8e11217e7708da5e1e6a` |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f2c08e8006a927e09a80e35f550db09fa221cf46fc74020696059212a9f8a77f` |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125052443_declarative_sync.sql` | `4185b796df951b0bea16ca1b7d4aa0106017dbb40359342e891f097fc04185b2` |

`git diff --check` returned exit `0` during this review.

## Projection Job review

**Static result: GO for the declaration and recovery contract only.**

The current owner schema contains `public.gamification_projection_jobs` at lines 102-133 of SQL31. The table has:

- Separate household and private Evidence foreign keys.
- Exactly-one-Evidence enforcement.
- Unique Evidence references.
- `pending`, `running`, `completed`, and `failed` statuses.
- Non-negative attempts and positive sync revision checks.
- RLS enabled at line 135.
- No client table rights and explicit server-only grants.

`private.apply_gamification_projection` starts at line 448. Its savepoint path promotes Evidence and writes a completed Job. Its exception path preserves Source state, marks Evidence `projection_pending`, writes a pending retry Job, and returns `projection_pending`. The author report records that the focused schema test passed with exit `0`, 22 tests successful. This review did not treat that static or schema evidence as full Task 8.2 acceptance.

## F-01 synchronization review

**Static result: GO for the barrier design only. Runtime result: OPEN.**

The current Command test contains the claimed synchronization:

- It starts the Disable dblink session and holds the transaction during `pg_sleep`.
- The Source query contains the materialized `gamification_f01_source_start` CTE.
- The CTE takes the matching transaction advisory lock.
- The main pgTAP session observes the Source query with `tests.wait_for_session_query` before committing Disable.
- The session advisory lock is released only after the Disable commit.
- The Source result is then collected and must be `accepted`.
- The Source timestamp is one millisecond before the Disable `effective_at`.
- Assertions preserve the half-open interval: `started_at <= occurred_at` and `occurred_at < ended_at`.
- The test asserts that `ended_at` equals Disable `effective_at`, the Source remains active, and Source revision is `1`.

The explicit barrier appears around lines 861-906. The sequential endpoint checks remain present before the two-session race. The cleanup edit is present: fixed-ID rows are deleted in the main session before dblink setup at lines 707-710, and cleanup repeats after both dblink connections disconnect at lines 963-968.

## Runtime evidence and focused command exits

The author report records these exact outcomes:

| Command | Result | Review interpretation |
| --- | --- | --- |
| `bun run db:reset` | Exit `0` | Existing disposable local reset evidence. |
| `bun run db:types` | Exit `0` after named orphan-session cleanup | Generator provenance is recorded; no manual type edit was claimed. |
| `supabase test db --local supabase/tests/gamification-schema.test.sql` | Exit `0`, 22 tests | Supports the static Projection Job checks only. |
| `git diff --check` | Exit `0` | Current tree has no whitespace errors. |
| `supabase test db --local supabase/tests/gamification-commands.test.sql` | No exit, first run stalled | The driver remained in `DblinkGetResult`; the F-01 assertion was not reached. |
| Same Command test after cleanup edit | No exit, second run stalled | Fixture setup still blocked before the F-01 assertion. |
| `supabase test db --local supabase/tests/gamification-participation.test.sql` | Not run | No fresh Participation evidence. |

The author report identifies the remaining lock chain: the main pgTAP driver holds relation locks while the dblink fixture setup attempts to create `auth.users` and household rows. The cleanup move removed the first cleanup path but did not remove the setup lock. Named local race sessions were terminated, and the final verification found no `gamification_race%` sessions. That cleanup protects the disposable local database; it does not turn the stalled test into a passing runtime proof.

## Open gates

The following gates remain explicitly open:

- Task 8.2 full acceptance.
- Task 11.2 full acceptance.
- F-01 runtime completion after a safe dblink transaction-boundary repair.
- Participation test execution.
- Complete RLS and privilege acceptance.
- SQLite and Drizzle parity.
- Outbox, Push, Pull, Cursor, Realtime, Revision-Apply, and Reconciliation integration.
- Source handlers and Source RPCs.
- Runtime, hosted, native, lifecycle, UI, and Release-1 checks.

## Independent conclusion

The author repair is structurally credible for the Projection Job declaration and for the F-01 start-barrier design. The cleanup change is present and the preserved open-gate boundaries match the requested scope. The Command test still has no exit and does not reach the race assertion, so the runtime race repair remains unproven. This review therefore returns **NO-GO for the narrow Projection Job/F-01 repair overall**, with a limited static GO for the declaration and synchronization design only.

Skipped or not checked: rerunning the hanging Command test, the Participation test, broad SQL tests, full Task 8.2 and Task 11.2 acceptance, and all downstream RLS, SQLite, Sync, runtime, hosted, native, and Release-1 surfaces. Risk: the static barrier may be correct, but the local fixture transaction boundary still prevents runtime verification.
