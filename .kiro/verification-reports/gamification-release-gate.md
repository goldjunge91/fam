# Release-Gate: Gamification Release 1

Release 1 wird mit benannten Risiken angenommen. Die Matrix bleibt `not-executed`, und dieses Gate schließt keine fehlende Evidence.

## Urteil

**Angenommen mit benannten Risiken.**

Release 1 wird angenommen, weil die akzeptierte Review APPROVED ist und keinen Befund als Blocker einstuft. Die Matrix bleibt `not-executed`, und jede fehlende Runtime-, DB- oder Sync-Evidence bleibt offen.

```mermaid
flowchart TD
  A[Ledger-Review APPROVED] --> B[Gate liest nur]
  B --> C{Evidence an HEAD neu gelaufen?}
  C -->|nein| D[Status bleibt not-executed]
  C -->|Datei fehlt| E[Status open]
  D --> F[Annahme mit benannten Risiken]
  E --> F
  F --> G[Task 19 bleibt teilweise]
```

## Grenzen dieses Gates

- Owner ist `fam-gqde`. Datum ist 2026-11-28.
- Branch ist `feat/gamification-source-contracts`.
- `git rev-parse HEAD` liefert `3fcf41607b3bd2af718bdce2b9502116c37a9075`.
- Die Review vom 2026-11-28 ist die Hauptquelle. Verdict dort: **APPROVED mit offenen Befunden**.
- Der Conductor hat das Ledger-Item akzeptiert. Dieses Gate liest die Review nur.
- `acceptance-matrix.ts` bleibt unangetastet. Owner ist `fam-9dmn`.
- Es gibt keinen Produktfix, keinen Commit und keine Bead-Änderung.
- Die Alt-Datei vom 25.11. liegt als `gamification-release-gate-2026-11-25.md`.
- Ihr Hash ist `3763ce2e27e29ca126c65e38e50b86c5949cb4714427a726f09c61514df65455`.
- Jener Bericht war NO-GO bei HEAD `935540dd`. Er gilt nicht mehr.

Dieses Gate hat nur gelesen. Ausgeführt wurden `git rev-parse`, `git status --short`, `git diff --stat`, `shasum -a256`, `ls` und `rg`. Nicht ausgeführt sind diese Kommandos:

- `bun run test`
- `bun run test:db`
- `bun run typecheck`
- `bun run check`
- `bun run db:reset`
- `bun run db:diff`
- `bun run db:types`

## Manifest

| Anker | Wert |
|---|---|
| HEAD | `3fcf41607b3bd2af718bdce2b9502116c37a9075` |
| `origin/main` laut Review | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| Matrix-Statusregel | unverändert, siehe unten |
| Marker nach Hygiene | 10 bis 18 `[x]`, inklusive 16.2. 17.4 `[~]`. 19 `[~]`. |
| Produktcode seit Review | Hashes unten stimmen mit Review-Abschnitt 2 überein |

`git diff --stat` zeigt seit HEAD nur Doku und Einstellungen. Geändert sind `tasks.md` (18 Zeilen), `tasks.meta.json` (150 Zeilen), die Review, der Checkpoint (10 Zeilen) und `.vscode/settings.json`. Produktcode ist nicht im Diff.

| Datei | SHA-256 jetzt | Bezug zur Review |
|---|---|---|
| `acceptance-matrix.ts` | `59461280595e50acba2cdab3c7817513eb5bad18dfba4b3f2bdd02ed6719687e` | identisch |
| `contracts.ts` | `acb07c69b2935e3b86f9cbeecfe3e7bcb2e288617a1a40d302428e942430119c` | identisch |
| `source-contract.ts` | `01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef` | identisch |
| `03_households.sql` | `04ab934057fa22b0b4c8a2099c922b95084d695c94f4115b1ed318df6aceca53` | identisch |
| `43_gamification_lifecycle.sql` | `699257653613042423e5a23a3cd24ecb0b3906626c0a949d7755bfb593bb4b18` | identisch |
| `gamification-outbox.ts` | `1be125ebee3b83eb6010a0105aa424396bba77bfca87e9ddf2006cf9e5df1317` | identisch |
| `gamification-push.ts` | `677adae780c00b755c4a07b9902a6293d0e9fd8376c004334254ca5fb5f13443` | identisch |
| `gamification-reconcile.ts` | `62bc31e63e0328542ef79627ff5c6196e8fa8794a2e0cfda59e7e23d1836b063` | identisch |
| `pull.ts` | `c83c0aa642f212b9b72d4f32a3b34c3a4dad4c17c4055018e7559d32aa75ba24` | identisch |
| `sync-runner.ts` | `f648415233bbcaf483b14cb0798e35ebd7c41aba526269579094c6a6d3cdaf47` | identisch |
| `use-gamification-commands.ts` | `9142962e6017c3da597bb25916c5e304fe525a30cbfddb4576cbb988df8f60fe` | identisch |
| `streak.ts` | `77d224d9a696ae50efad7cb715bb20206ee8b4b0097bb97623b4bb21d8179be3` | identisch |
| `legacy.ts` | `9cd977622a9733491b8a64430076d1551269eaff16941a8fc931f7864b200dff` | identisch |
| `hub.tsx` | `56aaf660cffb5a8e70bebdc03cf334d07bf9851142a0a0774cb9011fe3ef4989` | identisch |
| `gamification-screen.tsx` | `261a923109af5a5325947500ceef00a00344e0213f8c5c6272b39fb3a939b71f` | identisch |
| `tasks.md` | `00a1d5da33f746549b02831557fe3c7d360be40a657dcff5e5bf5d9dd77e5901` | Review-Anker `647d1168753626cbaa453e8f605c584fe0754cdf7222e3dc668b66356c51e60b` ist überholt |
| `tasks.meta.json` | `c605d0009a77dae3406bc64ae3da5953d82b0fddd6c798767f5f364c632d03d1` | Hygiene, `pbtResults` hat 21 Einträge |
| Review 2026-11-28 | `96c614993faace1c20c863b2cd650c5a93fd77846eb636537a0948ef4281557b` | Arbeitsbaum, nicht der Commit |
| Checkpoint | `e75f97770ebddb23971620f1619c37e7547d95b4a51101e31b77fbeeb7960194` | inklusive Nachtrag 2026-11-28 |

Weitere Review-Anker, hier unverändert neu gezogen:

- `final-report.md`: `4c0be93eaf8808efe81570f0f887f8270efecb616e95db39165683ebad04e60c`
- `fix-report.md`: `e0d51e898961ded98d275bc8253463358c32016734877ae04714163cfdd10d02`
- `review.json`: `77e1769a69533412a6425c646e238078d5dd356279a1eb122215ea8f0c2d3adc`

## Statusregel

Die Regel in `acceptance-matrix.ts` bleibt wörtlich gültig. `implemented` gilt erst nach bestandenem Evidence-Kommando am aktuellen Manifest. `local-contract` gilt für reine Domain-Evidence. `static-only` gilt für geprüfte statische Evidence. `not-executed` gilt für fehlende oder nicht gelaufene Evidence. `not-applicable` braucht einen expliziten Grund.

Alle 20 X-Zeilen stehen in der Matrix auf `not-executed`. Dieses Gate setzt keine Zeile auf `implemented`. Ein älterer Lauf ist Provenienz. Er ist kein neuer Lauf an HEAD `3fcf4160`.

## Sechs Sources

Jede Source behält die fünf Klassen Schema, RLS, SQLite, Sync und Query. Dazu kommen stabile ID, Retry, Gegenweg, `projection_pending`, Scope, Query-Key und Purge. Der Handoff-Text steht in `tasks.md`. Ein Code-Register mit den 13 Feldnamen gibt es nicht. Das ist vertragsgemäß.

### X-01 `cooking_session_completed` (fam-hrci)

- Scope ist Haushalt. Die technische ID ist `cooking_sessions.id`.
- Gegenwege sind `reopen` und `recomplete`.
- Retry liegt in den Domain-Tests. Dieses Gate hat sie nicht gestartet.
- `projection_pending` ist über Cooking-Assertion 6 und den Savepoint belegt.
- Der Query-Key im Handoff bleibt `not-executed/open`.
- Purge ist nur die Vertragsregel. Die DB-Suite fehlt.
- N-5: der Session-Start in `cooking-mode-screen.tsx` läuft nur mit Plus.

| Klasse | Pfad und SHA-256 | Kommando oder Grund | Status |
|---|---|---|---|
| Schema | `supabase/schemas/34_gamification_cooking.sql` `a91af6bd90b8551967c2fd3da6a06a1c1e0a6ccd59c9208b450f7c915c76bbd9` | Checkpoint 26.11., cooking pgTAP 23/23, HEAD `bcc778b0` | an `3fcf4160` not-executed |
| RLS | `gamification-cooking.test.sql` `5ed763eb0e5b9d6fe6e5d9b48d29bc5c616db5c021dc37cfa3eca5d14a2f2b37` | derselbe Checkpoint, 23/23 | an `3fcf4160` not-executed |
| SQLite | `src/lib/db/schemas/cooking-sessions.ts` | Datei fehlt. Vertrag verbietet das Duplikat. Evidence liegt in MMKV. | open, P-1 |
| Sync | `src/lib/sync/gamification-source-sync.test.ts` | Datei fehlt. Pull, Cursor und Revision-Apply bleiben offen. | open |
| Query | `gamification-query-invalidation.test.ts` `0afabe4f4e1f99a4e7eeead314d99255614ea99591d3e6058c809fb35b8bb820` | Checkpoint 16/16 zusammen mit der Matrix | an `3fcf4160` not-executed |

Zeilenstatus: teilweise belegt. Zwei-Geräte-Konvergenz bleibt offen.

### X-02 `shopping_run_completed` (fam-mxzm)

- Scope ist Haushalt. Die technische ID ist `shopping_runs.id`.
- Gegenwege sind `reverse` und `restore`.
- Stabile Run-ID und atomarer Transfer sind in `use-complete-shopping-run.ts` beschrieben.
- Der Query-Key nennt Einkauf, Kühlschrank und Transaktionen.
- Eine eigene Shopping-pgTAP-Datei gibt es nicht.

| Klasse | Pfad und SHA-256 | Kommando oder Grund | Status |
|---|---|---|---|
| Schema | `36_gamification_shopping.sql` `4abbbacf39d4f641dc0636a94b1dde31c68855c213b8524f225fca18b563642d` | Privilege über source-rls, Checkpoint 55/55 | an `3fcf4160` not-executed |
| RLS | `gamification-shopping.test.sql` | Matrix-Pfad fehlt. Abdeckung nur über source-rls. | open als Matrix-Pfad |
| SQLite | `src/lib/db/schemas/shopping.ts` | Drizzle-Integration 39/39 am 26.11. | static-only, nicht neu |
| Sync | `gamification-source-sync.test.ts` | Datei fehlt. Pull und Reconciliation offen. | open |
| Query | `gamification-query-invalidation.test.ts` | Checkpoint 16/16 | an `3fcf4160` not-executed |

Zeilenstatus: teilweise belegt.

### X-03 `meal_plan_completed` (fam-6vov)

- Scope ist Haushalt. Die technische ID ist `meal_plans.completion_id`.
- Gegenwege sind `reopen` und `recomplete`.
- Die Server-ID kommt aus `public.set_meal_plan_completion`.
- Die Review nennt diesen Handoff den stärksten. Die Matrix bleibt trotzdem `not-executed`.
- pgTAP `12_meal_plan_completion.test.sql` hat Plan 75. Lauf nur am 26.11.

| Klasse | Pfad | Kommando oder Grund | Status |
|---|---|---|---|
| Schema | `supabase/schemas/14_meal_plans.sql` | Checkpoint, Datei im 490/490-Lauf | an `3fcf4160` not-executed |
| RLS | `12_meal_plan_completion.test.sql` | derselbe Lauf | an `3fcf4160` not-executed |
| SQLite | `src/lib/db/schemas/meal-planner.ts` | vorhanden, Drizzle 39/39 am 26.11. | static-only |
| Sync | `gamification-source-sync.test.ts` | Datei fehlt. Engine-Cursor ist nur Review-Lesart. | open |
| Query | `gamification-query-invalidation.test.ts` | Checkpoint 16/16. Key `['meal-plan',householdId,weekStartDate]` | an `3fcf4160` not-executed |

Zeilenstatus: belegt in der Review, hier nicht neu ausgeführt.

### X-04 `inventory_consumed` (fam-xdyu)

- Scope ist Haushalt. Die technische ID ist `transactions.consume_operation_id`.
- Gegenwege sind `undo` und `redo`.
- Drei Server-RPCs liegen in `08_inventory.sql`. Der tote Typ `apply_inventory_consume` ist weg.
- `projection_pending` bleibt indirekt über die Command-Boundary.
- Completion-Feedback fehlte zum Gate-Zeitpunkt. Das war N-3. Es ist seit dem 28.11. aufgelöst (siehe „Aufgelöste Hygiene").

| Klasse | Pfad | Kommando oder Grund | Status |
|---|---|---|---|
| Schema | `supabase/schemas/08_inventory.sql` | Checkpoint, `32_inventory_consume_atomic.test.sql`, Plan 39 | an `3fcf4160` not-executed |
| RLS | dieselbe pgTAP-Datei | Checkpoint | an `3fcf4160` not-executed |
| SQLite | `src/lib/db/schemas/inventory.ts` | Drizzle 39/39 am 26.11. | static-only |
| Sync | `gamification-source-sync.test.ts` | Datei fehlt. Push läuft über `inventory-push.ts`. | open |
| Query | `gamification-query-invalidation.test.ts` | Key `['transactions',householdId]`, Checkpoint | an `3fcf4160` not-executed |

Zeilenstatus: belegt. N-3 ist seit dem 28.11. aufgelöst.

### X-05 `recipe_contributed` (fam-evls)

- Scope ist Haushalt. Die technische ID ist `recipe_publications.id`.
- Gegenwege sind `withdraw` und `republish`.
- Die Publication-ID entsteht vor dem finalen Save.
- Pull, Cursor und Revision-Apply bleiben offen.

| Klasse | Pfad und SHA-256 | Kommando oder Grund | Status |
|---|---|---|---|
| Schema | `35_gamification_recipe.sql` `e0fd0d4bf9a488b171ffde71beef651c60113f9a311309b5999ff6a05ee1d48e` | Privilege über source-rls | an `3fcf4160` not-executed |
| RLS | `gamification-recipe.test.sql` | Matrix-Pfad fehlt | open |
| SQLite | `src/lib/db/schemas/recipes.ts` | Drizzle 39/39 am 26.11. | static-only |
| Sync | `gamification-source-sync.test.ts` | Datei fehlt | open |
| Query | `gamification-query-invalidation.test.ts` | Keys Rezepte und Rezeptdetail, Checkpoint | an `3fcf4160` not-executed |

Zeilenstatus: teilweise belegt.

### X-06 `private_meal_log_saved` (fam-4w37)

- Scope ist Account. Die technische ID ist `private_meal_logs.id`.
- Gegenwege sind `delete` und `restore`.
- `child_profile_id` bleibt null. Es gibt kein `household_id`.
- pgTAP `44_private_meal_log.test.sql` hat Plan 112. Lauf nur am 26.11.
- Food-Entry-Parität bleibt geparkt. Das ist P-3.

| Klasse | Pfad | Kommando oder Grund | Status |
|---|---|---|---|
| Schema | `supabase/schemas/09_tracking.sql` | Checkpoint, Plan 112 | an `3fcf4160` not-executed |
| RLS | `44_private_meal_log.test.sql` | derselbe Lauf | an `3fcf4160` not-executed |
| SQLite | `src/lib/db/schemas/tracking.ts` | vorhanden. Der Handoff-Text sagt weiter `not-executed/open`. | static-only |
| Sync | `gamification-source-sync.test.ts` | Datei fehlt. Pull-Liste enthält `private_meal_logs`. | open als Suite |
| Query | `gamification-query-invalidation.test.ts` | Keys Meal-Logs und Food-Entries, Checkpoint | an `3fcf4160` not-executed |

Zeilenstatus: belegt in der Review, Sync-Suite offen.

Source-Evidence liegt vor der Projektion in den Domain- und pgTAP-Läufen vom 26.11. Ein gemeinsamer Source-Sync-Lauf für alle sechs Sources existiert nicht.

## Neun Projektionsflächen

Die Matrix-Pfade `gamification-projections.test.sql`, `gamification-streak.test.sql` und `gamification-challenges.test.sql` fehlen. Die Property-Suites existieren. Dieses Gate hat sie nicht gestartet. `pbtResults` nennt `pass`. Das ist eine Notiz, kein Laufprotokoll.

| Fläche | Matrix | Suite und SHA-256 | Status |
|---|---|---|---|
| Personal Contributions | D-09, X-09 | property-06 `ccde9457df3d80e6bdf40664817ed6394ec141cc67a92253ad2507594a7bcbfb` | not-executed an HEAD |
| XP-Ledger | A-09, X-09 | property-07 `39d1df3f245f7ecc4eb832ca68edd6486f3002fba7340d4237c805ccef41888c` | not-executed an HEAD |
| Achievements | A-10, X-10 | property-08 `a2c5e4937a3e4f3d302c69445e0f73787d84fb1f3686850f1b2ff53f7f627ae8` | not-executed an HEAD |
| Active Days | A-11, X-11 | property-12 `9761067d1cf629d5ed820000c047e6eb134fa14a02fb1ea2fed83580512e1a7e` | not-executed an HEAD |
| Streaks | D-10, A-11, X-11 | kein eigenes property-SQL. `streak.ts` Hash siehe Manifest. | open als Matrix-pgTAP |
| Protection | A-12, X-12 | property-13 `341f7d1b81a17fd56883d5b715d292532a489e7728dfe9766f12c7fcb84be6d8` | not-executed an HEAD |
| Private Challenge | A-14, X-14 | property-09 `e33c41dadcf7df0783e85b4810957a6bc719ada01eb0c4aecb11a5d422cb20d0` | not-executed an HEAD |
| Household Challenge | A-15, X-15 | property-10 `88f419696242e85667bb6de5a728b3089c9c89a3a7c821fe89a3208f95d92714` | not-executed an HEAD |
| Household Progress | D-11, X-15 | property-11 `8b049624fafebc66d6eff61afe88df3b26b6030ce907060b798ffd147f142cf2` | not-executed an HEAD |

Schema-Anker der Definitionen: `30_gamification.sql` `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549`. SQLite-Spiegel ist `src/lib/db/schemas/gamification.ts`. Ein frischer Drizzle-Lauf an diesem HEAD fehlt. Der letzte Beleg ist 39/39 am 26.11.

Der finale RLS-Lauf über alle Projektionstabellen ist P-5-Rest. Er steht an Task 19. Dieses Gate hat ihn nicht ausgeführt.

## Querschnitt

### Participation

- Zeilen sind X-07 und X-08. Beads ist `fam-2j83`.
- Schema ist `32_gamification_participation.sql` `599333f10bd7ca49d78e37bfc36b3d5f434ebae8955d425d54a405f6651c4cd8`.
- pgTAP `gamification-participation.test.sql` hat Hash `f0e734523d4d39f06cb39c55f11fa126d231fe6d4f5463bdca5c9a952ef14e85`.
- property-03 hat Hash `1062000c9dae6f1da6d6fa8f67dbaddae8a20b4b263e28d583c6f3e6da5ddd90`.
- Der Checkpoint lief participation-rls mit 87/87. An diesem HEAD ist das not-executed.
- Issue 3-Rest bleibt offen. Alte Zeilen werden ohne `bun run db:reset` nicht neu geschrieben.

### Timezones

- Zeile ist X-20. property-19 hat Hash `7ac52575ce72194af4b4f6d11bba8f70fba5ccb1299bd3321cc1f9a29fdae618`.
- Das erste Opt-in ruft `set_gamification_timezone` direkt per RPC.
- Offline-Opt-in ist Issue 5 und P-2. Es ist eine Produktentscheidung. Es ist kein Code-Fix dieses Gates.

### Command Ledger

- Shared Owner ist `command-ledger`, Bead `fam-2j83`.
- Schema ist `31_gamification_commands.sql` `2303e991944a99efeae1ae34ab41731b0e48cfc8a79ffde8b5a323279a6761b0`.
- pgTAP `gamification-commands.test.sql` hat Hash `322b7d1a5abc570e3a760b7fc2d1c4ffa85ea1f8407cb638bb91d8c7c7190935`.
- Ein Lauf an HEAD `3fcf4160` ist not-executed.
- Operation-IDs entstehen pro Enqueue. Der Retry-Payload bleibt gleich. Das steht in der Review, Abschnitt 6.

### Source Revisions

- property-02 hat Hash `932950ccd70905c23e097ec412b10d7ef22d850a8b42d4c7c10fd56e3602aa9a`.
- `gamification-sync-revision-cursor.test.sql` hat Hash `b63a184fbac61ad3b47a52b69e494560cf2cd676665cd7a77e6525d20483761c`.
- fix-report.md nennt diese Cursor-Suite und property-17 als PASS. Ein Log-Artefakt zitiert die Review dafür nicht.
- Status: executed nur als Berichtsangabe. An diesem Gate not-executed.

### Membership Purge und Rejoin

- Matrix-Pfad `gamification-membership.test.sql` fehlt. Status open.
- `household-membership-realtime.test.ts` war am 26.11. 2/2. An diesem HEAD not-executed.
- R2 ist geschlossen. Purge löscht Contributions nur für gelöschte Haushalte.
- Issue 1 bleibt offen. Opt-out setzt nur `ended_at`. Tombstones sind vertagt.
- fam-6prn bleibt offen. Zwei Zwei-Geräte-Lücken sind vertagt.

### Reset und Delete

- Lifecycle-Schema ist `43_gamification_lifecycle.sql`. Die Matrix nennt noch `33_gamification_lifecycle.sql`. Die Datei fehlt. Das ist N-4.
- property-17 hat Hash `881c5906ac60e3376c26b491e14411e85b08ca36f338a554e8f3ef610e0fd07f`.
- `gamification-prepare-account-deletion.test.sql` hat Hash `e5c13e0893128c9ffccfc681aa64ac7319788d1544dee1e482dc046c0c676eb3`.
- Der PASS steht nur in fix-report.md. Ein Log fehlt. Das ist N-6.
- `gamification-lifecycle.test.sql`, `account-lifecycle.test.ts` und `gamification-recovery.integration.test.ts` fehlen.
- Task 17.4 bleibt `[~]`.

### Export

- Task 17.2 ist `[x]`. Die Funktion bleibt.
- Die Review nennt die Ausblendung des Export-Buttons als belegt.
- Dieses Gate hat die UI nicht neu geprüft. Status der Sichtprüfung: not-executed.
- Ein Gerätelauf fehlt.

### Legacy

- Zeile ist X-13. `legacy.ts` Hash steht im Manifest.
- property-14 hat Hash `2cd38006d039d7116a52c57af4db2a38c8bca1461ffb0c638a512017fb89bcec`.
- `getStreak` und `useStreak` liefern nach lokaler Entscheidung die versiegelte Sicht.
- Beleg ist die Review, Rest 6, plus `streak-dashboard-card-seal.test.tsx`.
- Hash der Siegel-Datei: `bdc90e5b4f31e4328b6770a31802cb9523c9054df0a2a77304fd2dcaae70d008`.
- Lauf 2660 ist die Provenienz. Dieses Gate hat ihn nicht wiederholt.
- Matrix-Pfad `feedback/legacy-cleanup.test.ts` fehlt.

### Feedback

- Task 16.2 ist `[x]`. Store-Test existiert.
- Hash: `d32bef21ff4d9e43b41d5a74a614bd317de7269347291d41055482896bd9f1a3`.
- Provenienz ist `e7d8e882` und die Review. Dieses Gate hat nicht neu gestartet.
- Zum Gate-Zeitpunkt fiel Inventory in `completion-feedback.ts` auf `default` und gab `null` zurück.
- Hash der Adapter-Datei zum Gate-Zeitpunkt: `9cbabf677354550ff3862bd8c1449408c048ca19a7a87f7f9a3abc5b87994476`.
- Zum Gate-Zeitpunkt hatten fünf Sources einen Kandidaten, Inventory nicht. N-3 ist seit dem 28.11. aufgelöst.
- `commands.test.tsx` fehlt. Die Review hat das als missing protokolliert.
- D-18 und X-19 bleiben `not-executed`. Import und Animation sind keine geschlossene Entscheidung.

## Benannte Release-Risiken

Diese Punkte bleiben Risiken. Keiner wird hier still geschlossen.

- **fam-6prn, mittel, vertagt.** Zwei Zwei-Geräte-Lücken. Pull von Haushalt B nach höherer Revision von A. Ankunft von `ended_at` auf Gerät 2. Marco hat Option 1 gewählt.
- **Issue 5 / P-2, mittel, Produktentscheidung.** Das erste Opt-in braucht Netz.
- **Issue 1, mittel, vertagt.** Opt-out ohne Purge und ohne Tombstones.
- **Issue 3-Rest, niedrig.** Participation-Bestand wird erst bei der nächsten Änderung neu sequenziert.
- **N-4, niedrig, Owner fam-9dmn.** Matrix-Pfade fehlen. Alle X-Status bleiben korrekt `not-executed`.
- **N-5, niedrig.** Cooking-Session-Start nur mit Plus. Das passt zum Plus-only Cooking Mode. Der Gamification-Vertrag nennt das Gate nicht.
- **N-6, niedrig.** pgTAP der Kontolöschung hat kein Log. Nur fix-report.md nennt PASS.
- **P-1, geparkt.** SQLite-Klasse von X-01 bleibt vertraglich offen.
- **P-3, geparkt.** `food_entries` hat keine lokale Tabelle.
- **P-5-Rest, geparkt.** Der finale 8.3-RLS-Lauf steht weiter offen.
- **P-6, geparkt.** `.worktrees/i18n-complete` bleibt unangetastet.

## Aufgelöste Hygiene

Diese vier Befunde der Review sind seit dem 28.11. aufgelöst. Die Review-Datei listet sie noch als offen. Der Arbeitsbaum ist neuer.

- **N-1 aufgelöst.** Task 10 ist `[x]`. Der Checkpoint-Nachtrag erklärt die fünf nie angelegten Pfade.
- **N-2 aufgelöst.** Tasks 11 bis 18 sind `[x]`, inklusive 16.2. `pbtResults` hat 21 Einträge mit `pass`.
- **N-7 aufgelöst.** `docs/ideas/gamification-ui-richtung.md` nennt Variante C. Hash `80ef676fea5ec024919370b72ce54e22bd627772eb9e7b6bd4d6309302fea59b`.
- **N-3 aufgelöst.** Inventory-Consume und -Redo merken nach der Server-Bestätigung denselben Feedback-Kandidaten vor wie die übrigen fünf Sources. Der Adapter `completion-feedback.ts` bekam den Builder `completionFeedbackKeyForInventoryConsume`; der Hook sitzt in `applyInventoryQuantityPush` nach dem Push-Abschluss (Design 14 Schritt 6). Undo und einfache Mengen erzeugen kein Feedback. Nachweis nach dem 4-Schritt-Ablauf: `inventory-push.test.ts` grün (test_2662), ohne Hook rot (test_2663), mit Hook wieder grün (test_2664), 6/6 Tests. `bun run typecheck` Exit 0, Biome über den drei Dateien sauber.

Geschlossen laut Review, hier nur zitiert: F-1, F-2, F-4, F-7, R1, R2 und P-4. Der eigene Biome-Lauf der Review über 8 Dateien endete mit Exit 0. Dieses Gate hat Biome nicht wiederholt.

## Offen gebliebene Evidence

Nichts davon ist durch dieses Gate geschlossen.

- **Runtime:** kein Jest-Lauf, kein Gerät, kein Zwei-Geräte-Szenario.
- **DB:** keine pgTAP-Datei neu gestartet. Ältere Läufe bleiben Provenienz.
- **RLS:** source-rls, participation-rls und gamification-rls nur vom 26.11. P-5-Rest offen.
- **Sync:** `gamification-source-sync.test.ts` und `gamification-sync.integration.test.ts` fehlen.
- **Recovery:** `gamification-recovery.test.sql` und `gamification-recovery.integration.test.ts` fehlen.
- **Lifecycle:** Task 17.4 ist `[~]`. `account-lifecycle.test.ts` fehlt. N-6 ohne Log.
- **UI:** `commands.test.tsx` fehlt. Der Matrix-Mock-Pfad fehlt. Native Laufzeit ist not-executed.
- **Task 19** bleibt `[~]`. `bun run typecheck`, `bun run check` und `git diff --check` liefen hier nicht.

## Schluss

Release 1 wird mit den Risiken oben angenommen. Die Abnahme ist kein stilles Schließen der Matrix und kein Ersatz für die offenen Läufe.
