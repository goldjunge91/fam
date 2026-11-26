# Unabhängige Re-Review des korrigierten Gamification-Implementierungsplans

Der Live-Graph enthält 16 offene Gamification-Beads und keine Dependency-Zyklen.
Der Start von `fam-9dmn` bleibt trotzdem **NO-GO**.

## 1. Auftrag und Prüfgrenze

Diese Prüfung war report-only.
Sie änderte keine Beads, Produktdateien, Tests, Schemas, Migrationen, generierten Dateien, Requirements, Design-Dateien oder bestehenden Reports.

Das einzige erzeugte Artefakt ist:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-code-plan-rereview.md`

Gelesene Quellen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-code-plan-review.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-brief-contract.md`
- Live Beads über `bd`

Zusätzlich wurden die Korrekturberichte und der aktuelle Arbeitsbaum gelesen.
`bd prime` lief vor der Beads-Prüfung.

Nicht ausgeführt wurden Tests, Builds, DB-Resets, Migrationen und Generatoren.

## 2. Gesamturteil

| Prüffläche | Urteil | Einstufung |
|---|---|---|
| Offene Gamification-Beads | 16 von 16 offen | erfüllt |
| Dependency-Zyklen | `bd dep cycles --json` liefert `[]` | erfüllt |
| Startbereite Aufgabe | Nur `fam-9dmn` | erfüllt |
| D/A/X-Abdeckung | D 19, A 20, X 20 gefunden | erfüllt, aber unvollständige Zeilenfelder |
| Primär- und Unterstützerbesitz | Die vier geforderten Kernbesitze sind benannt | erfüllt mit Rest-Risiko |
| Fünf Evidence-Zeilen | Alle 16 Acceptance-Felder enthalten E1 bis E5 | erfüllt |
| Per-Zeile Evidence und Cross-Audit | Nur generische Vertragsnennungen, keine vollständigen Zeilenfelder | Startblocker |
| Gemeinsamer Worker-Briefvertrag | Nicht in den 16 Live-Beads verankert | Startblocker |
| Generator- und Testprovenienz | Teilweise je Acceptance genannt, nicht als gemeinsamer Brief | Rest-Risiko |
| Separater Review-Schritt | Nur als Text in E5, kein eigener Review-Bead oder Besitzer | Startblocker |
| Dirty-Tree-Schutz | In den Live-Beads nicht operationalisiert | Startblocker |
| Korrektur-Integrität | Fünf Hash-Anker und Diffstruktur stimmen | akzeptierte Parkierung |

### Entscheidung

**NO-GO für den Start von `fam-9dmn` als freigegebenem Implementierungsbeginn.**

`fam-9dmn` darf erst starten, wenn die Startblocker korrigiert sind.
Die fachliche Zerlegung muss dafür nicht neu erstellt werden.

```mermaid
flowchart TD
  A[16 offene Beads] --> B[Keine Dependency-Zyklen]
  B --> C[Nur fam-9dmn startbereit]
  C --> D{Vertrag vollständig?}
  D -->|Nein| E[NO-GO]
  E --> F[Worker-Brief ergänzen]
  E --> G[Matrixfelder je Zeile vervollständigen]
  E --> H[Alte Pfade und Review-Besitz klären]
  D -->|Ja| I[Separate Review-Session]
  I --> J[Start von fam-9dmn]
```

## 3. Live-Beads und Abhängigkeiten

Die live gelesene offene Menge lautet:

```text
fam-2j83 fam-4w37 fam-6vov fam-7n4e fam-9dmn fam-evls fam-fzdc
fam-ghw2 fam-gqde fam-hrci fam-huka fam-jouk fam-mgoc fam-mxzm
fam-vuj5 fam-xdyu
```

Alle 16 Einträge haben `status = open`.
Die Abhängigkeiten bilden weiterhin diese Reihenfolge:

```text
fam-9dmn
  -> fam-huka
  -> fam-2j83
  -> fam-fzdc
  -> { fam-hrci, fam-mxzm, fam-6vov, fam-xdyu, fam-evls, fam-4w37 }
  -> fam-vuj5
  -> fam-7n4e
  -> fam-ghw2
  -> fam-mgoc
  -> fam-jouk
  -> fam-gqde
```

Live-Ergebnisse:

```text
bd dep cycles --json
=> []

bd ready -l gamification -n 0 --json --brief
=> fam-9dmn

gh pr list --state open --search gamification
=> []
```

Die fachliche Aufgabenzerlegung blieb in `tasks.md` erhalten.
Der Git-Diff ändert dort nur Checkbox-Zustände.
Task-Texte, Property-Namen und Abhängigkeitsdarstellung änderten sich nicht.

## 4. D/A/X-Traceability

### 4.1 Abdeckung

Die Live-Matrix in den Notes von `fam-9dmn` enthält:

- D-01 bis D-19: 19 eindeutige IDs.
- A-01 bis A-20: 20 eindeutige IDs.
- X-01 bis X-20: 20 eindeutige IDs.
- `Req=`: 20 Zeilen.
- `Design=`: 20 Zeilen.
- `Test=`: 20 Zeilen.
- `Rest=`: 20 Zeilen.
- `Status=`: 20 Zeilen.

Damit ist die reine ID-Abdeckung vorhanden.
Sie genügt aber nicht für die geforderte Zeilenstruktur.

### 4.2 Fehlende per-Zeile-Felder

Die Live-Matrix nennt im allgemeinen Vertrag `Evidence-Arten` und `cross_audit`.
Die einzelnen X-Zeilen enthalten jedoch nur `Req`, `Design`, `Test`, `Rest` und `Status`.

Die Textprüfung ergab:

- `cross_audit`: 1 Treffer im allgemeinen Vertragsabsatz.
- `Evidence`: 5 Treffer in allgemeinen Vertrags- und Acceptance-Texten.
- 20 `Req`-, `Design`-, `Test`-, `Rest`- und `Status`-Treffer.

Es gibt damit keinen nachweisbaren `cross_audit`-Wert je X-Zeile.
Es gibt auch keine fünf expliziten Evidence-Spalten je X-Zeile.

Betroffen sind mindestens:

- `fam-9dmn`, Acceptance E1 bis E3.
- `fam-gqde`, Acceptance E1 bis E3.
- Alle X-01 bis X-20-Matrixzeilen.

**Bewertung: Startblocker.**

`fam-9dmn` muss jede X-Zeile um diese Felder ergänzen:

1. Primär-Bead.
2. Unterstützer.
3. Requirements.
4. Designabschnitt.
5. Schema-, RLS-, SQLite-, Sync/Reconciliation- und Query-Evidence.
6. Exakter Testcommand.
7. Restfrage.
8. Statusregel.
9. `cross_audit` mit einer konkreten Quell-ID.

### 4.3 Widersprüchliche Pfade

Die verbindliche Projektwurzel lautet:

`/Volumes/Programme/github/family_app/fam`

Die Matrix enthält im Haupttext weiterhin den verkürzten Präfix:

`/Volumes/Programme/github/fam`

Das betrifft unter anderem die DB- und Testcommands für X-09 bis X-18 sowie X-20.
Die nachträgliche Notiz `PATH-KORREKTUR UND VERBINDLICHE LESART` korrigiert nur X-13, X-17 und X-18.
Sie ersetzt nicht eindeutig alle übrigen Vorkommen im Hauptfeld.

Konkrete bestätigte Beispiele:

- X-13 nennt zuerst `/Volumes/Programme/github/fam/src/features/gamification/feedback/legacy-cleanup.test.ts`.
- X-17 nennt zuerst `/Volumes/Programme/github/fam/supabase/tests/gamification-rls.test.sql`.
- X-18 nennt zuerst verkürzte Pfade für Lifecycle-, Export- und DB-Tests.
- Die Matrix enthält weitere alte Präfixe in X-09 bis X-12, X-14 bis X-16 und X-20.

Die spätere Korrekturzeile und das alte Hauptfeld widersprechen sich.
Ein Worker kann deshalb einen falschen Testcommand übernehmen.

**Bewertung: Startblocker.**

Alle alten Präfixe müssen aus dem verbindlichen Matrixfeld entfernt werden.
Eine historische Korrektur darf nur außerhalb des ausführbaren Feldes stehen.

### 4.4 Doppelte Unterstützung in X-20

Die X-20-Zeile lautet im Hauptfeld:

```text
S=fam-fzdc,fam-huka,fam-vuj5,fam-ghw2,fam-huka,fam-gqde
```

`fam-huka` erscheint doppelt.
Eine spätere Notiz nennt eine Liste ohne Duplikat.

**Bewertung: Startblocker für Traceability.**

Die Hauptzeile muss die eindeutige Unterstützerliste enthalten.
Die spätere Korrektur darf nicht die widersprüchliche Hauptzeile überstimmen.

## 5. Gemeinsamer Worker-Briefvertrag

Alle 16 Beads enthalten E1 bis E5.
Das ersetzt jedoch keinen gemeinsamen Worker-Briefvertrag.

Die Live-Auswertung von Description, Notes und Acceptance ergab:

| Feld | Treffer in 16 Beads |
|---|---:|
| `work_brief` zuerst | 0 |
| `AGENTS.md` | 0 |
| `CONTEXT.md` | 0 |
| `/using-agent-skills` | 1 |
| `git status` oder `git diff --stat` | 0 |
| SHA-256 oder Hashschutz | 1 |
| Verbot von `git reset`, `git clean`, Stash | 0 |
| `question` bei falscher Prämisse | 2 |
| `work_report`-Meilensteine | 0 |
| Test- oder Generatorprovenienz | 3 |

Der einzige explizite Skill-Phasenmarker steht bei `fam-9dmn`.
Die Korrekturberichte behaupten einen gemeinsamen Vertrag für alle 16 Beads.
Die Live-Beads enthalten ihn nicht.

Es fehlen insbesondere:

- Baseline von `git status --short --untracked-files=all`.
- Baseline von `git diff --stat`.
- `git rev-parse HEAD origin/main`.
- Hashmanifest für relevante untracked Pfade.
- Verbot von Reset, Clean, Stash und verworfenem Checkout.
- Prüfung der vorhandenen Caller vor Änderungen.
- Pflicht zu `ASSUMPTIONS`.
- Pflicht zu `question` bei falscher Prämisse.
- Pflicht zu `work_report` an realen Meilensteinen.
- Exakte Provenienz für neue, geänderte und untracked Tests.

**Bewertung: Startblocker.**

Der gemeinsame Vertrag muss als identischer Briefblock in allen 16 Beads stehen.
Alternativ braucht der Conductor einen verbindlichen, versionierten Handoff.
Die aktuelle Form liefert dafür keinen prüfbaren Beleg.

## 6. Unabhängiger Review-Schritt

`fam-gqde` fordert in E5 einen unabhängigen Review-Worker in einer frischen Session.
Die Notes wiederholen diese Forderung.

Es gibt aber:

- keinen eigenen Review-Bead;
- keine Review-Bead-ID;
- keinen Review-Besitzer;
- kein separates Review-Artefakt;
- keinen Start- und Endpunkt des Review-Schritts;
- keinen Handoff vom Review an `fam-gqde`.

`fam-gqde` selbst bleibt der Release-Gate-Owner.
Sein E5 ersetzt damit faktisch den separaten Review-Schritt.

**Bewertung: Startblocker.**

Der Conductor muss einen echten, getrennten Review-Schritt eintragen.
Dieser Schritt braucht eine eigene Session und ein eigenes Artefakt.
Der Reviewer darf keine Autor-Dateien ändern.
`fam-gqde` darf nur die Review-Ergebnisse lesen.

## 7. Ownership und technische Grenzen

Die vier geforderten Besitzgrenzen sind im Live-Plan klarer als im vorherigen Review.

### 7.1 Gemeinsame Command-Tests

`fam-2j83` besitzt:

- `command_results`;
- `source_operations`;
- `projection_jobs`;
- Digest, Locks und Savepoint;
- die generische Boundary;
- die gemeinsamen Command-Boundary-Tests.

Die Source-, Challenge- und Lifecycle-Beads schließen diese Dateien ausdrücklich aus.

**Bewertung: erfüllt.**

### 7.2 Lifecycle-Sync

`fam-ghw2` besitzt:

`/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`

`fam-fzdc` besitzt die übrigen gemeinsamen Sync-Dateien.
Die Notes schließen `account-lifecycle.ts` bei `fam-fzdc` ausdrücklich aus.

**Bewertung: erfüllt mit Rest-Risiko.**

Die breite Formulierung „gemeinsame Sync-Integration“ bleibt erklärungsbedürftig.
Der Conductor muss die Dateiliste vor jedem Dispatch erneut prüfen.

### 7.3 Shopping-Schema

`fam-mxzm` besitzt ausschließlich:

`/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`

Die frühere Alternative mit einer bestehenden Shopping-Datei ist entfernt.

**Bewertung: erfüllt.**

Die Datei existiert vor der Umsetzung noch nicht.
Das ist ein geplanter Output und kein Integritätsfehler.

### 7.4 Source-Registry-Handoff

`fam-fzdc` definiert einen Handoff mit 13 Feldern:

```text
entity_name
scope
technical_id
remote_relation
local_table
revision_column
cursor_key
outbox_operation
push_dispatcher
pull_mapping
realtime_decision
query_key
purge_rule
```

Die sechs Source-Beads liefern jeweils genau einen Datensatz.
Sie ändern die gemeinsame Registry nicht.

**Bewertung: erfüllt mit Rest-Risiko.**

Die Handoff-Evidence ist erst nach der Source-Umsetzung prüfbar.
Der gemeinsame Worker-Brief muss die Übergabe trotzdem als einziges Artefakt festschreiben.

## 8. Reverse-State-Matrix und Local-first-Grenzen

Der Korrekturbericht enthält die fachliche Reverse-State-Matrix.
Die Beads nennen die Gegenwege ebenfalls je Source.

| Source oder Aktion | Gegenweg | Besitzer |
|---|---|---|
| Cooking complete | Reopen, Re-complete | `fam-hrci` |
| Shopping complete | Reverse, Restore | `fam-mxzm` |
| Meal Plan complete | Reopen, Re-complete | `fam-6vov` |
| Inventory consume | Undo, Redo | `fam-xdyu` |
| Recipe publish | Withdraw, Republish | `fam-evls` |
| Private Meal Log save | Delete, Restore | `fam-4w37` |
| Participation enable | Disable, Re-enable | `fam-2j83` |
| Private Challenge active | Leave, Reset | `fam-7n4e` |
| Household Challenge active | Cancel, Reset | `fam-7n4e` |
| Household membership | Purge, Rejoin | `fam-fzdc` |
| Feedback marker | Keine Wiederholung; Account-Löschung entfernt Bucket | `fam-ghw2` |

Die Local-first-Grenzen sind fachlich vorgesehen:

- SQLite-Spiegel.
- Outbox.
- Push vor Pull.
- Account- und Household-Cursor.
- Revisionsbasierter Mirror-Apply.
- Realtime nur als Pull- oder Invalidierungs-Hinweis.
- Membership-Purge nach autoritativem Pull.
- `householdIds = []` als gültiger Account-Scope.
- Query-Invalidierung für alle Projektionen.

**Bewertung: fachlich vorhanden, operativ unvollständig.**

Die Grenzen sind in den jeweiligen Beads verteilt.
Der gemeinsame Brief, die per-Zeile Evidence und die Testprovenienz fehlen.
Das bleibt ein **Rest-Risiko** für die spätere Umsetzung.

## 9. Generatorregeln und Testprovenienz

Die Beads nennen die richtigen Projektregeln teilweise:

- Supabase-Schemas nur unter `supabase/schemas/*.sql`.
- Migrationen nur mit `bun run db:diff`.
- Lokaler DB-Reset nur mit `bun run db:reset`.
- Datenbanktypen nur mit `bun run db:types`.
- Keine generierten Handedits.
- Keine vollständige Testsuite.
- Kein `bun test`.
- Gezielte Tests mit `bun run test` oder `bun run test:db`.

`fam-huka` nennt diese Regeln konkret.
Mehrere Source-Beads nennen `Generatorprovenienz` nur in E5.
Der gemeinsame Worker-Brief bindet diese Regeln nicht in allen 16 Beads.

Die geplanten Testdateien sind in mehreren Fällen noch nicht vorhanden.
Beispiele:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/lifecycle/lifecycle.test.ts`

Diese Abwesenheit entspricht dem aktuellen Planungsstand.
Sie beweist keine spätere Abnahme.

**Bewertung: Rest-Risiko und akzeptierte Parkierung.**

Die Matrix muss alle nicht ausgeführten Nachweise als `not-executed` führen.
Kein statisches SQL und kein uncommitted Test darf einen Lauf ersetzen.

## 10. Before/After und Dirty-Tree-Nachweis

### 10.1 Before der Korrekturrunde

Der akzeptierte Korrekturbericht nennt:

```text
branch: main
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
```

Der Arbeitsbaum war bereits dirty.
Die Korrektur-Runde änderte laut Bericht nur die 16 Beads und den Korrekturbericht.

### 10.2 Before dieser Re-Review

Die unabhängige Prüfung las vor dem Schreiben dieses Berichts:

```text
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
tracked diff entries: 44
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
requested report: absent
```

Der aktuelle Arbeitsbaum enthält zusätzlich zahlreiche untracked Dateien.
Die vollständige Statusabfrage zählte 73 untracked Dateien.
Diese Zahl enthält auch Reports und Worktrees.
Sie ist deshalb nicht direkt mit den 22 relevanten Implementation-/Testpfaden im Korrekturbericht gleichzusetzen.

### 10.3 Hash-Anker

Die fünf im Korrekturbericht genannten Hash-Anker stimmen aktuell:

```text
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts
29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec  /Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql
7b7d4c69f5dcc9e585d67df420b1d64a21bef3a54abe4b64408a5b0ef9631911  /Volumes/Programme/github/family_app/fam/src/features/recipes/domain/cooking-session.ts
1b44925546b8c9abb07872a697d3877752fc4bcf1dc2aae3678458a4a74594f6  /Volumes/Programme/github/family_app/fam/src/features/shopping-list/domain-logik/shopping-run.ts
c1e53fee9808c9448312602979a144ea0353921b92a9cfd90ac17c700d830160  /Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/domain/meal-log.test.ts
```

Diese Anker zeigen keinen beobachteten Drift in den geprüften Produkt- und Testpfaden.
Sie beweisen keine vollständige zeitliche Kausalität für alle 73 untracked Dateien.
Die vorhandene Fremdarbeit bleibt deshalb unangetastet.

### 10.4 After dieser Re-Review

Dieses Dokument ist der einzige neue Dateipfad dieser Runde.
Es wurde kein Produkt-, Test-, Schema- oder Beads-Pfad geschrieben.
Die fachliche Aufgabenzerlegung in `tasks.md` blieb textlich unverändert.
Nur Statusmarker wurden geändert.

**Bewertung: akzeptierte Parkierung mit dokumentierter Grenze.**

## 11. Befunde nach Schweregrad

### Startblocker

1. Der gemeinsame Worker-Briefvertrag fehlt in den 16 Live-Beads.
2. Dirty-Tree-Hashschutz und Verbote für Reset, Clean, Stash fehlen als prüfbare Regeln.
3. Die D/A/X-Matrix besitzt keine per-Zeile Evidence-Felder.
4. Die D/A/X-Matrix besitzt keinen per-Zeile `cross_audit`-Verweis.
5. Alte und korrigierte absolute Testpfade stehen gleichzeitig im selben Matrix-Record.
6. X-20 besitzt einen doppelten Unterstützer in der Hauptzeile.
7. Ein unabhängiger Review-Worker besitzt weder eigene Bead-ID noch eigenes Artefakt.

### Rest-Risiken

1. Die geplanten Runtime-, DB-, RLS-, Sync-, Recovery-, Lifecycle- und UI-Tests existieren teilweise noch nicht.
2. Handoff- und Registry-Nachweise sind erst nach den Source- und Sync-Arbeiten prüfbar.
3. Der direkte Food-Entry-Caller bleibt in `fam-4w37` als offene Prämisse markiert.
4. Die breite Formulierung zur gemeinsamen Sync-Integration kann spätere Dateigrenzen verwischen.
5. `tasks.md` enthält Statusmarker, die nicht den offenen Live-Beads entsprechen.
6. Die untracked Vorarbeit ist größer als die fünf unabhängig geprüften Hash-Anker.

### Akzeptierte Parkierungen

1. D-18 bleibt für Feedback-Animation und geprüfte Recipe-Importe geparkt.
2. D-19 bleibt informativ und schließt A-16 oder X-16 nicht.
3. Nicht ausgeführte technische Nachweise bleiben bis zur Umsetzung `not-executed`.
4. Die geplanten, noch fehlenden Source-Schemas und Tests sind für diese Review keine vorhandene Implementierung.
5. Die bestehende dirty Vorarbeit wird nicht verworfen, bereinigt oder überschrieben.

## 12. Konkrete Korrekturen vor dem Start

1. Den gemeinsamen Worker-Brief unverändert in alle 16 Beads oder einen verbindlichen Conductor-Handoff aufnehmen.
2. Den Brief um Baseline, SHA-256, Scope-Schutz, Generatorregeln, `ASSUMPTIONS`, `question` und `work_report` ergänzen.
3. Jede X-Zeile um die fünf Evidence-Arten und einen konkreten `cross_audit`-Verweis ergänzen.
4. Alle `/Volumes/Programme/github/fam`-Vorkommen aus ausführbaren Matrixfeldern entfernen.
5. Die X-20-Unterstützerliste im Hauptfeld deduplizieren.
6. Einen eigenen Review-Schritt mit neuer Session, Besitzer, Bead-ID und Berichtspfad definieren.
7. Danach live erneut prüfen:

```text
bd dep cycles --json
bd ready -l gamification -n 0 --json --brief
bd list -l gamification -s open --flat -n 0 --json --brief
```

Erwartetes Ergebnis:

- `[]` bei den Dependency-Zyklen;
- nur `fam-9dmn` bei den startbereiten Gamification-Beads;
- exakt 16 offene Beads;
- je Matrixzeile vollständige Evidence- und Cross-Audit-Felder;
- ein separater Review-Schritt außerhalb von `fam-gqde`.

Erst danach ist der Start von `fam-9dmn` als freigegebener Implementierungsbeginn vertretbar.

## 13. Nicht ausgeführt

Nicht ausgeführt wurden:

- `bun run test`;
- `bun run test:db`;
- `bun run typecheck`;
- `bun run check`;
- Builds;
- DB-Resets;
- Migrationen;
- Generatoren;
- pgTAP;
- Runtime-, Sync-, Realtime-, Recovery-, Lifecycle- und UI-Tests;
- Commits, Pushes, Resets, Clean, Stash und Worktree-Verwerfungen.

Die Review ist wegen der sieben Startblocker **NO-GO**.
Die fachliche Zerlegung bleibt erhalten.
