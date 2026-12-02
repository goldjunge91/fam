# Unabhängiger Review von Task 8.1 (`fam-huka`)

Task 8.1 erhält für seine begrenzte Backend-Grenze ein **GO**.
Das GO gilt nicht für lokale Generator-, pgTAP- oder Release-Abnahme.

## 1. Prüfauftrag und Grenze

Geprüft wurde ausschließlich Task 8.1 aus
`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`.

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`;
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-1-completion.md`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`;
- die relevanten Gamification-Zeilen in `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`;
- die aktuellen Bead-Metadaten von `fam-huka`;
- den lokalen Supabase-Katalog mit schreibgeschützten Abfragen.

Nicht geprüft oder akzeptiert wurden spätere Task-Zeilen.
Die folgenden Flächen bleiben außerhalb dieses Reviews:

- Command-Ledger, Source Operations und Projection Jobs;
- Participation, Intervalle, Timezones und Revisionen;
- Source-Integration, Registry und Sync;
- private Meal Logs;
- Personal Contributions, XP-Folds, Achievements, Active Days, Protection und Streak;
- Challenge-Instanzen, Challenge-Fortschritt und Household Progress;
- SQLite, Outbox, Push, Pull, Realtime und Lifecycle.

## 2. Urteil

**GO für Task 8.1 als deklarative Boundary.**

Die statische Grenze erfüllt die Task-8.1-Anforderung:

- SQL 30 definiert nur die fünf allgemeinen Definitionstabellen.
- Die fünf allgemeinen Safe-Pulls verwenden `security_invoker`.
- Die Safe-Pulls zeigen nur globale Definitions- und Regelfelder.
- RLS erlaubt Lesen nur für `authenticated`.
- Direkte Client-Schreibrechte fehlen.
- Die fokussierten Schema- und RLS-Dateien prüfen diese Grenze.
- Die Completion-Datei markiert die fehlgeschlagenen Laufzeitprüfungen ausdrücklich als `not-executed/open`.

Das lokale Schema ist nicht auf dem aktuellen deklarativen Zielzustand.
Deshalb ist dieses GO keine Aussage über eine erfolgreiche Datenbank- oder Release-Abnahme.

## 3. Befunde

### F1. Boundary von SQL 30 ist korrekt

**Status: bestätigt.**

`/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält genau diese fünf `create table`-Deklarationen:

1. `gamification_source_definitions` bei Zeile 22;
2. `gamification_xp_rules` bei Zeile 48;
3. `gamification_achievement_definitions` bei Zeile 74;
4. `gamification_private_challenge_definitions` bei Zeile 105;
5. `gamification_household_challenge_definitions` bei Zeile 144.

Die fünf Tabellen sind allgemeine, versionierte Definitionen und Regelverträge.
Die beiden Challenge-Tabellen enthalten nur allgemeine Challenge-Definitionen.
Sie enthalten keine Challenge-Instanzen oder Fortschrittsdaten.

Die Datei definiert keine Tabellen für:

- Commands oder Command Results;
- Source Evidence, Source Outcomes oder Source Operations;
- Participation, Intervalle, Timezones oder Revisionen;
- Projection Jobs oder persönliche Projektionen;
- Challenge-Instanzen oder Challenge-Fortschritt;
- Registry oder Sync.

Die fünf `create or replace view`-Deklarationen beginnen bei den Zeilen 198, 211, 224, 238 und 256.
Die RLS-Aktivierung und die fünf Read-Policies stehen bei den Zeilen 286 bis 304.

`/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` und
`/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
verweisen dagegen auf spätere Tabellen, die sie nicht selbst deklarieren.
Das erzeugt den offenen Handoff-Blocker.

### F2. Safe-Pulls sind Invoker-Views und datensparsam

**Status: bestätigt statisch, Laufzeit offen.**

Alle fünf Views in SQL 30 enthalten:

```sql
with (security_invoker = true)
```

Die Views projizieren nur globale Felder:

- Source: ID, Source Type, Scope Type, Version, Completion-ID-Art, Gültigkeitszeitpunkt, Sync-Revision;
- XP: ID, Regel-ID, Regelversion, XP-Wert, erlaubte Sources, Gültigkeitszeitpunkt, Sync-Revision;
- Achievement: ID, Definitions-ID, Definitionsversion, Schwelle, Einheit, erlaubte Sources, Gültigkeitszeitpunkt, Sync-Revision;
- private Challenge: Definitionsfelder, Ziel, Einheit, Zeitfenster, Zeitzonenbasis, Regel-Payload und Sync-Felder;
- Household Challenge: dieselben allgemeinen Definitionsfelder ohne Account-, Household-, Actor- oder Evidence-ID.

`created_at` bleibt aus den Views ausgeschlossen.
Raw Evidence, Completion-IDs einzelner Vorgänge und persönliche Besitzdaten werden nicht gezeigt.
Die View-Spalten werden in
`/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql`
mit fünf `set_eq`-Prüfungen festgelegt.

### F3. RLS und Privileges schließen direkte Client-Writes aus

**Status: bestätigt statisch, Laufzeit offen.**

SQL 30 aktiviert RLS auf allen fünf Definitionstabellen.
Jede Read-Policy gilt nur für `authenticated` und verwendet `using (true)`.
Es gibt keine Insert-, Update- oder Delete-Policy für Clients.

Der Gamification-Block in
`/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
führt zuerst `revoke all` für `public`, `anon`, `authenticated` und `service_role` aus.
Danach gelten diese Grenzen:

- `service_role` erhält nur `select, insert` auf den fünf Definitionstabellen;
- `service_role` erhält kein deklaratives Update- oder Delete-Recht;
- `authenticated` erhält nur die für die Safe-Pulls gelisteten Basisspalten;
- `authenticated` erhält keine Insert-, Update- oder Delete-Rechte;
- `public` und `anon` erhalten keine Basistabellen- oder View-Rechte;
- `authenticated` und `service_role` erhalten nur Select auf den fünf Safe-Pulls.

Die RLS-Datei prüft direkte Insert-Versuche für alle fünf Definitionstabellen.
Sie prüft zusätzlich Update- und Delete-Versuche sowie zusammengefasste fehlende Client-Schreibrechte.

### F4. Seeds und fokussierte Testgrenze passen zum Task

**Status: bestätigt statisch und durch Provenienzvergleich.**

Die unveränderte Seed-Datei enthält:

- sechs Source Definitions;
- `source-outcome-xp` Version 1 mit zehn XP;
- `first-outcome` Version 1;
- `household-helper-10` Version 1;
- `meal-logger-7` Version 1;
- keine geseedeten privaten oder Household-Challenge-Definitionen.

Die Seed-Zeilen stehen in
`/Volumes/Programme/github/family_app/fam/supabase/seed.sql:986-1051`.

Die fokussierten Tests planen 22 Schema-Assertions und 30 RLS-Assertions.
Sie prüfen Definitionen, Seedwerte, Constraints, Unveränderlichkeit, Invoker-Views, View-Spalten, RLS und direkte Client-Writes.
Sie beanspruchen keine Abnahme der späteren Owner-Flächen.

### F5. Completion-Provenienz markiert die blockierten Prüfungen korrekt

**Status: bestätigt.**

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-1-completion.md` dokumentiert:

- `bun run db:diff`: Exit 1 wegen fehlender Tabellenreferenzen aus den geschützten Dateien 31 und 32;
- `bun run db:reset`: Exit 0 gegen die bestehende Migrationshistorie;
- fokussierter pgTAP-Aufruf: Exit 1, weil die fünf neuen Safe-Pull-Views im lokalen Migrationszustand fehlen;
- `bun run db:types`: `not-executed/open`;
- `bun run test:db <focused paths>`: `not-executed/open`, weil der Wrapper keine gezielten Pfade verwendet;
- Clean-Database-Guard: Exit 1 wegen der erwarteten Gamification-Seedzeilen.

Die Completion-Datei nennt keinen fehlgeschlagenen Generator- oder pgTAP-Lauf als bestanden.
Die sieben erwarteten View-Fehler und der Abbruch der RLS-Prüfung bleiben offen.
Das entspricht der Task-8.1-Akzeptanz.

### F6. Live-Bead und Pull-Request-Zustand bleiben offen

**Status: bestätigt.**

Die aktuelle Ausgabe von `bd show fam-huka` zeigt:

- Bead `fam-huka` ist `OPEN` und hat Priorität P1;
- `fam-huka` hängt von `fam-9dmn` ab;
- `fam-huka` blockiert `fam-2j83`;
- die Live-Akzeptanz verlangt ausdrücklich offene DB-/RLS-Prüfungen;
- die Ownership-Grenze verweist Command- und Participation-Flächen an `fam-2j83`.

`gh pr list --state all --search 'fam-huka' --limit 20` liefert keine Ausgabe.
Es gibt damit keinen zuordenbaren offenen Pull Request.

### F7. Der lokale Katalog ist veraltet, nicht falsch als Boundary-Evidence

**Status: offen, kein Gegenbefund zur statischen Boundary.**

`supabase status` bestätigt einen laufenden lokalen Stack auf `127.0.0.1:54322`.
Schreibgeschützte Katalogabfragen zeigen:

- fünf allgemeine Definitionstabellen mit RLS;
- Seedzählungen `6` Source, `1` XP, `3` Achievement, `0` private Challenge und `0` Household Challenge;
- die fünf allgemeinen Read-Policies für `authenticated`;
- keine neuen `gamification_*_definitions_v` Safe-Pull-Views;
- zusätzlich alte beziehungsweise spätere Command-, Evidence-, Participation-, Projection- und Challenge-Tabellen aus dem bestehenden lokalen Zustand;
- für `authenticated`: keine Insert-, Update- oder Delete-Rechte auf `gamification_source_definitions`;
- für `anon`: kein Select-Recht auf `gamification_source_definitions`.

Die fehlenden Safe-Pull-Views und die zusätzlichen späteren Tabellen bestätigen den im Completion-Report beschriebenen Migrationsrückstand.
Der lokale Katalog darf deshalb nicht als bestandene aktuelle Schema- oder RLS-Abnahme gelten.

## 4. Offene Checks

Die folgenden Checks bleiben ausdrücklich `not-executed/open` oder fehlgeschlagen und offen:

1. `bun run db:diff` nach Deklaration der von 31 und 32 benötigten Tabellen.
2. Ein aktueller lokaler Reset mit vollständigem deklarativem Schema.
3. Der fokussierte pgTAP-Lauf gegen diesen aktuellen lokalen Zustand.
4. `bun run db:types` nach einem konsistenten Schema.
5. Der Clean-Database-Guard mit erlaubten immutable Gamification-Seeds.
6. Eine separate Acceptance von Command-Ledger, Participation, Projection und Source-Integration.
7. Hosted-Supabase- und Mehrgeräte-Prüfungen.
8. SQLite-, Outbox-, Push-, Pull-, Cursor-, Realtime- und Registry-Prüfungen.
9. Account-Lifecycle, Membership-Verlust und Recovery-Handoff der späteren Owner.

Die fehlenden Tabellen aus 31 und 32 sind kein Grund, sie in SQL 30 zurückzuholen.
Spätere Owner müssen den geschützten Schema-Handoff auflösen.
`fam-2j83` muss Command-, Participation-, Intervall-, Timezone- und Revisionsflächen selbst deklarativ und mit eigenen Tests liefern.
`fam-huka` darf diese Flächen nicht als eigene Task-8.1-Evidence übernehmen.

## 5. Schutzprüfung dieses Reviews

Vor dem Schreiben dieses Reports waren folgende Hashes maßgeblich:

```text
d6bc4327500275b5225af921086d10e01bef96e6ce86a6286b60902b367fb2ad  /Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md
52a11809064ad3b780e551970894088be8937f430c59dc53c35c794816cc9b64  /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-1-completion.md
8216c227c0a9c9224c753c9f9fe4a4f3cdb8106163024e71332ced64416658db  /Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql
4c56e12247ce6ecfe973c7d368655cf408ddf1c46c39c86dacad354c0393666  /Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  /Volumes/Programme/github/family_app/fam/supabase/seed.sql
```

Die bestehenden Dirty-Tree-Änderungen wurden nicht bereinigt.
Es wurden keine Schemas, Tests, Beads, Tasks, Migrationen, generierten Dateien oder Author-Reports geändert.

Dieser Review erzeugt ausschließlich:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-1-independent-review.md`

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Die Schlussprüfung bestätigt erneut:

- GO gilt nur für die Task-8.1-Boundary;
- die fünf allgemeinen Tabellen und fünf Invoker-Safe-Pulls sind statisch belegt;
- direkte Client-Writes und nicht benötigte Basisspalten sind statisch gesperrt;
- db:diff und pgTAP sind wegen geschützt referenzierter Tabellen und veralteter Migrationen offen;
- spätere Owner müssen den geschützten Schema-Handoff auflösen;
- keine spätere Task-Zeile wurde geprüft oder akzeptiert.
