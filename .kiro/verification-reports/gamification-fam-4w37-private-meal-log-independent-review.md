# Unabhängiger Review: fam-4w37 Private Meal Log

Dieser Review prüft nur den Private-Meal-Log-Source-Vertrag. Das Ergebnis ist **NO-GO**.

## Prüfstand

- Bead: `fam-4w37`, live weiterhin `OPEN`.
- Work item: `it_3b4469b4`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `gh pr list --state all --search 'fam-4w37'`: keine Zeile.
- Der Worktree war vor dem Review umfangreich verschmutzt.
- Die bestehenden Änderungen blieben unverändert.
- Kein Commit, Push, Reset, Clean, Stash, Discard oder Migrationlauf erfolgte.
- Nur dieser Review-Bericht wurde neu geschrieben.

Gelesen wurden `AGENTS.md`, `CONTEXT.md`, der Using-Agent-Skill, der Autorbericht, Requirements, Design, Tasks, die Private-Meal-Log-Quellen, SQL09, SQL44 und die Live-Bead-Metadaten.

## Ergebnis nach Vertragsfläche

| Vertragsfläche | Ergebnis | Nachweis |
|---|---|---|
| Whole-Log-Identität | Teilweise | Der Standardpfad erzeugt zuerst Meal-Log-ID und danach Operation-ID. Explizit gelieferte gleiche IDs werden jedoch nicht abgelehnt. |
| Aktive Position | Statisch erfüllt | Domain und RPC verlangen mindestens eine Position. Drafts, inaktive, gelöschte und Child-Positionen werden ausgeschlossen. |
| Account-Scope | Statisch erfüllt | `private_meal_logs` besitzt weder `household_id` noch `child_profile_id`. Die SQL-Prüfung enthält beide Abwesenheitsprüfungen. |
| Source-Erzeugung | Offen | Die Source-Integration gehört späteren Besitzern. DB-, Registry- und Evidence-Läufe wurden nicht ausgeführt. |
| Delete und Restore | Statisch teilweise erfüllt | Domain und RPC behalten dieselbe Meal-Log-ID und denselben Logical Source Key. Laufzeitprüfung bleibt offen. |
| Retry und Payload | **NO-GO** | SQL44 sendet beim Retry ein anderes JSON-Payload als beim ersten Save. SQL09 weist diesen Retry ab. |
| Direkter Food-Entry-Pfad | Eng begrenzt erfüllt | `add-food-entry-screen.tsx` nutzt weiterhin die direkte Netzwerk-Mutation. Dieser Pfad ruft den Whole-Log-RPC nicht auf und besitzt keine lokale Outbox-Parität. |
| Query Keys und Invalidation | **NO-GO** | Delete und Restore invalidieren bei der üblichen Command-Erzeugung nicht die Food-Entry-Tagesabfrage. |
| SQLite, Sync, Lifecycle, Export, Runtime | Offen | Die Nachweise sind ausdrücklich späteren Besitzern zugeordnet und wurden nicht ausgeführt. |

## Blockierende Befunde

### F-01: Der SQL-Retry-Test verwendet ein anderes Payload

**Betroffene Dateien:**

- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql:69-89`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql:280-294`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql:365-374`

Der erste Save überträgt für beide Positionen `meal_log_id`.
Der Retry überträgt dieses Feld für keine Position.

SQL09 vergleicht `existing_operation.request_payload` mit dem neuen Payload über `IS DISTINCT FROM`.
Die JSON-Objekte sind wegen der fehlenden Schlüssel verschieden.
Der RPC wirft deshalb `22023` mit `Private-Meal-Log-Operation passt nicht zum vorhandenen Ergebnis`.
Die nachfolgenden `retry_operation_id`- und `retry_save_revision`-Prüfungen können dann nicht erfolgreich laufen.

Der statische Plan zählt 56 Assertions.
Das beweist keine erfolgreiche DB-Ausführung.
Der fokussierte SQL-Lauf wurde nicht ausgeführt.

### F-02: Delete und Restore lassen veraltete Food-Entry-Abfragen zurück

**Betroffene Datei:**

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts:545-566`

`invalidatePrivateMealLogQueries` invalidiert die Food-Entry-Tages- und Bereichs-Keys nur innerhalb von `if (command.loggedOn)`.
Die Delete- und Restore-Beispiele erzeugen Commands ohne `loggedOn`.
Die Domain setzt `command.loggedOn` dann auf `null`.
Der Mutation-Callback verwirft außerdem das RPC-Ergebnis, obwohl es `logged_on` zurückgibt.

Nach Delete oder Restore bleibt somit die Query
`['calorie-tracking', 'food-entries', accountId, loggedOn, null]` potenziell veraltet.
Das verletzt den vereinbarten Query-Key-Handoff für geänderte Meal-Log-Positionen.
Die fokussierten 27 Tests prüfen diesen Mutation-Callback nicht.

### F-03: Explizit gelieferte IDs dürfen identisch sein

**Betroffene Datei:**

- `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts:98-109,333-340`

Die Prüfung auf unterschiedliche IDs existiert nur in `createMealLogIdentity`.
Sie greift nur, wenn beide IDs fehlen.
Ein Aufruf mit `mealLogId` und `operationId` mit demselben Wert passiert die Domain-Prüfung.
Damit verletzt der Command die Pflicht nach getrennten Meal-Log- und Operation-IDs.

### F-04: Gleichzeitige identische Retries sind nicht vollständig idempotent

**Betroffene Datei:**

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql:365-400`

Der RPC liest die Operation vor dem Advisory Lock.
Nach dem Lock liest er die Operation nicht erneut.
Zwei gleichzeitige Retries können daher beide den ersten Lookup ohne Treffer passieren.
Der zweite Lauf erreicht danach den Unique-Constraint auf `(actor_account_id, operation_id)`.
Er liefert dann einen Fehler statt des vorhandenen Ergebnisses.

Dieser Pfad besitzt keinen fokussierten Test.
Die DB-Ausführung bleibt offen.

## Verifizierte positive Nachweise

- `bun run test /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts`
  - Exit-Code: `0`
  - 3 Suites bestanden.
  - 27 Tests bestanden.
  - 0 Snapshots.
- `git diff --check` für alle acht Review-Pfade: Exit-Code `0`.
- SQL44: `select plan(56)` und 56 statisch gezählte Assertions.
- Die direkte Entry-Seite nutzt `useAddFoodEntryMutation`.
- Sie ruft weder `save_private_meal_log` noch `executePrivateMealLogCommand` auf.
- Der lokale Tabellenentwurf liegt ausschließlich in `src/lib/db/schemas/tracking.ts`.
- Eine zweite Datei für `private_meal_logs` wurde nicht gefunden.
- `privateMealLogs` ist noch nicht in `localDrizzleSchema` registriert.
- Die lokalen SQLite-, Migrations- und Sync-Nachweise bleiben deshalb offen.

## Hashes der geprüften Pfade

Die aktuellen SHA-256-Werte stimmen mit den Werten im Autorbericht überein.

| Pfad | SHA-256 |
|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.ts` | `d13015ee165446527e8b040d7bb8e90dcc115992221df293acf6284d94bd058f` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts` | `23162aaa2299de3471bad4957a0025fad52a84ca6a846a12f377776ea729f913` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/meal-log-api.test.ts` | `b3aa31b65ef150efe95a2e68a15a7011c527988e17c0700d6429decb88724521` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.ts` | `5df5cc20bb5039ac6d7ab8ac57a07aacea7903171a68498e60138db476218f16` |
| `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/api.test.ts` | `71f60e3a5d7ba6cf384fd98b780276800932f3920522ef6b21a7919635bbf43d` |
| `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | `c7ec2b6aff34276d643becab716389111160901e4ac00510292bba09f25f702f` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` | `351429d41c1bad73834df19563eb6a62d4f472fc7842afdfcf145f7c5087df65` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql` | `44b6581a1a73e620f56517c04d3950b443d9dddb6e008bd07052d7000781fecd` |

## Offene Nachweise

Die folgenden Prüfungen wurden nicht ausgeführt und bleiben offen:

- PostgreSQL-Laufzeit, SQL09-RPC, RLS, Privileges, Seeds und Projektionsgrenzen.
- `bun run test:db /Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`.
- `bun run db:diff`, `bun run db:reset` und `bun run db:types`.
- SQLite-Registrierung, Migration, lokaler Save, Delete, Restore und Reset.
- Outbox, Push, Pull, Cursor, `source_revision`, Reconciliation und Multi-Device-Konvergenz.
- Shared Registry, Account-Pull und der Ausschluss von Household-Realtime.
- Query-Registrierung und End-to-End-Invalidation.
- Membership-Aufbewahrung, Account-Löschung, Cursor-Purge, Personal Reset, Export und Lifecycle.
- Projection, `projection_pending`, Personal Progress, Household Progress und Household Challenges.
- UI, native Laufzeit, Typecheck, Biome, Build, Hosted-DB und Gesamtsuite.

## Enges Urteil

**NO-GO für fam-4w37.**

Der TypeScript-Nachweis ist grün.
Der SQL-Retry-Nachweis ist intern widersprüchlich und verhindert eine belastbare Retry-Abnahme.
Die Mutation invalidiert Delete und Restore nicht vollständig.
Die explizite ID-Prüfung und die gleichzeitige Retry-Sicherheit bleiben ebenfalls unvollständig.

Dieses Urteil betrifft nur den Private-Meal-Log-Leaf.
Es bewertet keine anderen Sources, keine gemeinsame Registry, keinen gemeinsamen Sync und keine späteren Lifecycle-Owner.

Nicht geprüft wurden absichtlich DB-Laufzeit, Migrationen, Generierung, gemeinsame Sync-Flächen, Lifecycle, Export, UI und native Runtime.
