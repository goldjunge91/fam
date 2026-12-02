# Unabhängiger Review von `fam-huka`

Der lokale Backend- und RLS-Nachweis ist reproduzierbar, aber kein vollständiger Release-Nachweis.
Die Review findet Plan-, Besitz- und Rechtefragen, die vor einer Folgeabnahme geklärt werden müssen.

## Urteil

**Teilweise bestätigt, nicht freigabefähig für den Gamification-Release.**

- Die beiden fokussierten pgTAP-Dateien laufen lokal grün.
- Die deklarativen Tabellen, Views, Seeds und Client-Schreibsperren sind statisch und lokal belegt.
- Die Completion-Aussage zu `db:reset`, `db:diff` und `db:types` bleibt Worker-Bericht.
- Ownership für Participation und Timezones widerspricht dem aktuellen Plan.
- Die RLS-Tests prüfen nicht jede behauptete Rolle und nicht jede direkte Schreibfläche.
- Runtime, Sync, Recovery, Lifecycle, Export und Mehrgeräte-Verhalten bleiben offen.

Der Review bestätigt daher den Backend-Slice mit Einschränkungen. Er bestätigt keine vollständige Gamification-Abnahme.

## Auftrag und Prüfgrenze

Der Auftrag war ein unabhängiger, report-only Review des akzeptierten Beads `fam-huka`.

Geprüft wurden:

- die Completion-Datei und die darin genannten Nachweise;
- die genauen Backend-, Privilege-, Seed-, Test- und Generatorpfade;
- die freigegebenen Requirements und das Design;
- der Round-4-Plan, Ownership und Abhängigkeiten;
- repräsentative deklarative SQL-Flächen, RLS-Policies, Views und Test-Fixtures;
- Generator-Skripte und die aktuelle Provenienz des Arbeitsbaums;
- gezielte lokale pgTAP-Evidence.

Nicht geändert wurden Produktcode, Tests, Schemas, generierte Dateien, Beads und vorhandene Reports.
Es liefen kein Reset, keine Migration, kein Commit, kein Push und kein Pull Request.

Die Review folgte dem `/using-agent-skills`-Ablauf:

1. Plan: Scope, Annahmen, Risiken und Nachweisflächen festlegen.
2. Kontext: `AGENTS.md`, `CONTEXT.md`, Skill, Requirements, Design und Audit-Berichte lesen.
3. Evidence: aktuelle Dateien, Hashes, Ownership und fokussierte Tests prüfen.
4. Review: Claims gegen Live-Dateien und Testgrenzen abgleichen.
5. Handoff: dieses separate Artefakt mit offenen Punkten schreiben.

## Annahmen

- Der aktuelle Arbeitsbaum enthält fremde und parallele Gamification-Änderungen.
- Ungetrackte Dateien gelten nicht als unverändert, nur weil ihr Hash einem Bericht entspricht.
- Statisches SQL beweist keine Runtime, Sync-, Recovery- oder Lifecycle-Ausführung.
- Die vom Completion-Worker gemeldeten Generatorbefehle werden als Claims behandelt, solange sie nicht erneut ausgeführt werden.

## Live-Zustand

Prüfzeitraum: 2026-11-24, etwa 16:50 bis 16:52 CET.

- `git rev-parse HEAD origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76` für beide Werte.
- `git diff --stat`: 45 getrackte Dateien, 7360 Einfügungen und 488 Löschungen.
- `git status --short --untracked-files=all`: 133 Einträge vor dem Schreiben dieses Reports.
- Die Statusliste enthält Gamification-Schemas, Tests, Migration, Typen, Seed und viele fremde App-Flächen.
- `bd show fam-huka`: Bead offen, Round 4, Blocks `fam-2j83`.
- `gh pr list --state all --search "fam-huka" --limit 20`: keine Ausgabe, kein zuordenbarer Pull Request.

Der Arbeitsbaum blieb während der Review erhalten. Kein fremder Pfad wurde bereinigt.

## Gelesene Vertrags- und Nachweispfade

### Verbindliche Quellen

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json`

### Accepted Reports und Ownership-Nachweise

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-completion.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-authoring.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-start-gate-rereview.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-code-plan-rereview.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-final-recheck.md`

### Primär- und Nachbarpfade

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`
- `/Volumes/Programme/github/family_app/fam/scripts/db-diff.ts`
- `/Volumes/Programme/github/family_app/fam/scripts/db-types.sh`
- `/Volumes/Programme/github/family_app/fam/package.json`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/helpers.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/44_private_meal_log.test.sql`

## Ausgeführte Checks

Alle Checks liefen gegen denselben `HEAD` und `origin/main`.

| Zeit | Befehl | Exit | Ergebnis |
|---|---|---:|---|
| 2026-11-24 16:52:37 CET | `supabase test db --local supabase/tests/gamification-schema.test.sql supabase/tests/gamification-rls.test.sql` | 0 | 2 Dateien, 75 Tests, PASS |
| 2026-11-24 16:52:37 CET | `bash scripts/check-clean-db.sh --check-only` | 1 | Guard findet erwartete Gamification-Seedzeilen |
| 2026-11-24 16:51:48 CET | `git diff --check -- supabase/schemas/99_privileges.sql supabase/seed.sql` | 0 | Keine Whitespace-Fehler in den getrackten Zielpfaden |
| 2026-11-24 16:50:17 CET | `supabase status` | 0 | Lokaler Supabase-Stack läuft |
| 2026-11-24 16:52:30 CET | `git rev-parse HEAD origin/main` | 0 | Beide Werte sind identisch |

Der projektweite Wrapper lautet laut `/Volumes/Programme/github/family_app/fam/package.json`:

```text
"test:db": "bash scripts/check-clean-db.sh && supabase test db --local supabase/tests/*.test.sql"
```

Ich habe `bun run test:db` nicht ausgeführt. Der Wrapper ignoriert Dateiparameter, ruft den Clean-DB-Guard auf und startet danach einen Wildcard-Lauf. Das wäre kein gezielter Testlauf.

Der Guard schlägt aktuell ausschließlich wegen dieser erwarteten Seedzeilen fehl:

```text
{"gamification_xp_rules": 1, "gamification_source_definitions": 6, "gamification_achievement_definitions": 3}
```

Der fokussierte direkte `supabase test db`-Aufruf ist deshalb die belastbare lokale Test-Evidence. Er läuft in Transaktionen und endet mit Rollback.

## Verifiziertes positives Ergebnis

### SQL-Flächen

Die aktuelle Datei `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` enthält:

- 29 im Fam-huka-Test aufgeführte Gamification-Tabellen;
- drei minimierte Safe-Pull-Views;
- eine interne Evidence-View;
- `security_invoker` für alle vier Views;
- Definitionen, Seeds, Logical Source Key und fachliche Unique-Regeln;
- RLS-Aktivierung für die geprüften Tabellen;
- Read-Policies für Account-Zeilen;
- Membership- und aktive Participation-Prüfung für Household-Projektionen;
- Append-only- und Definitionstrigger.

Die Schema-Datei setzt außerdem RLS und Policies für `private_meal_logs`.
Diese Tabelle gehört fachlich zur privaten Meal-Log-Source und nicht zum 29-Tabellen-Testumfang.

### Seeds

Der aktuelle Diff in `/Volumes/Programme/github/family_app/fam/supabase/seed.sql` enthält:

- sechs erlaubte Source Definitions;
- `source-outcome-xp` Version 1 mit 10 XP;
- `first-outcome` Version 1;
- `household-helper-10` Version 1;
- `meal-logger-7` Version 1;
- `ON CONFLICT` auf den jeweiligen Versionsschlüsseln.

Die Schema-Tests prüfen diese Werte direkt.

### Client-Rechte und Safe Pull

Die Gamification-Sektion in `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`:

- entzieht `public`, `anon` und `authenticated` die Basisrechte;
- vergibt Client-SELECT nur für Definitions-, eigene Account- und erlaubte Household-Flächen;
- vergibt minimale Basisspaltenrechte für die drei Safe-Pull-Views;
- sperrt die interne Evidence-View für `authenticated`;
- entzieht `authenticated` direkte Schreibrechte für geprüfte Tabellen;
- beschränkt den RLS-Helfer für Household-Participation auf `authenticated` und `service_role`.

Die RLS-Datei prüft reale Auth-Claims mit drei Testaccounts.
Die private Sichtbarkeit, fremde Accounts, Membership-Verlust, Opt-out, anonyme Zugriffe und ausgewählte direkte Writes laufen grün.

## Hash- und Provenienzabgleich

Der Completion-Worker meldete diese Hashes. Die unabhängige Wiederholung am 2026-11-24 16:52:37 CET ergab dieselben Werte:

```text
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
e2a56acf5082b76198e2dac6d7ec42622aca69b52882f41d7030c61ac901a5e0  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql
598fca054876bbfeb598ea35a31442bffb342b48451c18bca45862471e02a0d8  /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql
316cb5e443b76b51e4aa41d0a3bcb647b3dde4eb970a26a9f03a2dba46d501d1  /Volumes/Programme/github/family_app/fam/src/lib/database.types.ts
5d94346225156cd0889c5416d02431837db6a8abc3ba85c140d2fac9498eebf1  /Volumes/Programme/github/family_app/fam/supabase/migrations/20261124153242_declarative_sync.sql
```

Zusätzliche aktuelle Hashes, die der Completion-Report nicht als Anker aufführt:

```text
c939160344d751aec7ce0c1ecc55a7c30e95cf5fccab840c4a3861f74c5c694e  /Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql
4da8908cc6cfd569946b2713f1a8b1207d81ee69dafe0e972fb5f0e4e3cfe8fa  /Volumes/Programme/github/family_app/fam/supabase/seed.sql
```

Die Hash-Gleichheit beweist keine Generatorausführung und keine unveränderte Historie.
`30_gamification.sql`, beide Gamification-Tests und die Migration sind im Live-Baum ungetrackt.
Für ungetrackte Pfade liefert `git log` keinen Vorher-Nachher-Nachweis.

### Generatorprüfung

`/Volumes/Programme/github/family_app/fam/scripts/db-diff.ts` ruft `supabase db schema declarative sync --no-apply` auf.
Danach normalisiert das Skript bestehende Migrationsdateien und schreibt sie bei Änderungen.

`/Volumes/Programme/github/family_app/fam/scripts/db-types.sh` erzeugt Typen in einem temporären Projektordner.
Danach verschiebt es die Ausgabe nach `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts`.

Die Completion meldet für beide Generatoren Exit 0.
Ich habe die Generatoren nicht erneut ausgeführt, weil sie Dateien schreiben und dieser Review keine generierten Dateien ändern darf.

## Befunde

### F1, hoch: Participation und Timezones besitzen widersprüchliche Owner

Die finale Planprüfung weist Participation und Timezones `fam-2j83` zu.
Die aktuelle Datei `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` definiert diese Flächen trotzdem:

- `gamification_personal_participation` und `gamification_household_participation`;
- `gamification_personal_intervals` und `gamification_household_intervals`;
- `gamification_account_timezone_versions`;
- `gamification_household_timezone_versions`.

Die Definitionen stehen unter anderem bei den Zeilen 410 bis 515 und erneut bei den Zeilen 997 bis 1007.
Die Schema-Testdatei zählt diese Flächen als `fam-huka`-Tabellen.

Das ist kein Beweis für eine neue Codeänderung durch den Worker. Die Schema-Datei ist ungetrackt und ihr Hash entspricht dem Completion-Bericht.
Es ist aber eine offene Besitzgrenze im Live-Plan.

**Empfehlung:** `fam-huka` nimmt nur allgemeine Tabellen, Seeds, Safe Pull, RLS und Rechte ab.
`fam-2j83` nimmt Participation und Timezones mit eigener Schema-, RLS-, SQLite-, Sync- und Revisions-Evidence ab.
Gemeinsame Tests brauchen einen expliziten Handoff und dürfen nicht zweimal als Primärnachweis gelten.

### F2, mittel: Minimalrechte sind für `service_role` nicht belegt

Die Privilege-Datei entzieht zunächst alle Rechte.
Danach vergibt sie mit `grant all` Rechte für `service_role` auf alle Gamification-Basistabellen.
Das umfasst auch `gamification_command_results`, `gamification_source_operations` und `gamification_projection_jobs`.
Diese Tabellen gehören laut Handoff zu `fam-2j83`.

Die Client-Sperren sind sinnvoll und teilweise durch pgTAP belegt.
Die Formulierung „minimale SELECT-/EXECUTE-Rechte“ ist für den Serverpfad aber nicht belegt.
Der Test prüft nur ein `service_role`-Write auf `gamification_source_outcomes`.

**Empfehlung:** Entweder erforderliche Serverrechte pro Pfad explizit dokumentieren und testen.
Oder die breite `service_role`-Vergabe aus dem Fam-huka-Nachweis entfernen.

### F3, mittel: RLS-Fixtures decken die behauptete Rollenmatrix nicht vollständig ab

Die RLS-Datei nutzt Alice, Bob und Cara.
Alice erhält eine aktive Household-Participation.
Bob wird als `admin` eingefügt, erhält aber keine aktive Participation.
Cara ist kein Household-Mitglied.

Damit werden diese Fälle geprüft:

- eigene private Zeile;
- fremde private Zeile;
- aktives Household-Mitglied mit Participation;
- Mitglied ohne Participation;
- Nichtmitglied;
- Opt-out;
- Membership-Verlust;
- anon und direkte Writes.

Nicht als positive Matrix geprüft werden ein gewöhnliches `member`-Konto mit aktiver Participation und eine getrennte Admin-/Member-Semantik.
Die Policy selbst prüft Mitgliedschaft und Participation, nicht die Rolle.
Das kann fachlich richtig sein, aber die Completion behauptet eine breitere Rollenprüfung.

Die direkten Write-Assertions betreffen Source Outcomes, Household Events, XP, Achievement States, Private Challenge Inputs, Progress und ausgewählte Views.
Sie prüfen nicht jede direkte Write-Fläche, insbesondere nicht alle Participation-, Interval-, Timezone-, Contribution-, Protection-, Active-Day- und Legacy-Tabellen.

**Empfehlung:** Die Abnahme-Matrix muss jede behauptete Rolle und jede Schreibgruppe einzeln nennen.
Nicht ausgeführte Gruppen bleiben offen.

### F4, niedrig: Doppelte deklarative Table-Definition

`gamification_household_timezone_versions` erscheint in `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` bei Zeile 497 und erneut bei Zeile 997.
`IF NOT EXISTS` verhindert eine zweite Laufzeit-Tabelle.
Die Doppeldefinition bleibt trotzdem ein Generator- und Owner-Risiko.

Der Completion-Bericht nennt diese Abweichung bereits.
Der fokussierte Test erkennt sie nicht als Fehler.

**Empfehlung:** Eine einzige deklarative Definition behalten und den Owner dokumentieren.

### F5, mittel: Foreign-Surface-Handoffs sind textlich, nicht vollständig ausgeführt

Die Completion grenzt diese Tabellen korrekt aus:

- `gamification_command_results`;
- `gamification_source_operations`;
- `gamification_projection_jobs`.

Die aktuellen SQL-Dateien definieren und privilegieren diese Tabellen trotzdem.
Die Tests prüfen sie nicht.
Das ist wegen der gemeinsamen Schema-Datei verständlich, aber der Text-Handoff ersetzt keine Abnahme durch `fam-2j83`.

`private_meal_logs` liegt zusätzlich in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql`.
Die Gamification-Schema-Datei aktiviert dafür RLS und definiert eine Read-Policy.
Diese Fläche gehört zur privaten Meal-Log-Source und bleibt außerhalb des Fam-huka-29-Tabellen-Tests.

**Empfehlung:** Folgeaufgaben müssen die drei Command-Tabellen, private Meal Logs und Source-spezifische RPCs mit eigenen Tests abnehmen.
Fam-huka darf diese Handoffs nicht als grüne Evidence weiterreichen.

### F6, mittel: Generator- und Unverändert-Claims bleiben eingeschränkt prüfbar

Die Completion meldet `db:diff`, `db:reset` und `db:types` mit Exit 0.
Die aktuelle Migration und die generierten Typen passen zu den gemeldeten Hashes.

Die Review konnte ohne Dateischreibzugriff keinen erneuten Generatorlauf durchführen.
Der Hash von `30_gamification.sql` beweist wegen des ungetrackten Pfads keine unveränderte Herkunft.
`tasks.meta.json` enthält keine belastbaren `pbtResults` für diese Acceptance.

**Empfehlung:** Vor Release braucht der Conductor ein frisches Generator-Manifest mit Befehl, Exit, HEAD, Pfad und Hash.
Der Clean-DB-Guard muss die erlaubten Gamification-Seedzeilen entweder kennen oder als erwartete Fixture melden.

### F7, mittel: Round-4-Status und nächste Abhängigkeit sind nicht synchron

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` markiert:

- Task 8.1 als erledigt;
- Task 8.2 bei Zeile 243 als `[-]`;
- Task 8.3 bei Zeile 255 als `[~]`;
- Task 10 bei Zeile 303 als `[~]`.

Task 10 hängt bei Zeile 307 weiterhin von 8.3 und 9.3 ab.
Der Completion-Bericht behauptet dagegen bereits Generator- und RLS-Abnahme für `fam-huka`.

Der Plan darf `fam-2j83` erst nach einer klaren Fam-huka-Boundary weiterführen.
Die nächste fachliche Arbeit bleibt `fam-2j83`, aber nur für Command Boundary, Participation und Timezones.
`fam-fzdc` darf seine Registry- und Sync-Flächen erst auf einer expliziten Übergabe aufbauen.

**Empfehlung:** Statusmarker, Acceptance und Owner zuerst synchronisieren.
Danach die nächste Abhängigkeit mit einem konkreten Handoff starten.

## Offene Runtime-, Sync-, Recovery- und Lifecycle-Flächen

Der lokale SQL-Lauf schließt diese Punkte nicht:

- keine ausgeführte generische `apply_gamification_command`-Boundary;
- kein belastbarer Operation-Digest-, Lock-, Savepoint- oder Revisionspfad;
- kein Producer, Worker, Retry-Adapter oder Reconciliation für `projection_pending`;
- keine lokale SQLite-Registry für Gamification;
- keine Gamification-Entity-, Cursor-, Outbox-, Push-, Pull- oder Realtime-Evidence;
- keine bestätigte Mehrgeräte-Konvergenz;
- keine autoritative Participation- und Timezone-Runtime;
- keine Membership-Purge-Reihenfolge mit Channel-, Cursor- und Outbox-Schutz;
- kein Account-Delete-, Reset-, Sign-out-, Account-Switch- oder Export-Nachweis;
- keine vollständige Abnahme der sechs Source-RPC-Handoffs;
- keine gehostete Supabase-Abnahme;
- kein vollständiger Typecheck, Biome-Lauf oder native Build.

Diese Punkte bleiben in den jeweils benannten Folge-Ownern.
Sie dürfen nicht aus dem lokalen Schema- oder pgTAP-Ergebnis abgeleitet werden.

## Schlussprüfung und Disposition

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Dabei wurden nochmals geprüft:

- der genaue Scope der vier Fam-huka-Primärpfade;
- 29 Tabellen, vier Views, Seeds und Client-Rechte;
- private und Household-RLS mit Opt-out und Membership-Verlust;
- direkte Write-Denials und Safe-Pull-Spalten;
- Hashes, Generator-Skripte, Git-Status und Dirty-Tree-Schutz;
- Ownership von Command-, Participation-, Timezone-, Source- und Sync-Flächen;
- Round-4-Status und nächste Abhängigkeit;
- offene Runtime-, Sync-, Recovery- und Lifecycle-Nachweise.

**Endurteil:** Der fokussierte lokale Fam-huka-Testnachweis ist grün.
Die unabhängige Review bestätigt jedoch nur einen eingeschränkten Backend-Slice.
Die offenen Befunde und Folgeflächen müssen vor einer Release-Abnahme geschlossen oder ausdrücklich als offen geführt werden.

Erzeugt wurde ausschließlich:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-independent-review.md`

Nicht ausgeführt wurden absichtlich:

- `bun run db:reset`;
- `bun run db:diff`;
- `bun run db:types`;
- `bun run test:db` wegen Guard-Fehler und Wildcard-Suite;
- vollständige Test-, Typecheck- und Biome-Läufe;
- Migrationen, Commits, Pushes und Pull Requests.
