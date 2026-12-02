# Readiness-Follow-up für Task 8.2 und Task 11.2

Die aktuellen SQL- und TypeScript-Reparaturen decken F-01 bis F-03 statisch ab. Task 8.2 und Task 11.2 bleiben wegen fehlender frischer Gesamt-Evidence offen.

## Auftrag und Prüfgrenze

Dieser Bericht prüft nur die Readiness und Ownership für:

- Task 8.2, Backend-Schema über die projektkonformen Generatoren.
- Task 11.2, Participation States, Intervalle und Timezone-Versionen.
- Die spätere fam-fzdc-Grenze für Drizzle, Entity, Outbox, Push, Pull und Sync.

Es wurden keine Produktdateien geändert.
Es wurden keine Schemas, Migrationen oder generierten Typen geändert.
Es wurden keine Tasks, Beads oder anderen Reports geändert.
Es liefen kein Reset, keine Typgenerierung, keine Migration und keine Vollsuite.

Die einzige neue Datei ist:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-followup-8-2-11-2-readiness.md`

## Aktueller Zustand

| Prüfung | Ergebnis | Frische |
|---|---|---|
| `HEAD` und `origin/main` | Beide `935540dd24387a0ab5abcdbd293ddddd428f0f76` | Live am 2026-11-25 um 05:56 CET |
| Task 8.2 | `[ ]` in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:307` | Live gelesen |
| Task 11.2 | `[ ]` in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:396` | Live gelesen |
| `fam-huka` | offen, P1 | Live mit `bd show` gelesen |
| `fam-2j83` | offen, P1 | Live mit `bd show` gelesen |
| `fam-fzdc` | offen, P1 | Live mit `bd show` gelesen |
| Pull Requests für die drei Beads | Keine Treffer | Live mit `gh pr list` gelesen |
| Worktree | Vorbestehend umfangreich dirty | Live gelesen, nicht bereinigt |

Relevante aktuelle Hashes:

| Pfad | SHA-256 | Status |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` | `059e3cd6e002c9599c774ed8dc68f6962eca2bb8c1ef0948784ce4fdd2038549` | untracked |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `49f8de356b88f8996d8071796360485f6d0acd3ec0771a03a10b97798f894e30` | untracked |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `d7c3df8514a54a0714f4b8cf199a0d0cac795f9933b3f8bc8d57d2c67ba36eea` | untracked |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql` | `2a2e685d23122c1896c04ecc1109930544c2b5a70eab7054017081e983931f4a` | modified |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `93be3338bd9136915b10c650871fb191046e5f853e185d510280f36437ce2a61` | modified |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125005732_declarative_sync.sql` | `3a9d42f8b22656d40f4e40cf40812c99af7fb6a55d134d13e62d16770f7c5fb9` | untracked preview |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql` | `002971e7b7b59106cd79d579a52b958a611902f93ec65c728dbbf40958b90753` | untracked generated output |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125042240_declarative_sync.sql` | `7bae82befc85bf25d9ba59f205c72fd95e1904a2ea6bba16d1bfa2119d874481` | untracked generated output |

## Generator- und Migrationsstatus

Die letzte unabhängige Generator-Evidence steht in:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-account-timezone-versions-independent-review.md`

Dort endete `bun run db:diff` mit Exit 0 und erzeugte:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125041020_declarative_sync.sql`

Ein späterer generierter Output liegt unter:

`/Volumes/Programme/github/family_app/fam/supabase/migrations/20261125042240_declarative_sync.sql`

Diese Nachweise zeigen Generatorfortschritt.
Sie beweisen keine Task-8.2-Abnahme.

Task 8.2 verlangt zusätzlich:

- frischen `bun run db:diff`-Nachweis für den vollständigen aktuellen Declarative-Stand;
- `bun run db:reset` nach diesem Generatorstand;
- `bun run db:types` danach;
- fokussierte Schema- und RLS-Prüfungen;
- `git diff --check` und ein Endmanifest;
- Nachweis, dass keine generierte Migration und kein generierter Typ manuell verändert wurde.

Diese Nachweiskette liegt für den aktuellen Gesamtstand nicht vor.
Der aktuelle Type-Datei-Hash ist dirty und besitzt in diesem Bericht keinen frischen Generator-Provenienzbeleg.

### Widerspruch beim alten Quarantänebericht

Der frühere Bericht

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-protected-generator-prerequisites-independent-review.md`

bezeichnet `20261125005732_declarative_sync.sql` als untracked, unapplied und quarantined.
Die Datei besitzt weiterhin einen riskanten Inhalt:

- Sie droppt `gamification_household_timezone_versions_timezone_name_check`.
- Sie enthält Drops für fremde Challenge-, Projection-, Source- und Projection-Flächen.
- Sie kann deshalb nicht als Task-8.2-Evidence gelten.

Die Live-Prüfung `supabase migration list --local` zeigte jedoch am 2026-11-25:

- `20261125005732` in `Local` und `Local DB`;
- `20261125041020` in `Local` und `Local DB`;
- `20261125042240` in `Local` und `Local DB`.

Diese Sitzung hat keine Migration angewendet.
Der lokale DB-Status stammt daher aus dem bestehenden Arbeitszustand.
Die alte Aussage „unapplied“ ist gegenüber der Live-Prüfung veraltet.
Die Datei bleibt wegen ihrer fremden Drops ein unsicherer Preview-Stand.
Vor Task-8.2-Abnahme braucht der Conductor eine frische Provenienz- und Eigentümerprüfung.

```mermaid
flowchart TD
  A[SQL 30, 31, 32, 99] --> B[Generator-Evidence]
  B --> C[Untracked migration previews]
  C --> D[Foreign-owner drops and stale constraint risk]
  D --> E[Fresh owner review required]
  E --> F[Reset, types, focused checks]
  F --> G[Task 8.2 acceptance]
```

## Exakte aktuelle Blocker für Task 8.2

### Blocker A: Kein akzeptierter Gesamtstand

Die aktuellen SQL-Dateien sind untracked oder modified.
Mehrere generierte Migrationen sind untracked.
Der lokale DB-Stand enthält diese Migrationen laut Live-Liste.
Es fehlt ein einzelnes frisches Manifest, das deklarative Dateien, Migrationen, lokale Datenbank und Typdatei zusammenführt.

### Blocker B: Der ältere Preview-Stand kreuzt Owner-Grenzen

`20261125005732_declarative_sync.sql` enthält fremde Drops.
Der Preview-Stand entfernt außerdem den historischen Household-Timezone-Constraint.
Die aktuelle SQL-32-Datei enthält diesen Constraint wieder.
Der alte Preview darf daher nicht als sichere Migration oder als Generatorabnahme gelten.

### Blocker C: Reset und Typen sind für den finalen Stand nicht nachgewiesen

Ein älterer Reset-Nachweis existiert.
Er beweist nicht den aktuellen Stand nach den späteren SQL-31- und SQL-32-Reparaturen sowie den späteren Source-Outputs.
Ein frischer `bun run db:reset` und ein anschließendes `bun run db:types` wurden in diesem Auftrag bewusst nicht ausgeführt.

### Blocker D: Fokussierte Gesamtprüfungen sind nicht frisch belegt

Einzelne lokale Participation- und Command-Tests sind als historische Evidence grün.
Die vollständige aktuelle Schema-/RLS-Kette wurde nach allen späteren Owner-Outputs nicht neu belegt.
Task 8.2 bleibt deshalb offen.

## Task 11.2 und F-01 bis F-03

### F-01, bestätigtes Participation-Interval

Der alte F-01-Befund ist in der aktuellen SQL-31-Datei statisch repariert.
Die Source-Boundary prüft das passende Interval in:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql:577-584`

Die Prüfung verlangt:

- `started_at <= occurred_at`;
- `ended_at IS NULL OR occurred_at < ended_at`.

Die Personal-Prüfung steht in den Zeilen 621 bis 628.
Die unabhängige Nachprüfung bestätigt die sequenziellen Fälle.

Offen bleibt der echte konkurrierende Disable-versus-Source-Fall.
Dafür fehlt ein aktueller Zwei-Transaktions- oder paralleler pgTAP-Nachweis.

Owner für jede Reparatur oder Race-Prüfung bleibt `fam-2j83`.
Kein Source-Bead und `fam-fzdc` dürfen diese gemeinsame Boundary ändern.

### F-02, wirksame Timezone-Revision

Der alte F-02-Befund ist in der aktuellen SQL-31-Datei statisch repariert.
Die Boundary wählt die höchste wirksame Version nach `effective_at DESC` und `timezone_revision DESC`.
Das steht für Household-Timezones in Zeilen 589 bis 597.
Die Account-Prüfung steht in Zeilen 633 bis 641.
Die Boundary lehnt eine veraltete Revision in Zeilen 665 bis 670 ab.

Die fokussierte Evidence bestätigt Revision 2 und die Ablehnung einer alten Revision.
Offen bleibt die vollständige aktuelle DB-, RLS-, Generator- und Runtime-Evidence.

Owner für diese Fläche bleibt `fam-2j83`.
`fam-huka` und `fam-fzdc` dürfen keine alternative Timezone- oder Revisionstabelle erzeugen.

### F-03, Source-Scope-Matrix

Der alte F-03-Befund ist im aktuellen TypeScript-Command-Validator repariert.
`commands.ts` importiert `GAMIFICATION_SOURCE_SCOPE_MATRIX` und vergleicht den erwarteten Scope.
Die Prüfung steht in:

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts:172-181`

Damit weist der lokale Envelope zum Beispiel ein Account-Source-Element mit Household-Scope vor dem RPC ab.
Die SQL-Boundary besitzt dieselbe Scope-Prüfung.

Offen bleibt nur die frische Test- und Generatorprovenienz für den Gesamtstand.
Owner bleibt `fam-2j83`.

### Gesamtstatus von Task 11.2

F-01, F-02 und F-03 sind keine offenen statischen Codebefunde mehr.
Sie bleiben als Abnahme- und Freshness-Gates offen.
Task 11.2 selbst bleibt offen, weil die Acceptance zusätzlich verlangt:

- vollständige Enable-, Disable- und Re-enable-Nachweise;
- getrennte Personal- und Household-Schlüssel;
- bestätigte Intervalle;
- Effective-At-Grenzen;
- IANA-Timezone-Versionen;
- historische Domain Days;
- aktuelle fokussierte Tests und Runtime-Nachweise.

Der Release-Gate-Bericht

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md`

führt F-01 bis F-03 weiterhin als offen.
Dieser Bericht ist älter als die jüngsten Reparatur-Evidence und wurde nicht mit dem aktuellen SQL-31-Stand synchronisiert.
Er bleibt als historische NO-GO-Entscheidung gültig, aber nicht als Beleg für aktuelle Codebefunde.

## Fam-fzdc: Ownership und Readiness

Live `bd show fam-fzdc --json` meldet `fam-fzdc` als offen.
Sechs direkte Blocker sind ebenfalls offen:

- `fam-6vov`;
- `fam-hrci`;
- `fam-xdyu`;
- `fam-mxzm`;
- `fam-4w37`;
- `fam-evls`.

Die sechs Source-Beads müssen zuerst ihre eigenen Source-Contracts und Handoffs liefern.
Source-Beads ändern keine gemeinsame Registry, Outbox, Push-, Pull- oder Query-Datei.

### Fam-fzdc darf besitzen

Die Live-Bead-Notizen nennen diese gemeinsamen Pfade:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/db/sync-state.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/household-membership-realtime.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`

`/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts` bleibt bei `fam-ghw2`.
Source-Domain, Source-RPC, Source-Evidence und Source-Tests bleiben bei den sechs Source-Beads.

### Aktuelle Readiness-Lücken

Die geplante Datei

`/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts`

fehlt aktuell.
Die Entity-Union in `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` enthält keine Gamification-Entity.
Die Registry in `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` enthält keine Gamification-Entity.
Der Export in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts` registriert kein Gamification-Schema.

Die lokale Drizzle-Registry

`/Volumes/Programme/github/family_app/fam/drizzle/local/migrations.js`

endet bei `m0036` und enthält keine spätere Gamification-Migration.
Die Datei besitzt den aktuellen Hash `679efcb328e688eb54913b0c1ef0248e5611e4dc8c42b90d0a67dfc5c0560736`.

Die vorhandenen Source-Identitäten liegen bereits in bestehenden Dateien:

- `shopping_runs` in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` mit `source_revision`;
- `meal_plans` in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` mit `completion_revision`;
- `transactions` in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` mit `sync_sequence`;
- `recipe_publications` in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` mit `source_revision`;
- `private_meal_logs` in `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` mit `source_revision`.

Der Cooking-Handoff nennt `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts`.
Diese lokale Datei ist nicht bewiesen.
`fam-fzdc` darf deshalb keine zweite Cooking-Tabelle erfinden.

`/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts` und `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` kennen bisher nur die vorhandenen generischen Entities und CRUD-Operationen.
Gamification-spezifische Outbox-Operationen, Cursor, Registry-Metadaten, Pull-Apply und Reconciliation sind nicht abgenommen.

### Readiness-Bedingung für fam-fzdc

`fam-fzdc` wird erst bereit, wenn alle folgenden Fakten vorliegen:

1. Alle sechs Source-Beads sind abgeschlossen oder besitzen akzeptierte Handoffs.
2. Jeder Handoff enthält exakt die 13 Felder aus `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.
3. Source-, Command- und Backend-Grenzen sind unabhängig geprüft.
4. Keine Source-Aufgabe ändert gemeinsame Registry-, Outbox-, Push-, Pull- oder Query-Dateien.
5. Die lokale Cooking-Identität ist geklärt, ohne eine Duplicate-Tabelle anzulegen.
6. Task 8.2 besitzt einen akzeptierten lokalen Schema- und Typstand.
7. Der Conductor gibt den gemeinsamen Integrator ausdrücklich frei.

## Kleinster nächster Implementierungs-Leaf

Der kleinste sinnvolle nächste Leaf bleibt bei `fam-2j83`:

**Generator-Provenienz und F-01-Race-Nachweis auf dem aktuellen SQL-31/32-Stand erneuern.**

Empfohlener Owner: `fam-2j83`.
Empfohlenes Zeitbudget: höchstens 45 Minuten Implementierung.

Der Leaf soll nur Folgendes ändern:

- einen fokussierten Race-Test für Disable gegen verspätete Source-Ankunft ergänzen;
- die aktuelle F-02-Stale-Timezone-Prüfung erneut abdecken;
- die F-03-Scope-Parität im aktuellen Command-Test bestätigen;
- einen aktuellen Generator- und Hashbericht schreiben;
- keine zweite Command-Grenze und keine neue Timezone-Tabelle erzeugen;
- keine gemeinsame fam-fzdc-Datei ändern.

### Unabhängiger Review-Balken

Der unabhängige Review erhält höchstens 20 Minuten.
Er prüft ausschließlich:

- F-01, F-02 und F-03 gegen den aktuellen SQL-31-, SQL-32- und TypeScript-Hash;
- den neuen fokussierten Testlauf;
- die Generator-Ausgabe und mögliche fremde Drops;
- die unveränderten Owner-Grenzen;
- die explizit offenen Task-8.2-, Task-11.2- und Runtime-Gates.

Der Review darf nur einen engen GO für diesen Leaf geben.
Er darf Task 8.2, Task 11.2, fam-fzdc, Sync oder Release 1 nicht abnehmen.

## Strikte Schlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung bestätigt die Owner-Grenzen, die Hashstände, die offenen Generatornachweise und die Statusabweichung der alten Quarantäneaussage. Es wurde keine fremde Datei verworfen oder überschrieben.

## Übersprungene Prüfungen

Nicht ausgeführt wurden:

- `bun run db:reset`;
- `bun run db:types`;
- `bun run test:db` als Wrapper;
- vollständige Tests oder Integrationstests;
- neue `bun run db:diff`-Ausführung in diesem Auftrag;
- Migrationen anwenden oder ändern;
- Hosted-Supabase-Prüfungen;
- Runtime-RLS- und Privilege-Prüfungen;
- SQLite-Migrations- und Drizzle-Laufzeitprüfungen;
- Outbox-, Push-, Pull-, Cursor-, Realtime- und Reconciliation-Prüfungen;
- Zwei-Geräte- und Offline-Reihenfolgeprüfungen;
- Beads, Tasks, Commits, Pushes und PR-Aktionen.

## Schlussstatus

Task 8.2 bleibt offen.
Task 11.2 bleibt offen.
`fam-fzdc` bleibt bis zu sechs akzeptierten Source-Handoffs und einer ausdrücklichen Integratorfreigabe blockiert.
F-01 bis F-03 sind statisch repariert, aber ihre aktuellen Gesamt- und Race-Nachweise bleiben offen.

Die alte Quarantäneaussage für `20261125005732_declarative_sync.sql` widerspricht dem Live-Status der lokalen Migrationstabelle.
Die Datei bleibt wegen ihrer fremden Drops unsicher und darf nicht als Acceptance-Evidence verwendet werden.
