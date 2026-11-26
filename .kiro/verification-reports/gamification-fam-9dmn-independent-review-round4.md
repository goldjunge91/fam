Ergebnis: NO-GO für die unabhängige Abnahme dieses Vertrags- und Matrix-Slices.
Die fokussierten Läufe bestehen, aber Scope-, Manifest- und Validator-Befunde bleiben offen.

# Unabhängiger Review von fam-9dmn, Runde 4

## 1. Auftrag und Urteil

- Bead: `fam-9dmn`.
- Work Item: `it_2bc8fd04`.
- Review-Zeit: `2026-11-24T20:05:42+01:00`.
- Review-Artefakt: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-independent-review-round4.md`.
- Geprüfter Slice: vier Owner-Dateien und der zugehörige Abschlussbericht.
- Keine Autor-Datei, kein Test, kein Bead, keine Spezifikation und kein Schema wurde geändert.

### Urteil

**NO-GO für diese unabhängige Slice-Abnahme.**

Die reine Vertrags- und Matrixdatenstruktur ist überwiegend schlüssig.
Die Abnahme bleibt wegen der folgenden offenen Befunde blockiert:

1. X-02 führt die maßgebliche lokale Tabelle doppelt als Owner-Pfad.
2. Die behauptete Baseline ist aus dem Live-Endmanifest nicht reproduzierbar.
3. Der Matrix-Validator schützt mehrere Acceptance-Felder nicht.
4. Die sechs Source Types besitzen zwei nicht vollständig gekoppelte Definitionsquellen.

Dieses Urteil genehmigt weder Backend, Source, Sync, RLS noch Release.

## 2. Gelesene Quellen

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-round4-completion.md`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts`
- Live `bd show fam-9dmn --json`

Zusätzlich wurde `/Volumes/Programme/github/family_app/fam/docs/features/VISION.md` gelesen.

## 3. Live-Zustand und Ownership

### 3.1 Bead und Git-State

- `fam-9dmn` bleibt laut Live-Bead offen.
- Es gibt keinen gefundenen Pull Request mit `fam-9dmn`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `HEAD == origin/main`: ja.
- Statuszeilen vor diesem Review-Bericht: `169`.
- Statusfingerprint vor diesem Review-Bericht: `223bccff47793bc3e6a7a95724b9c7245d036542f3c559949ca2e85db80afd61`.
- Der aktuelle Status enthält umfangreiche fremde Änderungen.
- Diese Änderungen wurden nicht bereinigt oder verworfen.

Die vier Fam-9dmn-Owner-Dateien und der Autorbericht sind live vorhanden:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-round4-completion.md`

Alle dreizehn Dateien unter
`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/`
sind aktuell untracked.

Das belegt keine zusätzliche fam-9dmn-Änderung.
Diese Dateien gehören laut Scope zum bereits dirty Worktree.
Die Baseline-Abweichung bleibt trotzdem offen, siehe Befund F-02.

### 3.2 Live-Hashes

Die aktuellen SHA-256-Werte sind:

```text
5b518e6a54fc2b29bbf03efb5de4974c5d1dd84cf4da851587a1cc747a5ddf91  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts
5eaf791f68c4a3e3bf655e1bbc06c1c71efb5ca7e7f09d162e3c37ba8d9ad5  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts
need2668712e574e283037cc7b2a4b722fdbb6392db30f7a2267f24f607132eba  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts
c1eb5020fdf9f4530e9a79630f7591910fbd314adfcd152fadf74d634d5d9bca  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts
895c164bf25091e8ae2ad90a42ca60f322fe1d3d766a415f1dddcdd9950524a7  /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-round4-completion.md
```

Die vier aktuellen Owner-Hashes stimmen mit dem Endmanifest im Autorbericht überein.
Die Hashes für `contracts.ts` und `contracts.test.ts` stimmen auch mit dessen Baseline überein.
Die Matrix und ihr Test unterscheiden sich erwartungsgemäß von ihren Baseline-Hashes.

## 4. Unabhängige Matrixprüfung

Ein direkter Lauf gegen die importierte Matrix ergab:

```text
X-Zeilen: 20
D-Zeilen: 19
A-Zeilen: 20
Statuswerte: nur not-executed
Reciprocity: true
Fünf Evidence-Klassen: true
Konkrete Testbefehle: true
Konservative Statusregeln: true
Referenzierte eindeutige Pfade: 82
Davon live fehlend: 35
```

Die 35 fehlenden Pfade bleiben wegen `not-executed` ausdrücklich offen.
Sie dürfen nicht als Runtime-, DB-, RLS-, Sync- oder Recovery-Nachweis gelten.

### 4.1 Kanonische lokale Pfade X-02 bis X-06

Die kanonische Map steht in
`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:81-88`.

| Handoff | Kanonischer SQLite-Pfad | Live vorhanden |
|---|---|---|
| X-02 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` | ja |
| X-03 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` | ja |
| X-04 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` | ja |
| X-05 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` | ja |
| X-06 | `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/tracking.ts` | ja |

X-03 bis X-06 verwenden diese lokalen Identitäten nur als SQLite-Evidence:

- X-03: `acceptance-matrix.ts:239-249`
- X-04: `acceptance-matrix.ts:261-276`
- X-05: `acceptance-matrix.ts:288-303`
- X-06: `acceptance-matrix.ts:315-330`

X-02 führt `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
zusätzlich als `primaryPaths`-Eintrag:

- Owner-Pfad: `acceptance-matrix.ts:212-216`
- SQLite-Evidence: `acceptance-matrix.ts:217-222`

Das ist eine doppelte lokale Owner-Darstellung.

### 4.2 D/A/X-Struktur

Die unabhängige Datenprüfung bestätigt:

- X-01 bis X-20 existieren genau einmal und in Reihenfolge.
- D-01 bis D-19 existieren genau einmal und in Reihenfolge.
- A-01 bis A-20 existieren genau einmal und in Reihenfolge.
- Alle aktuellen Hand-off-Links sind gegenseitig vorhanden.
- Jede Handoff-Zeile hat fünf Evidence-Klassen.
- Jede Handoff-Zeile hat einen konkreten `bun run test`- oder `bun run test:db`-Befehl.
- Jede aktuelle Zeile hat eine `not-executed`-Statusregel.
- Die Local-first-Felder enthalten Scope, Outbox, Push, Pull, Realtime, Query und Reconciliation.
- Offene Restfragen nennen Runtime-, DB-, RLS-, Sync-, Recovery- oder Lifecycle-Flächen.

Die aktuelle Matrixdatenstruktur besteht diesen Check.
Der Validator schützt diese Eigenschaften jedoch nicht vollständig.
Das ist Befund F-03.

## 5. Vertragsprüfung

### 5.1 Sechs Source Types und Scope

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts:25-63`
definiert genau diese sechs Source Types:

1. `cooking_session_completed`, Scope `household`.
2. `shopping_run_completed`, Scope `household`.
3. `meal_plan_completed`, Scope `household`.
4. `inventory_consumed`, Scope `household`.
5. `recipe_contributed`, Scope `household`.
6. `private_meal_log_saved`, Scope `account`.

Die Source-Referenz prüft Scope, Owner und Owner-ID:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts:235-296`

Die Tests prüfen alle sechs Scope-Matrix-Einträge:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts:28-75`

### 5.2 Stable IDs, Retry und Gegenwege

Die Logical Source Key-Bildung bleibt stabil:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts:228-250`

Die Operation erzeugt eine ID vor dem lokalen Versuch.
Der Payload-Digest bleibt bei Retries unverändert:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts:489-581`

Die zulässigen Aktionen bleiben `complete`, `reverse` und `restore`:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts:35-40`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts:298-332`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts:77-101`

Die gemeinsame Gegenweg-Matrix gilt laut Matrix für alle sechs Source Types:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:154-163`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:823-828`

### 5.3 Ausschlüsse und Status

Die ausgeschlossenen Inputs stehen in:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts:271-301`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts:140-160`

Die vier Outcome-Statuswerte stehen in:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts:21-52`

Die Matrixstatus stehen in:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts:3-10`

Aktuell sind alle Handoff-, Domain- und Architecture-Zeilen `not-executed`.
Das ist für diese Planungs- und Vertragsschicht konservativ.

## 6. Befunde

### F-01, BLOCKING: X-02 dupliziert die lokale Owner-Identität

**Pfad:**
`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`

**Zeilen:** `212-222`.

X-02 listet `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts`
als `primaryPaths` und nochmals als `evidence.sqlite`.

X-03 bis X-06 führen ihre kanonischen lokalen Dateien nur unter `evidence.sqlite`.
Damit besitzt X-02 eine zusätzliche lokale Owner-Darstellung.

**Auswirkung:**
Der Handoff ist nicht symmetrisch zu X-03 bis X-06.
Die lokale Tabelle erscheint als zweiter Owner-Pfad statt als reine Evidence-Identität.

**Empfehlung:**
Der Conductor lässt fam-9dmn X-02 auf eine einzige Owner-Darstellung normieren.
Die maßgebliche lokale Datei bleibt `shopping.ts` als SQLite-Evidence.

### F-02, BLOCKING: Die behauptete Baseline ist live nicht reproduzierbar

**Autorbericht:**
`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-round4-completion.md:75-97`
und `:233-263`.

Der Autorbericht behauptet:

- Baseline: 168 Statuszeilen.
- Baseline-Fingerprint: `a198128d352aa4c0912d3e55997858cae8a3e0e44c452e76aeb8f4e2d87b23ec`.
- Endmanifest: 169 Statuszeilen.
- Endfingerprint: `223bccff47793bc3e6a7a95724b9c7245d036542f3c559949ca2e85db80afd61`.

Live bestätigt:

- Das Endmanifest enthält 169 Zeilen.
- Der Endfingerprint ist exakt `223bccff47793bc3e6a7a95724b9c7245d036542f3c559949ca2e85db80afd61`.
- HEAD und `origin/main` stimmen mit dem Bericht überein.

Die fünf erwarteten Review-Pfade wurden aus dem Live-Endmanifest entfernt:

- der vier Owner-Dateien;
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-round4-completion.md`.

Das ergibt live:

- 164 Statuszeilen;
- Fingerprint `165da931691e8dc347bdff7f4876331401e3be272c7a5ed2132dd7e2f5b8e920`.

Dieser Wert entspricht nicht dem behaupteten Baseline-Fingerprint `a198...`.

**Auswirkung:**
Die Aussage, dass ausschließlich die vier Owner-Dateien und der Autorbericht hinzukamen,
ist aus dem aktuellen Endmanifest nicht unabhängig beweisbar.
Concurrent dirty Worktree-Änderungen können die Differenz erklären.
Sie wurden im Autorbericht aber nicht als Baseline-Abweichung ausgewiesen.

**Empfehlung:**
Der Conductor rekonstruiert die Baseline aus einem gespeicherten vollständigen Manifest.
Bis dahin bleibt die Ownership-Abnahme offen.

### F-03, MAJOR: Der Matrix-Validator schützt D/A-Acceptance-Felder nicht vollständig

**Pfad:**
`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`

**Zeilen:** `983-1008`, `1045-1075`.

`validateTraceabilityRow` prüft nicht:

- `status` gegen `MATRIX_STATUS_VALUES`;
- nicht leere `requirements`;
- nicht leere `designSections`;
- die Rückrichtung jedes einzelnen `row.handoffs`-Eintrags.

Der Validator prüft nur, ob Handoff-Zeilen auf D/A-Zeilen zeigen.
Er prüft nicht jeden zusätzlichen D/A-Link gegen die Handoff-Zeile.

In-memory-Probes ohne Dateischreibzugriff ergaben:

```text
D-01 status = unexpected        -> validateAcceptanceMatrix(...) = []
D-01 requirements = []          -> validateAcceptanceMatrix(...) = []
D-01 handoffs += X-02          -> validateAcceptanceMatrix(...) = []
```

Die aktuelle Matrix hat keine solchen Fehler.
Die Schutzfunktion bleibt dennoch unvollständig.

Die Tests decken diese Mutationen ebenfalls nicht ab:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts:59-67`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts:99-110`

**Auswirkung:**
Eine spätere D/A-Zeile kann ihre Status-, Requirements-, Design- oder Linkregeln verletzen.
Der öffentliche Validator würde den Fehler nicht melden.

**Empfehlung:**
Vor einer erneuten Abnahme muss der Owner-Validator D/A-Status, Requirements, Designabschnitte
und jede Rückrichtung prüfen.
Dafür braucht es fokussierte Negativtests.

### F-04, MAJOR: Die Definitionsquellen erlauben eine stille Scope-Erweiterung

**Pfade:**

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts:25-63`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts:69-152`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts:191-205`

`source-contract.ts` führt die autoritative Liste mit sechs Source Types.
`contracts.ts` führt zusätzlich `SOURCE_DEFINITION_LITERAL`.
Diese Definition nutzt `satisfies Record<string, GamificationSourceDefinition>`.

`ALL_SOURCE_TYPES` wird danach aus `Object.keys(SOURCE_DEFINITION_LITERAL)` gebildet.
Die Projection-Definitionen nutzen diesen dynamischen Schlüsselbestand.
`sourceTypes` ist nur als `readonly string[]` typisiert.

**Auswirkung:**
Ein siebter Schlüssel in `SOURCE_DEFINITION_LITERAL` würde die öffentliche Definition
und mehrere Projection-Listen erweitern.
Die autoritative Liste in `source-contract.ts` bliebe bei sechs.
Der Drift wäre erst durch einen Laufzeit-Test oder eine manuelle Prüfung sichtbar.

Die aktuellen Werte enthalten genau sechs Source Types.
Dieser Befund betrifft die fehlende Scope-Schranke für spätere Änderungen.

**Empfehlung:**
Eine einzige typisierte Sechs-Source-Quelle verwenden.
Die Definitionen müssen gegen `Record<GamificationSourceType, ...>` geprüft werden.
Die Projection-Listen sollten `readonly GamificationSourceType[]` verwenden.
Ein Negativtest muss eine Scope-Erweiterung erkennen.

## 7. Nicht ausgeführte oder nicht bestätigte Nachweise

Diese Prüfungen wurden in diesem Review nicht ausgeführt:

- `bun test`.
- vollständige `bun run test`-Suite.
- `bun run test:db` und pgTAP.
- Supabase-Reset, `bun run db:diff` und `bun run db:types`.
- Runtime-, Device-, RLS-, Sync-, Recovery- und Zwei-Geräte-Prüfungen.
- Full Build und Deployment.
- `bun run typecheck` in dieser Review-Session.

Der Autorbericht meldet `bun run typecheck` mit Exit `2`:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-move.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/inventory-quantity.test.ts`

Diese Meldung wurde nicht erneut ausgeführt.
Die vier Fam-9dmn-Owner-Dateien erscheinen laut Autorbericht nicht in den TypeScript-Fehlern.

35 der 82 Matrix-Pfade fehlen live.
Diese fehlenden Pfade gehören überwiegend zu geplanten SQL-, RLS-, SQLite-, Sync- und Query-Flächen.
Die Matrix markiert sie korrekt als `not-executed`.

Offen bleiben insbesondere:

- deklarative Backend-Schemas, Constraints und Seeds;
- RLS, Privileges und direkte Schreibgrenzen;
- SQLite-Spiegel und Migrationen;
- Outbox, Push, Pull, Cursor und Revision-Apply;
- Reconciliation und `projection_pending`-Recovery;
- produktive Query-Invalidierung;
- Membership-Purge und Rejoin;
- private Meal-Log-Parität;
- dauerhafte Cooking-Session-Evidence;
- Runtime-, RLS-, Recovery-, Multi-Device- und Device-Abnahme.

## 8. Fokussierte unabhängige Verifikation

### 8.1 Owner-Tests

```text
Command:
bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts
Exit: 0
Result: 2 suites passed, 13 tests passed, 0 snapshots.
```

### 8.2 Targeted Biome

```text
Command:
bunx biome check src/features/gamification/domain/contracts.ts src/features/gamification/domain/contracts.test.ts src/features/gamification/domain/acceptance-matrix.ts src/features/gamification/domain/acceptance-matrix.test.ts
Exit: 0
Result: 4 files checked, no fixes.
```

Diese Läufe belegen die lokale Domain- und Matrix-Evidence.
Sie ändern keinen Status auf `implemented`.

## 9. Handoff-Empfehlung

Der Conductor sollte `fam-gqde` noch nicht dispatchen.

Empfohlene Reihenfolge:

1. F-02 durch ein vollständiges, gespeichertes Baseline-Manifest klären.
2. F-01 in der Matrix bereinigen.
3. F-03 mit Validator-Regeln und Negativtests schließen.
4. F-04 durch eine einzige exakt typisierte Source-Liste absichern.
5. Die unabhängigen Owner-Tests und Biome-Läufe erneut starten.
6. Danach eine frische unabhängige Prüfung mit neuem Start- und Endmanifest durchführen.

Der nächste Review darf nur den lokalen Vertrag und die Matrix bewerten.
Er darf keine Backend-, Source-, Sync-, RLS- oder Release-Abnahme daraus ableiten.

## 10. Review-Endmanifest

- Statuszeilen nach diesem Review-Bericht: `170`.
- Statusfingerprint nach diesem Review-Bericht: `ab4a2f894a11e2576052773207158c689e138d83ce692d0a8d9f5c0de7675fc4`.
- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Der einzige neue Review-Pfad ist `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-independent-review-round4.md`.
