# Evidence-Index: Gamification Release 1

Dieser Index listet die Evidence je Matrixbereich am HEAD `3fcf4160`. Ein älterer Lauf bleibt Provenienz. Ein fehlender Pfad bleibt `open`.

```mermaid
flowchart LR
  M[Matrix X-01 bis X-20] --> S[Sechs Sources]
  M --> P[Neun Projektionen]
  M --> Q[Querschnitt]
  S --> I[Indexzeile]
  P --> I
  Q --> I
  I --> St{Datei und Lauf}
  St -->|Lauf benannt| Ex[executed als Provenienz]
  St -->|nicht neu an HEAD| Ne[not-executed]
  St -->|Pfad fehlt| Op[open]
```

## Leseregel

- `executed` heißt: ein benannter Bericht oder Log nennt den Lauf.
- `not-executed` heißt: die Datei existiert, dieses Gate hat sie nicht gestartet.
- `open` heißt: der Matrix-Pfad oder das Szenario fehlt.
- SHA-256 ist am 2026-11-28 in dieser Session gezogen, außer die Zeile sagt anders.
- Die Statusregel der Matrix ist unverändert. Keine Zeile wird hier `implemented`.

## Sechs Sources

| Bereich | Pfad | Klasse | Provenienz | SHA-256 | Status |
|---|---|---|---|---|---|
| X-01 Schema | `supabase/schemas/34_gamification_cooking.sql` | Schema | Checkpoint 26.11., HEAD `bcc778b0`, 23/23 | `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | executed am 26.11., an `3fcf4160` not-executed |
| X-01 RLS | `supabase/tests/gamification-cooking.test.sql` | RLS | derselbe Checkpoint | `5ed763eb0e5b9d6fe6e5d9b48d29bc5c616db5c021dc37cfa3eca5d14a2f2b37` | executed am 26.11., an `3fcf4160` not-executed |
| X-01 SQLite | `src/lib/db/schemas/cooking-sessions.ts` | SQLite | Vertrag, P-1, MMKV statt Duplikat | keiner | open |
| X-01 Sync | `src/lib/sync/gamification-source-sync.test.ts` | Sync | Checkpoint-Lücke 1, Review Abschnitt 11 | keiner | open |
| X-02 Schema | `supabase/schemas/36_gamification_shopping.sql` | Schema | Review X-02, Privilege über source-rls | `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d` | not-executed an HEAD |
| X-02 RLS | `supabase/tests/gamification-shopping.test.sql` | RLS | Matrix-Pfad, Review N-4 | keiner | open |
| X-02 SQLite | `src/lib/db/schemas/shopping.ts` | SQLite | Drizzle 39/39, 26.11. | nicht einzeln gezogen | static-only, an HEAD not-executed |
| X-03 Schema/RLS | `supabase/tests/12_meal_plan_completion.test.sql` | Schema, RLS | Checkpoint, Plan 75, im 490/490-Lauf | nicht einzeln gezogen | executed am 26.11., an HEAD not-executed |
| X-03 SQLite | `src/lib/db/schemas/meal-planner.ts` | SQLite | Drizzle 39/39 | nicht einzeln gezogen | static-only |
| X-04 Schema/RLS | `supabase/tests/32_inventory_consume_atomic.test.sql` | Schema, RLS | Checkpoint, Plan 39 | nicht einzeln gezogen | executed am 26.11., an HEAD not-executed |
| X-04 SQLite | `src/lib/db/schemas/inventory.ts` | SQLite | Drizzle 39/39 | nicht einzeln gezogen | static-only |
| X-04 Feedback | `src/features/gamification/api/completion-feedback.ts` | Feedback | Review N-3, `default` gibt `null` | `9cbabf677354550ff3862bd8c1449408c048ca19a7a87f7f9a3abc5b87994476` | open für Inventory |
| X-05 Schema | `supabase/schemas/35_gamification_recipe.sql` | Schema | Review X-05 | `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | not-executed an HEAD |
| X-05 RLS | `supabase/tests/gamification-recipe.test.sql` | RLS | Matrix-Pfad fehlt | keiner | open |
| X-05 SQLite | `src/lib/db/schemas/recipes.ts` | SQLite | Drizzle 39/39 | nicht einzeln gezogen | static-only |
| X-06 Schema/RLS | `supabase/tests/44_private_meal_log.test.sql` | Schema, RLS | Checkpoint, Plan 112 | nicht einzeln gezogen | executed am 26.11., an HEAD not-executed |
| X-06 SQLite | `src/lib/db/schemas/tracking.ts` | SQLite | vorhanden, Handoff weiter offen | nicht einzeln gezogen | static-only |
| X-01 bis X-06 Query | `src/lib/sync/gamification-query-invalidation.test.ts` | Query | Checkpoint 16/16 mit Matrix-Test | `0afabe4f4e1f99a4e7eeead314d99255614ea99591d3e6058c809fb35b8bb820` | executed am 26.11., an HEAD not-executed |
| Alle Sources Sync | `src/lib/sync/gamification-sync.integration.test.ts` | Sync | Checkpoint-Lücke 3 | keiner | open |
| Source-Identität | `src/features/gamification/domain/source-identity-property.test.ts` | Domain, Property 1 | `pbtResults` Task 1.2, Datei vorhanden | `0b3d888e5adbb26dc225c2b93b48cad69d43d2c789b6098bf82d89ae7370ac44` | not-executed an HEAD |
| Source-RLS quer | `supabase/tests/gamification-source-rls.test.sql` | RLS | Checkpoint 55/55 | `5bb198107d3879765be09d14e8acd702f90d62cd1a3abf537eab48159892a730` | executed am 26.11., an HEAD not-executed |

## Siebzehn Property-Suites

Alle Dateien existieren. Nur property-17 hat eine Berichtsangabe vom 28.11. Die übrigen hat weder die Review noch dieses Gate neu gestartet. `pbtResults` sagt `pass` für 21 Einträge. Das ersetzt kein Log.

| Task | Pfad | Klasse | SHA-256 | Status |
|---|---|---|---|---|
| 11.3 | `supabase/tests/gamification-property-02-source-revision.test.sql` | Source Revision | `932950ccd70905c23e097ec412b10d7ef22d850a8b42d4c7c10fd56e3602aa9a` | not-executed |
| 11.4 | `supabase/tests/gamification-property-03-participation-isolation.test.sql` | Participation | `1062000c9dae6f1da6d6fa8f67dbaddae8a20b4b263e28d583c6f3e6da5ddd90` | not-executed |
| 11.5 | `supabase/tests/gamification-property-04-evidence-boundary.test.sql` | Evidence-Grenze | `f405f50e16fabc079ecec675ad07b8e1966608cfc9a633528f1da6ab198995b5` | not-executed |
| 11.6 | `supabase/tests/gamification-property-05-source-counteractions.test.sql` | Gegenwege | `9b59de4010efccabe4a08157d735ba5ae51a738e1bfd49f1919e6332dc623c1d` | not-executed |
| 13.2 | `supabase/tests/gamification-property-06-contribution-privacy.test.sql` | Contributions | `ccde9457df3d80e6bdf40664817ed6394ec141cc67a92253ad2507594a7bcbfb` | not-executed |
| 13.3 | `supabase/tests/gamification-property-07-xp-ledger.test.sql` | XP | `39d1df3f245f7ecc4eb832ca68edd6486f3002fba7340d4237c805ccef41888c` | not-executed |
| 13.4 | `supabase/tests/gamification-property-08-achievement-thresholds.test.sql` | Achievements | `a2c5e4937a3e4f3d302c69445e0f73787d84fb1f3686850f1b2ff53f7f627ae8` | not-executed |
| 15.3 | `supabase/tests/gamification-property-09-private-challenge.test.sql` | Private Challenge | `e33c41dadcf7df0783e85b4810957a6bc719ada01eb0c4aecb11a5d422cb20d0` | not-executed |
| 15.4 | `supabase/tests/gamification-property-10-household-challenge.test.sql` | Household Challenge | `88f419696242e85667bb6de5a728b3089c9c89a3a7c821fe89a3208f95d92714` | not-executed |
| 15.5 | `supabase/tests/gamification-property-11-household-progress.test.sql` | Household Progress | `8b049624fafebc66d6eff61afe88df3b26b6030ce907060b798ffd147f142cf2` | not-executed |
| 14.2 | `supabase/tests/gamification-property-12-active-days-dedupe.test.sql` | Active Days | `9761067d1cf629d5ed820000c047e6eb134fa14a02fb1ea2fed83580512e1a7e` | not-executed |
| 14.3 | `supabase/tests/gamification-property-13-protection.test.sql` | Protection | `341f7d1b81a17fd56883d5b715d292532a489e7728dfe9766f12c7fcb84be6d8` | not-executed |
| 16.3 | `supabase/tests/gamification-property-14-legacy-migration.test.sql` | Legacy | `2cd38006d039d7116a52c57af4db2a38c8bca1461ffb0c638a512017fb89bcec` | not-executed |
| 17.3 | `supabase/tests/gamification-property-17-lifecycle-retention.test.sql` | Lifecycle | `881c5906ac60e3376c26b491e14411e85b08ca36f338a554e8f3ef610e0fd07f` | executed nur laut fix-report.md |
| 11.7 | `supabase/tests/gamification-property-19-timezone-versions.test.sql` | Timezone | `7ac52575ce72194af4b4f6d11bba8f70fba5ccb1299bd3321cc1f9a29fdae618` | not-executed |
| 18.3 | `supabase/tests/gamification-property-20-excluded-sources.test.sql` | Ausschlüsse | `d155210e6ab2908c2ece9790e99850caf37d572a0213a9851276f6012c943a74` | not-executed |
| 12.4 | `supabase/tests/gamification-property-21-reconciliation.test.sql` | Reconciliation | `d8ba8a5a620da577d3f7bbe01c6eb053ce2be27deed60531fe8ffa33830d7ba3` | not-executed |

Es gibt keine Datei `gamification-property-15`, `16` oder `18`. Property 15 liegt im Jest-Store. Property 18 liegt im Convergence-Test. Property 16 ist die RLS-Suite, nicht diese Reihe.

## Weitere pgTAP-Dateien

| Pfad | Klasse | Provenienz | SHA-256 | Status |
|---|---|---|---|---|
| `supabase/tests/gamification-schema.test.sql` | Schema | Checkpoint, Teil von 490/490 | `f24f82d523f7ff185531f444227891b4d51165d5f63d8e11217e7708da5e1e6a` | executed am 26.11., an HEAD not-executed |
| `supabase/tests/gamification-rls.test.sql` | RLS | Checkpoint 77/77 | `33c0caba25f62ee12ba7e39df2da6cd041149fc153916f4405bc873e889bc3a7` | executed am 26.11., an HEAD not-executed |
| `supabase/tests/gamification-participation-rls.test.sql` | RLS | Checkpoint 87/87 | `216d37d1c027932c1f647fc4b577173125dbce0798e9d553db3ce1f1352d8b76` | executed am 26.11., an HEAD not-executed |
| `supabase/tests/gamification-participation.test.sql` | Participation | Datei vorhanden, kein Einzellauf in der Review | `f0e734523d4d39f06cb39c55f11fa126d231fe6d4f5463bdca5c9a952ef14e85` | not-executed |
| `supabase/tests/gamification-commands.test.sql` | Command Ledger | Datei vorhanden | `322b7d1a5abc570e3a760b7fc2d1c4ffa85ea1f8407cb638bb91d8c7c7190935` | not-executed |
| `supabase/tests/gamification-sync-revision-cursor.test.sql` | Sync, Revision | fix-report.md, 28 Tests, neu in `e7d8e882` | `b63a184fbac61ad3b47a52b69e494560cf2cd676665cd7a77e6525d20483761c` | executed nur als Berichtsangabe |
| `supabase/tests/gamification-prepare-account-deletion.test.sql` | Delete | fix-report.md, 2 Tests, kein Log, N-6, neu in `3fcf4160` | `e5c13e0893128c9ffccfc681aa64ac7319788d1544dee1e482dc046c0c676eb3` | executed nur als Berichtsangabe |
| `supabase/tests/03_households.test.sql` | Delete-Guard | fix-report.md, 28 Tests | nicht gezogen | executed nur als Berichtsangabe |
| `supabase/tests/gamification-membership.test.sql` | Purge | Matrix X-08 | keiner | open |
| `supabase/tests/gamification-projections.test.sql` | Projektion | Matrix X-09, X-10 | keiner | open |
| `supabase/tests/gamification-streak.test.sql` | Streak | Matrix X-11, X-12 | keiner | open |
| `supabase/tests/gamification-challenges.test.sql` | Challenge | Matrix X-14, X-15 | keiner | open |
| `supabase/tests/gamification-exclusions.test.sql` | Ausschluss | Matrix X-16 | keiner | open |
| `supabase/tests/gamification-lifecycle.test.sql` | Lifecycle | Matrix X-13, X-18 | keiner | open |
| `supabase/tests/gamification-recovery.test.sql` | Recovery | Matrix X-20 | keiner | open |

## Jest- und Integrationsdateien

| Pfad | Klasse | Provenienz | SHA-256 | Status |
|---|---|---|---|---|
| `src/lib/sync/gamification-convergence.integration.test.ts` | Sync, Property 18 | Datei vorhanden, Review Abschnitt 11 indirekt | `d6b1850278028ae947d95d844191dbaf9eb56d2ac527ce2c1392daa0ab4577fb` | not-executed durch dieses Gate |
| `src/lib/sync/gamification-lifecycle-sync.integration.test.ts` | Lifecycle, Sync | neu in `e7d8e882`, 285 Zeilen laut Review | `31d43d0d9572608f1f4af307945d040518b9da3e9b3b255376e97145a1cf8404` | not-executed durch dieses Gate |
| `src/lib/sync/gamification-reconcile.test.ts` | Reconciliation | `test_2647` 2/2, später Lauf 2660 | `fed0afe22b8b73c7cfc3f6dc47ec34830cf43159f33f345b245e8f1111ca73b0` | executed am 28.11. |
| `src/lib/sync/gamification-participation-provisional.test.ts` | Participation | Rot `test_2648`, Grün in 2650 | `74474b29ec304c078146626df5b15bac8c424781a5d2abc562ea2acec42bf557` | executed am 28.11. |
| `src/lib/sync/sync-runner.test.ts` | Sync, Channel | `test_2651` und `test_2653`, 27/27 | `b3a96526b76d8e816e24cf2f1bf16c06ece469f86cef62fb5e703e857b0555d7` | executed am 28.11. |
| `src/lib/storage/installation-feedback-store.test.ts` | Feedback | neu in `e7d8e882`, Review Abschnitt 5 | `d32bef21ff4d9e43b41d5a74a614bd317de7269347291d41055482896bd9f1a3` | not-executed durch dieses Gate |
| `src/features/gamification/screens/gamification-setup-screen.test.tsx` | UI | Lauf 2660 laut Review, Fälle aus altem legacy-setup | `22c0d2477bcbeaa954d2600dcd37da0e6a43675ae2d22a7ef9fa46fa2376b842` | executed laut Review, hier not-executed |
| `src/features/dashboard/components/streak-dashboard-card-seal.test.tsx` | Legacy, UI | Rot `test_2649`, Grün danach | `bdc90e5b4f31e4328b6770a31802cb9523c9054df0a2a77304fd2dcaae70d008` | executed am 28.11. |
| `src/features/gamification/gamification-screen.test.tsx` | UI | Review: 144 Zeilen, in Lauf 2660 | `56c67aa78220a4059873af9d71c7fa329b5aaa68056bca4b031e4fcbd31c7976` | executed laut Review, hier not-executed |
| `src/features/gamification/commands.test.tsx` | UI, Commands | Review Abschnitt 6, `test -f` missing | keiner | open |
| `src/lib/sync/account-lifecycle.test.ts` | Lifecycle | Review Abschnitt 11 | keiner | open |
| `src/lib/sync/gamification-recovery.integration.test.ts` | Recovery | Review Abschnitt 11 | keiner | open |
| `src/features/gamification/mock/gamification-ui-mock.test.ts` | UI | Matrix X-19, N-4 | keiner | open |
| `src/features/gamification/feedback/feedback.test.ts` | Feedback | Matrix X-19 | keiner | open |
| `src/features/gamification/lifecycle/lifecycle.test.ts` | Lifecycle | Matrix X-18 | keiner | open |

Sammellauf der Fix-Serie: `test_logs/test_2660_28-11-26.log`, 149 Suiten, 1489 Tests, Exit 0, 28.11. 16:06. Dieses Gate hat die Log-Datei nicht neu geöffnet. Die Zahl stammt aus der Review, Abschnitt 5.

## Neun Projektionen, kurz

| Fläche | Statt des fehlenden Matrix-pgTAP | Status des Ersatzes |
|---|---|---|
| Personal Contributions | property-06 | not-executed |
| XP-Ledger | property-07 | not-executed |
| Achievements | property-08 | not-executed |
| Active Days | property-12 | not-executed |
| Streaks | `streak.ts` plus Siegel-Test | Siegel executed am 28.11., Fold-pgTAP open |
| Protection | property-13 | not-executed |
| Private Challenge | property-09 | not-executed |
| Household Challenge | property-10 | not-executed |
| Household Progress | property-11 | not-executed |

Schema der Definitionen: `supabase/schemas/30_gamification.sql`, SHA-256 `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549`. Spiegel: `src/lib/db/schemas/gamification.ts`. Frischer Spiegel-Lauf an HEAD: not-executed.

## Querschnittspfad

| Bereich | Pfad | Klasse | SHA-256 | Status |
|---|---|---|---|---|
| Command Ledger | `supabase/schemas/31_gamification_commands.sql` | Schema | `2303e991944a99efeae1ae34ab41731b0e48cfc8a79ffde8b5a323279a6761b0` | not-executed an HEAD |
| Participation | `supabase/schemas/32_gamification_participation.sql` | Schema | `599333f10bd7ca49d78e37bfc36b3d5f434ebae8955d425d54a405f6651c4cd8` | not-executed an HEAD |
| Lifecycle-Schema | `supabase/schemas/43_gamification_lifecycle.sql` | Schema | `699257653613042423e5a23a3cd24ecb0b3906626c0a949d7755bfb593bb4b18` | not-executed an HEAD |
| Matrix-Lifecycle-Pfad | `supabase/schemas/33_gamification_lifecycle.sql` | Schema | keiner | open, N-4 |
| Timezone-Opt-in | `src/features/gamification/hooks/use-gamification-commands.ts` | Timezone | `9142962e6017c3da597bb25916c5e304fe525a30cbfddb4576cbb988df8f60fe` | Issue 5 offen, kein neuer Lauf |
| Purge-Code | `src/lib/sync/gamification-reconcile.ts` | Membership | `62bc31e63e0328542ef79627ff5c6196e8fa8794a2e0cfda59e7e23d1836b063` | R2 gelesen, fam-6prn offen |
| Legacy-Siegel | `src/features/gamification/domain/legacy.ts` | Legacy | `9cd977622a9733491b8a64430076d1551269eaff16941a8fc931f7864b200dff` | not-executed an HEAD |
| Hub-UI | `src/features/gamification/components/hub.tsx` | UI | `56aaf660cffb5a8e70bebdc03cf334d07bf9851142a0a0774cb9011fe3ef4989` | static-only |
| Setup-Screen | `src/features/gamification/gamification-screen.tsx` | UI | `261a923109af5a5325947500ceef00a00344e0213f8c5c6272b39fb3a939b71f` | not-executed an HEAD |
| Verträge | `src/features/gamification/domain/contracts.ts` | Domain | `acb07c69b2935e3b86f9cbeecfe3e7bcb2e288617a1a40d302428e942430119c` | static-only |
| Source-Vertrag | `src/features/gamification/domain/source-contract.ts` | Domain | `01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef` | static-only |
| Matrix | `src/features/gamification/domain/acceptance-matrix.ts` | Matrix | `59461280595e50acba2cdab3c7817513eb5bad18dfba4b3f2bdd02ed6719687e` | gelesen, nicht editiert, alle X `not-executed` |

## Berichte

| Pfad | Klasse | Provenienz | SHA-256 | Status |
|---|---|---|---|---|
| `.kiro/verification-reports/gamification-implementation-independent-review.md` | Review | 2026-11-28, APPROVED, Ledger akzeptiert | `96c614993faace1c20c863b2cd650c5a93fd77846eb636537a0948ef4281557b` | executed als Lesequelle |
| `.kiro/verification-reports/gamification-implementation-independent-review-2026-11-27.md` | Archiv | Alt-Review, von der neuen Review ersetzt | nicht gezogen | nicht als Abnahme benutzt |
| `.kiro/verification-reports/gamification-task-10-checkpoint.md` | Checkpoint | 26.11. plus Nachtrag 28.11. | `e75f97770ebddb23971620f1619c37e7547d95b4a51101e31b77fbeeb7960194` | executed als Lesequelle |
| `.kiro/verification-reports/gamification-release-gate-2026-11-25.md` | Archiv | NO-GO vom 25.11., nicht mehr gültig | `3763ce2e27e29ca126c65e38e50b86c5949cb4714427a726f09c61514df65455` | archiviert |
| `.agents/reviews/review-gamification-grok-kimi/final-report.md` | Dual-Review | 28.11. 09:32-11:03 | `4c0be93eaf8808efe81570f0f887f8270efecb616e95db39165683ebad04e60c` | executed als Lesequelle |
| `.agents/tasks/gamification-fixes/fix-report.md` | Fix-Bericht | 28.11., pgTAP-Angaben ohne Log für R1 | `e0d51e898961ded98d275bc8253463358c32016734877ae04714163cfdd10d02` | executed als Lesequelle |
| `.agents/tasks/gamification-fixes/review.json` | Fix-Review | `verdict: APPROVED`, `findings: []` | `77e1769a69533412a6425c646e238078d5dd356279a1eb122215ea8f0c2d3adc` | executed als Lesequelle |
| `.kiro/specs/gamification/tasks.md` | Marker | Hygiene, 10-18 `[x]`, 17.4 `[~]`, 19 `[~]` | `00a1d5da33f746549b02831557fe3c7d360be40a657dcff5e5bf5d9dd77e5901` | gelesen |
| `.kiro/specs/gamification/tasks.meta.json` | Property-Notiz | 21 `pbtResults`, alle `pass` | `c605d0009a77dae3406bc64ae3da5953d82b0fddd6c798767f5f364c632d03d1` | Notiz, kein Lauf |
| `docs/ideas/gamification-ui-richtung.md` | UI-Richtung | Variante C, 28.11., N-7 aufgelöst | `80ef676fea5ec024919370b72ce54e22bd627772eb9e7b6bd4d6309302fea59b` | gelesen |

## Was offen bleibt

- Zwei-Geräte-Lücken fam-6prn.
- Offline-Opt-in, Issue 5 / P-2.
- Opt-out ohne Tombstones, Issue 1.
- Participation-Re-Sequenz, Issue 3-Rest.
- Inventory-Feedback, N-3.
- Matrix-Pfaddrift, N-4.
- Cooking-Start nur mit Plus, N-5.
- Kontolöschung ohne Log, N-6.
- P-1, P-3, P-5-Rest, P-6.
- Task 17.4 `[~]` und Task 19 `[~]`.
- Jede Suite, die dieses Gate nicht neu gestartet hat.
