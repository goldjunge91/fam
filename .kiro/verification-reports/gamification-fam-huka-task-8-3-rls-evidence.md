# fam-huka Task 8.3: Property-16 RLS Evidence (fam-huka own-surface slice)

## Scope

This report covers only the fam-huka-owned surface of Task 8.3 (Property 16):
the five general definition tables, their Safe-Pull views, and the privileges
declared in `supabase/schemas/30_gamification.sql` and
`supabase/schemas/99_privileges.sql`. Other Property-16 relations (fam-2j83,
fam-vuj5, fam-7n4e, fam-4w37) are owned separately and remain
**not-executed/open** here; see "Remaining open surfaces".

Binding inputs read first:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-round8-task-8-3-plan-review.md`
  (accepted NO-GO plan review; findings F-03, F-04, F-05, F-07 bind this slice)
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-2-generator-acceptance.md`
  (accepted precedent: direct focused pgTAP, reset, seed-guard deviation)

## Verdict

**fam-huka slice evidence: GO.** The focused pgTAP run passed (exit 0, 2 files,
84 tests). The full Property-16 cross-cutting gate stays open with the other
owners and the integrator.

## What changed

Only one file was created/edited by this worker:

- `supabase/tests/gamification-rls.test.sql` — extended with the Task 8.3
  role-matrix suite (new untracked file in the worktree).

No schema, migration, generated type, Bead, `tasks.md`, other-owner file, or
product code was edited. `git diff --check` exits 0. The dirty tree was
preserved; nothing was reset, stashed, cleaned, or discarded.

### Baseline manifest (before editing)

Captured 2026-11-26T04:03:56+01:00:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
git status --short entries: 96
```

Baseline hashes:

```text
df2feb31ae328c49fb65db908838d092b0932f463e4015e8e6a5d3647a25ae85  supabase/tests/gamification-rls.test.sql   (pre-edit)
f24f82d523f7ff185531f444227891b4d51165d5f63d8e11217e7708da5e1e6a  supabase/tests/gamification-schema.test.sql
cfb5734659bc31271aa562ee4e6fb0438463c3d93287cfefb4a86859e7ef385d  supabase/tests/helpers.sql
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  supabase/schemas/30_gamification.sql
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  supabase/schemas/99_privileges.sql
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  supabase/seed.sql
20bc41a4b7c06f529f52daae73fd79605f533d641860ef665386c217d9ab427d  supabase/schemas/31_gamification_commands.sql
d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea  supabase/schemas/32_gamification_participation.sql
f2c08e8006a927e09a80e35f550db09fa221cf46fc74020696059212a9f8a77f  src/lib/database.types.ts
```

### End manifest (after evidence)

Captured 2026-11-26T04:30:45+01:00:

```text
HEAD:        935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
```

End hashes:

```text
d565d302c7ce9360866f064a4d4b9b6c6dea565d6568c20ea7c66fc68f967272  supabase/tests/gamification-rls.test.sql   (edited)
059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549  supabase/schemas/30_gamification.sql       (unchanged)
2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a  supabase/schemas/99_privileges.sql       (unchanged)
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  supabase/seed.sql                          (unchanged)
```

Only `supabase/tests/gamification-rls.test.sql` changed hash. The two owned
schema files and the seed file are byte-identical to baseline.

## F-03: executable focused verification command

The plan review rejected `bun run test:db` as a wildcard guard wrapper, not an
executable focused command. Per the accepted 8.2 precedent, the direct focused
pgTAP command was used. `bun run test:db`, `bun test`, and the full suite were
NOT run.

Exact command:

```text
supabase test db --local supabase/tests/gamification-schema.test.sql supabase/tests/gamification-rls.test.sql
```

Result (from `.kiro/work/fam-huka-8-3/focused-test.log`):

```text
Started: 2026-11-26T04:26:24+01:00
Ended:   2026-11-26T04:26:27+01:00
Exit:    0
gamification-schema.test.sql .. ok
gamification-rls.test.sql ..... ok
All tests successful.
Files=2, Tests=84, Result: PASS
```

Test counts: schema file plan(22); rls file plan(62). Total 84 subtests, all
passed. The earlier attempt planned 61 but the suite actually contained 62
assertions; the plan count was corrected to 62 and the run re-executed clean.

## F-07: reset, seed provenance, and clean-guard deviation

### Reset

```text
Command: bun run db:reset
Exit: 0 (recorded 2026-11-26T04:26:05+01:00)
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
select count(*) from public.gamification_source_definitions;   -- 6
select count(*) from public.gamification_xp_rules;             -- 1
select count(*) from public.gamification_achievement_definitions; -- 3
```

### Clean-DB guard deviation (known open shared-guard repair)

```text
Command: bash scripts/check-clean-db.sh --check-only
Exit: 1
Report: {"gamification_xp_rules": 1, "gamification_source_definitions": 6, "gamification_achievement_definitions": 3}
```

The guard rejects these expected seed rows because its allowlist
(`scripts/check-clean-db.sql`) does not yet include the three Gamification
definition tables. Per the accepted 8.2 report this is a shared-guard defect,
not a data defect. The expected seed rows were NOT deleted and the guard
allowlist was NOT edited; the repair stays an open shared-guard handoff. The
guard's non-zero exit does not block the direct focused pgTAP path.

## F-04: role fixture set (fam-huka surface)

The extended `supabase/tests/gamification-rls.test.sql` builds six additional
auth users, one shared household with six membership/participation states, one
`private_meal_logs` row for the own account, and `gamification_household_participation`
rows across `enabled`/`disabled` states. All fixtures roll back with the test
transaction; post-run live counts confirm 0 residual fixture rows.

Fixtures (fam-huka surface = 5 global read-only definition tables + 5 Safe-Pull
views, no account/household-scoped rows):

| Role / state | Account | Fixture |
|---|---|---|
| Own account with a private row | alice | own `private_meal_logs` row; reads own row = 1 |
| Foreign account, no private read | bob | reads alice's `private_meal_logs` = 0; same global Safe-Pulls |
| Household member, active participation | dave | member + `gamification_household_participation` enabled; reads global pulls |
| Household admin, active participation | carol | admin + participation enabled; reads same global pulls; private foreign rows = 0 |
| Member without participation | erin | member, no participation row; reads same global pulls |
| Former member after membership loss | frank | `household_members` row deleted; still reads global pulls; foreign private rows = 0 |
| Household opt-out, retained household history | grace | member + participation `disabled` with `participation_revision` 2; reads same global pulls |
| Anonymous client | anon | all 5 Safe-Pulls and direct table reads raise `42501` |
| Controlled server path | service_role | has INSERT (versioned publish), no UPDATE/DELETE on definitions |

Admin-widening check (carol): reads identical global Safe-Pull contents and
zero foreign private rows, proving household-admin rights do not widen access
to private account data on this surface.

## F-05: relation-exact write-denials (fam-huka relations only)

Direct write-denials were asserted per fam-huka relation with
`INSERT`/`UPDATE`/`DELETE` as applicable, each raising `42501` for
`authenticated` clients. The allowed server operation for all five relations is
a versioned `INSERT` via `service_role` (immutable, append-only definitions);
no role receives `UPDATE` or `DELETE` because definitions are immutable and
guarded by `private.prevent_gamification_definition_mutation()` triggers.

| Relation | INSERT denied | UPDATE denied | DELETE denied | Allowed server op |
|---|---|---|---|---|
| `gamification_source_definitions` | yes | yes | yes | service_role versioned INSERT |
| `gamification_xp_rules` | yes | yes | yes | service_role versioned INSERT |
| `gamification_achievement_definitions` | yes | yes | yes | service_role versioned INSERT |
| `gamification_private_challenge_definitions` | yes | yes | yes | service_role versioned INSERT |
| `gamification_household_challenge_definitions` | yes | yes | yes | service_role versioned INSERT |

Task 8.1 already asserted the INSERT denials and authenticated has no
insert/update/delete table privilege on all five. Task 8.3 adds the UPDATE and
DELETE denials per relation and the `service_role` INSERT/no-UPDATE/no-DELETE
assertions, completing the matrix.

## Not executed / open

Per the plan review and ownership split, the following remain
**not-executed/open** and are out of fam-huka scope:

- **fam-2j83 slice**: command, participation, household_evidence,
  private_evidence, personal/household participation and intervals, timezone
  version relations. Not covered here.
- **fam-vuj5 slice**: personal progress, XP grants, achievement states, active
  days, protection days, streaks. Not covered here.
- **fam-7n4e slice**: challenges and household progress. Not covered here.
- **fam-4w37 slice**: private meal logs projection RLS beyond the own-row
  fixture used only as context. Not covered here.
- **Household-pull concretization** (F-06): the minimized household projection
  pull (view/columns) is not defined yet; no household-progress pull exists on
  the fam-huka surface. Open with its owner.
- **Integrator cross-cutting gate**: full Property-16 evidence across all
  owners remains open and is not claimed by this report.
- **Shared clean-DB guard repair** (F-07): allowlist must add the three
  Gamification definition tables. Open shared-guard handoff; not edited here.

## Environmental note

The local docker DB container crashed and re-initialized its volume several
times during the session (host memory pressure, ~1.4 GB free). The accepted
focused pgTAP run completed cleanly (exit 0) before the instability; the final
live state was re-verified seeded (6/1/3) and fixture-free (0 residual
household/private rows). The evidence above reflects the completed clean run.

## Final integrity check

```text
Command: git diff --check
Exit: 0
```

No trailing-whitespace errors in the edited test file or this report.
