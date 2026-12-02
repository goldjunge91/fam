# fam-2j83 Task 8.3: Property-16 RLS Evidence (fam-2j83 own-surface slice)

## Scope

This report covers only the fam-2j83-owned surface of Task 8.3 (Property 16):
the relations declared in `supabase/schemas/31_gamification_commands.sql` and
`supabase/schemas/32_gamification_participation.sql` — command results, source
operations, household evidence, private evidence, personal and household
participation, personal and household intervals, and account and household
timezone versions. Other Property-16 relations (fam-huka, fam-vuj5, fam-7n4e,
fam-4w37, fam-fzdc) are owned separately and remain **not-executed/open** here;
see "Remaining open surfaces".

Binding inputs read first:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round8-task-8-3-plan-review.md`
  (accepted NO-GO plan review; findings F-03, F-04, F-05, F-07 bind this slice)
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-task-8-3-rls-evidence.md`
  and its independent GO review (format precedent)

## Verdict

**fam-2j83 slice evidence: GO.** The focused pgTAP run passed (exit 0, 1 file,
87 tests). The full Property-16 cross-cutting gate stays open with the other
owners and the integrator.

## What changed

Only one file was created by this worker:

- `supabase/tests/gamification-participation-rls.test.sql` — new fam-2j83-owned
  pgTAP suite with the Task 8.3 role matrix and relation-exact write-denials
  (new untracked file in the worktree).

No schema, migration, generated type, Bead, `tasks.md`, other-owner file
(including `supabase/tests/gamification-rls.test.sql`), or product code was
edited. `git diff --check` exits 0. The dirty tree was preserved; nothing was
reset, stashed, cleaned, or discarded.

### Baseline manifest (before editing)

Captured 2026-11-26T04:47:24+01:00:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
git status --short entries: 98
```

Baseline hashes:

```text
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  supabase/schemas/30_gamification.sql
20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d  supabase/schemas/31_gamification_commands.sql
d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea  supabase/schemas/32_gamification_participation.sql
0e027a43b7761d6131c01b57af4b766a7b137b66a9d49f0280bb93e23fd65d5b  supabase/schemas/37_gamification_source_registry.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  supabase/schemas/99_privileges.sql
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  supabase/seed.sql
cfb5734659bc31271aa562ee4e6fb0438463c3d93287cfefb4a86859e7ef385d  supabase/tests/helpers.sql
d565d302c7ce9360866f064a4d4b9b6c6dea565d6568c20ea7c66fc68f967272  supabase/tests/gamification-rls.test.sql
ls: supabase/tests/gamification-participation-rls.test.sql: No such file or directory
```

### End manifest (after evidence)

Captured 2026-11-26T05:03:59+01:00:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
git status --short entries: 99
```

End hashes:

```text
9504a562420aa239ecc824f57062dc4817251bfe02af177a601034b30095e413  supabase/tests/gamification-participation-rls.test.sql   (created)
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  supabase/schemas/30_gamification.sql                     (unchanged)
20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d  supabase/schemas/31_gamification_commands.sql            (unchanged)
d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea  supabase/schemas/32_gamification_participation.sql       (unchanged)
0e027a43b7761d6131c01b57af4b766a7b137b66a9d49f0280bb93e23fd65d5b  supabase/schemas/37_gamification_source_registry.sql     (unchanged)
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  supabase/schemas/99_privileges.sql                       (unchanged)
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  supabase/seed.sql                                        (unchanged)
cfb5734659bc31271aa562ee4e6fb0438463c3d93287cfefb4a86859e7ef385d  supabase/tests/helpers.sql                               (unchanged)
d565d302c7ce9360866f064a4d4b9b6c6dea565d6568c20ea7c66fc68f967272  supabase/tests/gamification-rls.test.sql                 (unchanged)
```

Only the new test file appeared. The owned schema files, the seed file,
helpers, and the fam-huka test file are byte-identical to baseline.

## F-03: executable focused verification command

Per the plan review, `bun run test:db` is a wildcard guard wrapper, not an
executable focused command. The direct focused pgTAP command was used.
`bun run test:db`, `bun test`, the full suite, and
`gamification-commands.test.sql` (known dblink race-fixture deadlock) were NOT
run.

Exact commands:

```text
bun run db:reset
supabase test db --local supabase/tests/gamification-participation-rls.test.sql
```

Results (from `.kiro/work/fam-2j83-8-3/reset.log` and
`.kiro/work/fam-2j83-8-3/focused-test.log`):

```text
bun run db:reset
  Ended: 2026-11-26T04:48:xx+01:00  Exit: 0  (target: local stack 127.0.0.1:54322)

supabase test db --local supabase/tests/gamification-participation-rls.test.sql
  Started: 2026-11-26T05:03:51+01:00
  Ended:   2026-11-26T05:03:54+01:00
  Exit:    0
  gamification-participation-rls.test.sql .. ok
  All tests successful.
  Files=1, Tests=87, Result: PASS
```

Test count: plan(87), 87 subtests, all passed. Two intermediate runs failed
during fixture development (a `gamification_auth_required` error from calling
`set_gamification_timezone` unauthenticated as postgres, and a not-null
violation on `source_definition_version`); both were fixture bugs in the new
test file, fixed before the green run. A first plan-count mismatch (82 vs 87
assertions) was corrected by setting plan(87).

## F-07: reset, seed provenance, and clean-guard deviation

### Reset

```text
Command: bun run db:reset
Exit: 0
Target: disposable local Supabase at 127.0.0.1:54322
```

The local instance is disposable. No remote/linked command ran.

### Seed provenance

The seed rows come from `supabase/seed.sql` (lines 986-1030):

- 6 `gamification_source_definitions` rows;
- 1 `gamification_xp_rules` row (`source-outcome-xp`, version 1);
- 3 `gamification_achievement_definitions` rows.

Verified live post-reset:

```text
gamification_source_definitions = 6
gamification_xp_rules = 1
gamification_achievement_definitions = 3
```

### Clean-DB guard deviation (known open shared-guard repair)

```text
Command: bash scripts/check-clean-db.sh --check-only
Exit: 1
Report: {"gamification_xp_rules": 1, "gamification_source_definitions": 6, "gamification_achievement_definitions": 3}
```

The guard rejects these expected seed rows because its allowlist
(`scripts/check-clean-db.sql`) does not yet include the three Gamification
definition tables. This is the same shared-guard defect the fam-huka slice
documented. The expected seed rows were NOT deleted and the guard allowlist was
NOT edited; the repair stays an open shared-guard handoff. The guard's
non-zero exit does not block the direct focused pgTAP path.

## F-04: role fixture set (fam-2j83 surface)

The new test file builds seven auth users, one shared household with six
membership/participation states, household timezone versions, Alice's personal
participation enabled via the real command RPC
(`apply_gamification_command('personal_participation.enable')`), one personal
interval, one household interval, one private evidence row and one household
evidence row. All fixtures roll back with the test transaction; post-run live
counts confirm 0 residual rows in all ten owned relations.

Fixtures and assertions:

| Role / state | Account | Asserted |
|---|---|---|
| Own account | alice | reads own personal participation (1), personal intervals (1), account timezone versions (1), household participation (1), household intervals (1) |
| Foreign account | bob | alice's personal participation = 0, personal intervals = 0, account timezone versions = 0, household participation = 0, household intervals = 0 |
| Household member, active participation | dave | reads household timezone versions = 1 |
| Household admin, active participation | carol | reads household timezone versions = 1; alice's personal participation = 0 and personal intervals = 0 (admin rights do not widen private account data) |
| Member without participation | erin | reads household timezone versions = 0 |
| Former member after membership loss | frank (membership row deleted) | reads household timezone versions = 0; foreign private data = 0 |
| Household opt-out, retained history | grace (disabled, participation_revision 2) | reads own household participation = 1; household timezone versions = 0 (disabled); disabled row with revision > 0 retained |
| Anonymous client | anon | personal participation, household participation, personal intervals, account timezone versions, command results reads all raise `42501` |
| Controlled server path | service_role | has SELECT/INSERT/UPDATE on both participation tables; SELECT/INSERT on intervals and timezone versions |

Admin-widening check (carol): household-admin rights do not widen access to
private account data on this surface.

## F-05: relation-exact write-denials (fam-2j83 relations only)

Direct write-denials were asserted per fam-2j83 relation with
`INSERT`/`UPDATE`/`DELETE`, each raising `42501` for `authenticated` clients.
The allowed server operation per relation:

| Relation | INSERT denied | UPDATE denied | DELETE denied | Allowed server op |
|---|---|---|---|---|
| `gamification_command_results` | yes | yes | yes | `apply_gamification_command` RPC (security definer) |
| `gamification_source_operations` | yes | yes | yes | `apply_gamification_command` RPC |
| `gamification_household_evidence` | yes | yes | yes | server-side evidence write inside the command RPC; projection marker via `reconcile_gamification_projection` (service_role) |
| `gamification_private_evidence` | yes | yes | yes | server-side evidence write inside the command RPC; projection marker via `reconcile_gamification_projection` (service_role) |
| `gamification_personal_participation` | yes | yes | yes | `apply_gamification_command` RPC |
| `gamification_household_participation` | yes | yes | yes | `apply_gamification_command` RPC |
| `gamification_personal_intervals` | yes | yes | yes | server-side interval open/close inside the participation RPC (append-only: `guard_gamification_interval_close` trigger; one-time close only) |
| `gamification_household_intervals` | yes | yes | yes | server-side interval open/close inside the participation RPC (append-only, same trigger) |
| `gamification_account_timezone_versions` | yes | yes | yes | `set_gamification_timezone` RPC (append-only: `guard_gamification_append_only` trigger) |
| `gamification_household_timezone_versions` | yes | yes | yes | `set_gamification_timezone` RPC (append-only, same trigger) |

Additionally asserted:

- `authenticated` has no SELECT privilege on the four server-internal
  relations (command results, source operations, household evidence, private
  evidence) and no INSERT/UPDATE/DELETE on any of them.
- `relrowsecurity = true` on all ten owned relations.
- `service_role` privileges match the declared grants (participation tables:
  SELECT/INSERT/UPDATE; intervals and timezone versions: SELECT/INSERT, with
  append-only enforced by triggers rather than grants, matching the schema).

The append-only contract for intervals, timezone versions, evidence, and
command results is enforced by the declared triggers
(`guard_gamification_interval_close`, `guard_gamification_append_only`,
`guard_gamification_evidence_revision`,
`guard_gamification_command_result_revision`). Trigger behaviour itself is
covered by the schema test suites and stays out of this RLS slice.

## Not executed / open

Per the plan review and ownership split, the following remain
**not-executed/open** and are out of fam-2j83 scope:

- **fam-huka slice**: five general definition tables and Safe-Pulls. Delivered
  separately (accepted GO).
- **fam-vuj5 slice**: personal progress, XP grants, achievement states, active
  days, protection days, streaks. Not covered here.
- **fam-7n4e slice**: challenges and household progress. Not covered here.
- **fam-4w37 slice**: private meal logs projection RLS. Not covered here.
- **fam-fzdc slice**: `gamification_source_outcomes` registry (owned in
  `37_gamification_source_registry.sql`) and `gamification_projection_jobs`.
  Not covered here.
- **Household-pull concretization** (F-06): the minimized household projection
  pull (view/columns) is not defined yet; household evidence stays
  server-internal on this surface. Open with its owner.
- **Integrator cross-cutting gate**: full Property-16 evidence across all
  owners remains open and is not claimed by this report.
- **Shared clean-DB guard repair** (F-07): allowlist must add the three
  Gamification definition tables. Open shared-guard handoff; not edited here.

## Final integrity check

```text
Command: git diff --check
Exit: 0
```

Post-run live counts (fixture rollback confirmed):

```text
personal_participation=0, household_participation=0,
personal_intervals=0, household_intervals=0,
account_timezone_versions=0, household_timezone_versions=0,
private_evidence=0, household_evidence=0,
command_results=0, source_operations=0
seed intact: source_definitions=6, xp_rules=1, achievement_definitions=3
```

No trailing-whitespace errors in the new test file or this report.
