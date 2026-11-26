# Review des Plans für Round 8, Task 8.3

## Verdict

**NO-GO für den aktuellen Implementierungsplan.**

Der Plan nennt richtige Schutzintentionen, aber seine Prüfgrenzen sind nicht ausführbar.
Er vermischt mehrere Owner-Flächen und nennt keine vollständige Evidenzkette.

Diese Review bewertet nur Task 8.3.
Sie akzeptiert keine späteren Tasks, Implementierungen oder Release-Gates.

## Auftrag und geprüfte Quellen

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`, Zeilen 287–328
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`, Requirements 17 und 18
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`, §§8–10
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-huka-8-2-generator-acceptance.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-tasks-line-matrix-repair-review.md`
- das aktuelle Bead `fam-huka`
- die aktuellen Owner-Dateien und RLS-Tests

Nicht geprüft oder akzeptiert wurden spätere Tasks.
Historische Migrationen wurden nur als Abweichung zur aktuellen Deklaration betrachtet.

## Live-Zustand

- `HEAD` und `origin/main` sind beide `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Der Arbeitsbaum enthält umfangreiche, fremde und parallele Änderungen.
- Das Bead `fam-huka` ist weiterhin `open`.
- Die Live-PR-Suche für `fam-huka` liefert keinen Pull Request.
- Der akzeptierte Matrix-Review gibt nur ein GO für die Matrix-Reparatur.
- Der Matrix-Review akzeptiert keine Produkt-, Datenbank- oder Release-Evidence.

Der aktuelle Planfluss ist:

```mermaid
flowchart LR
  A[Task 8.2 Bericht] --> B[Generator, Reset und Typen]
  B --> C[Task 8.3 Property 16]
  C --> D[Account- und Household-Projektionen]
  C --> E[Direkte Write-Denials]
  C --> F[Unabhängiger Review]
  D --> G[Owner-Flächen fehlen aktuell]
  E --> G
  G --> H[NO-GO]
```

## Positives Ergebnis

Der jüngste Abschnitt des Task-8.2-Berichts dokumentiert:

- `bun run db:diff` mit Exit 0;
- `bun run db:reset` mit Exit 0;
- `bun run db:types` mit Exit 0;
- direkten fokussierten pgTAP-Lauf mit 52 Tests und Exit 0;
- erwartete Seed-Zeilen als Ursache für den Clean-DB-Guard-Fehler.

Diese Angaben werden hier als angenommene Voraussetzung gelesen.
Sie beweisen jedoch nicht die späteren Property-16-Projektionsflächen.

## Befunde

### F-01, BLOCKER: Task 8.3 überschreitet die fam-huka-Ownership

Task 8.3 verlangt RLS für private Outcomes, Contributions, XP, Achievements, Challenges, Streaks, Protection, Legacy, Household Evidence, Outcome Events und Progress.

Der aktuelle fam-huka-Vertrag besitzt dagegen nur allgemeine Definitionen, Safe-Pulls, RLS und Client-Rechte.
Das bestätigen:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md:289-301`;
- die Live-Bead-Beschreibung und `acceptance_criteria` von `fam-huka`;
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql:3-6`.

Die ausgeschlossenen Flächen gehören anderen Ownern:

- Participation, Revisionen und Evidence gehören `fam-2j83`.
- Personal Contributions, XP, Achievements, Active Days, Protection und Streak gehören `fam-vuj5`.
- Challenges und Household Progress gehören `fam-7n4e`.
- Private Meal Logs gehören `fam-4w37`.

Der Plan darf diese Flächen nicht als alleinige fam-huka-Abnahme behandeln.

**Erforderliche Korrektur:**

- Task 8.3 muss die Owner je Relation und Testpfad explizit benennen.
- Gemeinsame RLS-Evidence braucht einen dokumentierten Handoff.
- `fam-2j83`, `fam-vuj5` und `fam-7n4e` dürfen nicht durch einen fam-huka-Report ersetzt werden.
- Ein einzelner gemeinsamer Testpfad braucht einen ausdrücklich benannten Primärbesitzer.

### F-02, BLOCKER: Die angeforderten Projektionen fehlen in den aktuellen Owner-Pfaden

Die aktuellen deklarativen Dateien enthalten für diese Task-8.3-Flächen keine Definitionen:

- `gamification_personal_contributions`;
- `gamification_xp_grants`;
- `gamification_achievement_states`;
- `gamification_private_challenge_instances`;
- `gamification_personal_active_days`;
- `gamification_protection_days`;
- `gamification_personal_streaks`;
- `gamification_legacy_migrations`;
- `gamification_household_outcome_events`;
- `gamification_household_progress_weeks`;
- `gamification_household_challenge_instances`;
- `gamification_household_challenge_inputs`.

`/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` definiert aktuell nur fünf allgemeine Definitionstabellen und deren Policies.
`/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql:405-463` enthält hierfür nur allgemeine Definition- und Safe-Pull-Rechte.

Der aktuelle Generated-Type-Pfad enthält keine Einträge für diese Projektionsrelationen.
Historische Migrationen mit diesen Namen ersetzen keine aktuelle Deklaration oder Owner-Abnahme.

Der aktuelle Test bestätigt diese Grenze ausdrücklich:

```text
/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql:1-2
-- Fam-huka Task 8.1: RLS, Safe-Pull access, and direct-write denial.
-- Account and Household projection RLS belongs to the owning later tasks.
```

**Erforderliche Korrektur:**

- Entweder wird Task 8.3 auf die aktuell vorhandene fam-huka-Fläche begrenzt.
- Oder der Plan wartet auf deklarierte Owner-Flächen und akzeptierte RLS-Handoffs.
- Ein Test gegen historische Migrationen ist kein Ersatz für diese Voraussetzung.

### F-03, BLOCKER: Die Verifikation ist kein ausführbarer fokussierter Befehl

Task 8.3 nennt:

```text
bun run test:db not-executed/open
```

Das ist ein Status-Platzhalter, kein überprüfbarer Testauftrag.
`/Volumes/Programme/github/family_app/fam/package.json:187` definiert:

```text
"test:db": "bash scripts/check-clean-db.sh && supabase test db --local supabase/tests/*.test.sql"
```

Der Wrapper startet den Clean-DB-Guard und danach die gesamte SQL-Testmenge.
Er ist deshalb für diesen fokussierten Auftrag nicht geeignet.

Der akzeptierte Task-8.2-Bericht dokumentiert bereits den passenden Ausweg:

```text
supabase test db --local /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-schema.test.sql /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql
```

**Erforderliche Korrektur:**

- Der revidierte Plan muss jeden exakten Testpfad nennen.
- Er muss Exit-Code, Testanzahl, Zeitstempel und lokalen Reset-Zustand erfassen.
- Er muss den Seed-Guard-Fehler ausdrücklich als erwartete Fixture-Abweichung dokumentieren.
- Der Wildcard-Lauf darf nicht als fokussierte Evidence verwendet werden.

### F-04, HIGH: Die Rollen- und Lebenszyklus-Fixtures fehlen

Task 8.3 verlangt Member, Admin, Opt-out, Membership loss und fremde Accounts.
Die aktuelle RLS-Datei erzeugt jedoch nur einen Testaccount:

- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-rls.test.sql:7-15`;
- Testplan: 30;
- keine Household-Membership-Fixture;
- keine getrennten `admin`- und `member`-Rollen;
- kein Opt-out-Zustand;
- kein Membership-Verlust;
- kein fremder Account.

Die aktuellen Tests prüfen Definitions-Safe-Pulls und direkte Writes.
Sie prüfen keine Property-16-Rollenmatrix.

**Erforderliche Korrektur:**

Die Evidence muss mindestens diese Fälle getrennt zeigen:

- eigener Account mit privater Zeile;
- fremder Account ohne private Leseberechtigung;
- Household-Member mit aktiver Participation;
- Household-Admin mit aktiver Participation;
- Mitglied ohne Participation;
- ehemaliges Mitglied nach Membership-Verlust;
- Household-Opt-out bei erhaltener Household-Historie;
- anonymer Client und kontrollierter Serverpfad.

Die Rollenprüfung muss belegen, dass Admin-Rechte private Accountdaten nicht erweitern.

### F-05, HIGH: Direkte Write-Denials haben keine vollständige Relationsmatrix

Task 8.3 nennt direkte Writes zu:

- XP;
- Achievements;
- Challenge Progress;
- Revisions;
- Streaks;
- Protection.

Der aktuelle RLS-Test prüft stattdessen überwiegend direkte Writes auf allgemeine Definitionen.
Er nennt keine konkreten Property-16-Relationen für diese sechs Gruppen.

Revisions gehören zur geschützten `fam-2j83`-Fläche.
XP, Achievements, Streaks und Protection gehören zur `fam-vuj5`-Fläche.
Challenge Progress gehört zur `fam-7n4e`-Fläche.

**Erforderliche Korrektur:**

Für jede Gruppe muss der Plan eine Relation, einen Owner, eine erlaubte Serveroperation und die erwartete Client-Ablehnung nennen.
`INSERT`, `UPDATE` und `DELETE` müssen je nach Relation einzeln geprüft werden.
Ein fehlendes oder noch nicht deklariertes Ziel bleibt `not-executed/open`.

### F-06, HIGH: Household-Projektionen sind nicht konkret genug definiert

Requirements 17.7, 17.12 und 17.13 verlangen aktuelle Mitgliedschaft, Participation und minimierte Felder.
Design §8.4 verbietet Account IDs, Completion IDs, Namen, Beiträge, Ränge und private Details.

Task 8.3 nennt nur „minimierte Household-Projektionen“.
Es nennt keine konkrete View, Funktion, Relation oder Spaltenliste.

Die aktuellen Safe-Pulls in `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql:178-279` lesen nur allgemeine Definitionen.
Sie sind keine Household-Progress-Projektion.

**Erforderliche Korrektur:**

- Der Plan muss den maßgeblichen Household-Pull-Pfad nennen.
- Die erlaubten Spalten müssen vollständig aufgelistet werden.
- Ein Test muss fehlende Account IDs und Raw Source Completion IDs nachweisen.
- Household Evidence muss von member-sichtbaren Aggregaten getrennt bleiben.
- Membership und aktive Household Participation müssen gemeinsam geprüft werden.

### F-07, HIGH: Der Clean-Guard- und Seed-Vertrag fehlt im Plan

Der akzeptierte Task-8.2-Bericht dokumentiert erwartete Seed-Zeilen:

- sechs `gamification_source_definitions`;
- eine `gamification_xp_rules`-Zeile;
- drei `gamification_achievement_definitions`.

Der Clean-DB-Guard lehnt diese Zeilen weiterhin ab.
Die erwarteten Seed-Zeilen dürfen weder gelöscht noch als Testdatenfehler behandelt werden.

Der Task-8.3-Plan muss deshalb festlegen:

- Reset vor dem fokussierten Lauf;
- Seed-Provenienz aus `/Volumes/Programme/github/family_app/fam/supabase/seed.sql`;
- Guard-Abweichung als bekannte offene Shared-Guard-Korrektur;
- direkte fokussierte Ausführung ohne Wildcard-Suite;
- keine behauptete Guard-Grünheit ohne Guard-Reparatur.

### F-08, HIGH: Der unabhängige Review-Gate fehlt als Acceptance-Bedingung

Die Live-Notes von `fam-huka` verlangen einen frischen unabhängigen Review-Worker.
Der Review muss nach dem Author-Claim und vor dem nächsten Dispatch laufen.
Er darf die Author-Dateien nicht ändern.

Der Plan für Task 8.3 nennt keinen:

- separaten Review-Worker;
- Review-Bericht mit absolutem Pfad;
- finalen Manifestvergleich;
- getrennten Autor und Reviewer;
- GO/NO-GO-Entscheid mit offenen Prüfungen.

Die vorhandene Matrix-Review-Datei ist dafür kein Ersatz.
Sie akzeptiert nur die Matrix-Reparatur und keine Implementierung.

**Erforderliche Korrektur:**

Der Plan muss den frischen unabhängigen Review als zwingendes Gate vor dem nächsten Dispatch benennen.
Der Review darf nicht aus dem Author-Chat fortgesetzt werden.

## Empfohlene Planreparatur

Der aktuelle Plan sollte nicht gestartet werden.

Die kleinste tragfähige Reparatur ist:

1. Die vorhandenen fam-huka-Definitionen und Safe-Pulls getrennt von Property 16 behandeln.
2. Für jede Property-16-Relation den Live-Owner und den aktuellen Deklarationspfad festlegen.
3. Fehlende Owner-Flächen als harte Voraussetzung markieren.
4. Gemeinsame RLS-Evidence auf einen benannten Primärbesitzer und benannte Handoffs aufteilen.
5. Rollen-, Membership-, Opt-out- und Fremdaccount-Fixtures vollständig planen.
6. Direkte Write-Denials relationgenau mit erlaubter Serveroperation planen.
7. Den Household-Pull und seine erlaubten Spalten konkret benennen.
8. Den direkten fokussierten pgTAP-Befehl statt `bun run test:db` festlegen.
9. Seed-Guard-Verhalten und Reset-Provenienz dokumentieren.
10. Den frischen unabhängigen Review vor dem nächsten Dispatch verpflichtend machen.

## Offene und nicht ausgeführte Prüfungen

Diese Review hat keine Produkt- oder Datenbanktests ausgeführt.
Es liefen keine Migrationen, keine Resets, keine Generatoren und keine Implementierung.

Offen bleiben insbesondere:

- aktuelle deklarative Property-16-Relationen;
- Owner-Handoffs für private und Household-Projektionen;
- vollständige Rollen- und Membership-Fixtures;
- direkte Write-Denials je Relation;
- konkrete minimierte Household-Pulls;
- Clean-DB-Guard-Korrektur;
- unabhängiger Review von Task-8.3-Implementierung.

## Schlussurteil

**NO-GO.**

Der Plan darf erst nach Klärung der Owner-Grenzen, Relationspfade, Fixtures, fokussierten Befehle und Review-Gates starten.
