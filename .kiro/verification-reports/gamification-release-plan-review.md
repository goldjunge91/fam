# Unabhängige Prüfung des Gamification-Release-1-Plans

**Kurzurteil:** Der vorgeschlagene Plan ist fachlich richtig, aber noch nicht dispatchfähig. Die Registry muss in einen frühen Vertragsanteil und eine spätere Sync-Integration geteilt werden.

## 1. Prüfstand und Verdict

- Prüfart: report-only.
- Keine Beads, Autor-Dateien, Schemas, Tests, Migrationen oder Laufzeitdaten geändert.
- `HEAD` und `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`.
- Der Arbeitsbaum enthält bestehende Änderungen und viele untracked Dateien.
- `bd list --all --json` findet 16 Gamification-Beads.
- Alle 16 Beads haben live den Status `open`.
- Das Ziel dieses Reports war vor Beginn nicht vorhanden.
- Die Matrix in `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts` führt alle Handoffs aktuell mit `not-executed`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` enthält nur `executionHistory` und `pbtResults`, aber keine aktuellen Verdicts, Manifeste oder Stale-Marker.

**Verdict: NO-GO für neue Implementierungs-Dispatches.** Zuerst muss die Plan- und Ownership-Reparatur abgeschlossen werden.

Alte Reports bleiben historische Hinweise. Sie ersetzen keine aktuelle Bead-Abnahme, kein aktuelles Manifest und keinen aktuellen Lauf.

## 2. Blockierende Befunde

### B1. Semantischer Zyklus um `fam-fzdc`

Der live Graph enthält keinen wörtlichen Kreis, aber einen nicht erfüllbaren Vertrag:

- `fam-fzdc` fordert sechs vollständige Source-Handoffs.
- `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls` und `fam-4w37` hängen live von `fam-fzdc` ab.
- Damit kann kein Source-Bead den geforderten Handoff liefern.

Die Aufteilung ist notwendig, aber ein geteilter Text innerhalb eines Beads genügt nicht. Ein sicherer Graph braucht einen neuen frühen Vertragsschritt ohne Source-Handoff-Acceptance, danach die sechs Sources und erst danach `fam-fzdc` als Integrationsschritt.

### B2. Task-Datei, Live-Beads und Statusmarker widersprechen sich

`/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` markiert Tasks 1 bis 7 und 8.1 mit `[x]`. Die Live-Beads `fam-9dmn`, `fam-huka`, `fam-2j83` sowie alle weiteren Gamification-Beads sind weiterhin `open`.

Zusätzlich gilt:

- Der Task-Graph ordnet Source-Flächen vor Local-first ein.
- Der live Bead-Graph ordnet Local-first `fam-fzdc` vor den sechs Sources ein.
- `[x]` darf keinen Runtime-, RLS-, Sync- oder Recovery-Nachweis behaupten.
- Execution-History in `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.meta.json` ist kein Acceptance-Verdict.
- Jeder alte `[x]`, `[-]` oder `[~]`-Marker braucht eine aktuelle Begründung oder muss auf offen zurückfallen.

**Erforderliches Done-when:** Task-Marker, Live-Bead-Status, Matrixstatus und aktuelle Manifestbasis stimmen. Kein Status darf aus einem alten Completion-Report abgeleitet werden.

### B3. Shared-Schema-Ownership ist nicht eindeutig

`fam-huka` besitzt `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`. `fam-2j83` besitzt Participation und Timezones in `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`.

Die Datei `30_gamification.sql` definiert jedoch selbst:

- `gamification_personal_participation`.
- `gamification_household_participation`.
- `gamification_account_timezone_versions`.
- `gamification_household_timezone_versions`.

`gamification_household_timezone_versions` steht in `30_gamification.sql` sogar zweimal, ungefähr bei den Zeilen 497 und 997. Das ist ein aktueller Schema- und Ownership-Blocker.

**Erforderliches Done-when:** `fam-huka` besitzt nur allgemeine Tabellen, Seeds, Safe-Pull-Flächen und Client-Rechte. `fam-2j83` besitzt Participation, Intervalle, Timezone-Versionen, Revisionen und deren Tests. Jede Tabelle und Funktion hat genau eine deklarative Owner-Datei.

### B4. Matrix und Bead-Verträge nennen fehlende oder falsche Pfade

Die folgenden Pfade fehlen live oder widersprechen dem bestehenden lokalen Schema:

- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/cooking-sessions.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping-runs.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-plans.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory-consume-evidence.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipe-publications.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/private-meal-logs.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-source-sync.test.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/gamification-query-invalidation.test.ts` fehlt.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/commands.test.tsx` fehlt. Der vorhandene gemeinsame Test liegt in `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/command.ts` steht in der Matrix, aber der vorhandene Owner-Pfad ist `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`.

Die erwarteten SQL-Source-Flächen für Cooking, Recipe und Shopping fehlen ebenfalls:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`.
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`.

**Erforderliches Done-when:** Alle Acceptance-Commands zeigen auf existierende, ownergebundene Pfade. Ein fehlender Pfad bleibt `not-executed` und darf keine Fläche schließen.

### B5. Der Live-Graph erzwingt die späteren Voraussetzungen nicht

Die live Abhängigkeiten sind zu schmal:

- `fam-gqde` hängt direkt nur von `fam-jouk` ab.
- `fam-jouk` hängt direkt nur von `fam-mgoc` ab.
- `fam-mgoc` hängt direkt nur von `fam-ghw2` ab.
- Die Notes nennen zusätzlich Projections, Challenges, Sync, Command und alle Sources, aber der Graph erzwingt diese Voraussetzungen nicht.
- Die Notes von `fam-gqde` verlangen einen separaten unabhängigen Review-Worker. Dieser Review ist kein live Bead und keine explizite Gate-Abhängigkeit.

Der vorhandene `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md` ist ein Review von `fam-9dmn` vom 2026-11-24 um 15:55 Uhr. Er ist kein Review des vollständigen Release-1-Stands.

**Erforderliches Done-when:** Ein frischer unabhängiger Review erhält einen eigenen Conductor-Ledger-Schritt. `fam-gqde` darf erst nach diesem Review, dem finalen Manifest und allen vorherigen Author-Beads starten.

### B6. Statische und lokale Evidence darf Release-Status nicht ersetzen

Die sechs Source-Beads haben lokale Domain-Contracts und teilweise lokale SQLite-Vorstufen. Es fehlen jedoch je Source weiterhin mindestens Teile aus Schema, RLS, SQLite-Spiegel, Outbox, Push, Pull, Revision-Apply, Reconciliation, Query-Invalidierung und Zwei-Geräte-Nachweis.

Besonders relevant:

- `recordActivity()` ist in `/Volumes/Programme/github/family_app/fam/src/features/gamification/streak.ts` als lokale Altlogik vorhanden.
- Der aktuelle reale Caller liegt in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`.
- Die Matrix weist die Caller-Gruppe `fam-jouk` zu, während die Source-Datei `fam-mxzm` gehört.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts` enthält keine Gamification-Entities.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts` registriert keine Gamification-Entities.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/gamification.ts` fehlt.
- Der bestehende Mirror verwendet standardmäßig `updated_at`; Source-Revision und Cursor-Tiebreaker sind noch nicht integriert.

**Erforderliches Done-when:** Jede D-, A- und X-Zeile erhält ein aktuelles Manifest, einen exakten Lauf, Exit-Code, Provenienz und einen der Status `implemented`, `local-contract`, `static-only`, `not-executed` oder `not-applicable`. Nur ein aktueller passender Lauf darf `implemented` setzen.

### B7. Ressourcen begrenzen parallele Arbeiten

Der Host meldet ungefähr 1,2 GB freien Speicher und Warnstatus. Sechs parallele Source-Worker sowie parallele Supabase-Resets, Typechecks und Biome-Läufe erhöhen das Ausfallrisiko.

**Erforderliches Plan-Detail:** Source-Beads höchstens in kleinen Wellen starten. Vor Speicher-intensiven Läufen erneut Ressourcen prüfen. Tests bleiben gezielt mit `bun run test` oder `bun run test:db`. Keine Vollsuite und kein `bun test`.

## 3. Azyklischer Zielgraph

`fzdc-contract` ist ein neuer früher Vertragsschritt. `fam-fzdc` bleibt der spätere Besitzer der gemeinsamen Registry- und Sync-Integration.

```mermaid
flowchart TD
  P0[Phase 0: Graph, Marker, Owner und Pfade reparieren] --> F[Vertragsbasis fam-9dmn]
  F --> H[Allgemeines Backend und RLS fam-huka]
  H --> C[Command, Participation und Timezones fam-2j83]
  C --> RC[Neuer Registry-Vertrag: fzdc-contract]
  RC --> S1[Cooking fam-hrci]
  RC --> S2[Shopping fam-mxzm]
  RC --> S3[Meal Plan fam-6vov]
  RC --> S4[Inventory fam-xdyu]
  RC --> S5[Recipe fam-evls]
  RC --> S6[Private Meal Log fam-4w37]
  S1 --> SI[Registry und Sync Integration fam-fzdc]
  S2 --> SI
  S3 --> SI
  S4 --> SI
  S5 --> SI
  S6 --> SI
  SI --> P[Personal Projections fam-vuj5]
  P --> CH[Challenges und Household Progress fam-7n4e]
  CH --> L[Lifecycle, Reset, Export, Legacy, Feedback fam-ghw2]
  L --> M[Mock-Gate fam-mgoc]
  M --> U[UI und Command-Client fam-jouk]
  U --> IR[Frischer unabhängiger Implementierungsreview]
  IR --> R[Release-Gate fam-gqde]
```

Nur der Vertragsanteil von `fzdc-contract` darf vor den Sources liegen. Er definiert die Registry-Schnittstelle, die sechs 13-Feld-Handoffs, die Scope-Werte und die Owner-Grenzen. Er darf keine Source-Integration als abgeschlossen markieren.

## 4. Empfohlene Runden

### Runde 0: Planreparatur

- Bead-Graph und Task-Graph als eine Quelle festlegen.
- Alte `[x]`, `[-]` und `[~]`-Marker mit aktuellem Status abgleichen.
- `fzdc-contract` und den unabhängigen Review-Schritt anlegen.
- Participation- und Timezone-Owner festlegen.
- Eine lokale Tabellenkarte mit bestehenden und neuen Pfaden festschreiben.
- Den Dirty Tree als geschützte Baseline manifestieren.

### Runde 1: Vertrag, Backend und Command-Grenze

- `fam-9dmn`: Matrix nur als Vertrags- und Traceability-Basis.
- `fam-huka`: allgemeine Tabellen, Seeds, Safe-Pull-Flächen, RLS und Rechte.
- `fam-2j83`: einzige Command-, Participation-, Timezone-, Digest-, Lock- und Savepoint-Grenze.
- Die konkurrierende Disable-/Source-Ankunft und die höchste wirksame Timezone-Revision müssen nachgewiesen werden.

### Runde 2: Registry-Vertrag

- Neuer `fzdc-contract`-Schritt.
- Exakte 13-Feld-Handoff-Struktur für jede Source.
- Kein Eintrag in der gemeinsamen Registry, solange die Source-Handoff-Daten fehlen.

### Runde 3: Sechs Source-Flächen

Die sechs Sources können fachlich parallel arbeiten, aber wegen der Ressourcenlage in kleinen Wellen:

- `fam-hrci`: Cooking.
- `fam-mxzm`: Shopping.
- `fam-6vov`: Meal Plan.
- `fam-xdyu`: Inventory Consume.
- `fam-evls`: Recipe Contribution.
- `fam-4w37`: Private Meal Log.

Jeder Source-Bead braucht als Done-when: durable Evidence, kontrollierten RPC, stabile Completion ID, Operation-ID vor dem ersten Versuch, unveränderten Retry-Payload, Reversal, Restoration, `projection_pending`, Source-Erfolg trotz Projection-Fehler, RLS, SQLite, Sync-Handoff, Query-Invalidierung und einen unabhängigen Nachweis.

### Runde 4: Registry und Local-first-Sync

- `fam-fzdc` nimmt genau sechs vollständige Handoffs ab.
- Entity-Union, lokale Tabellen, Scope, Relation, Revision, Cursor, Outbox, Push, Pull, Realtime, Query-Key und Purge werden gemeinsam integriert.
- `householdIds = []`, Membership DELETE/UPDATE, Rejoin und Account-Pull werden ausgeführt.
- Rejected Provisional Rows ändern den Source-Erfolg nicht.

### Runde 5: Projektionen und Challenges

- `fam-vuj5` faltet Contributions, XP, Achievements, Active Days, Protection und Streak.
- `fam-7n4e` faltet Private Challenges, Household Challenges und Household Progress.
- Household Progress bleibt auf fünf Counts und distinct active days begrenzt.
- Actor, Namen, Account IDs, Raw Completion IDs, XP, private Details und Rangdaten bleiben ausgeschlossen.

### Runde 6: Lifecycle

- `fam-ghw2` implementiert Membership-Verlust, Household-Löschung, Account-Löschung, Reset, Sign-out, Accountwechsel, Export, Legacy und Feedback.
- `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts` bleibt exklusiv bei `fam-ghw2`.
- Sync-Runner und Membership-Purge bleiben bei `fam-fzdc`.
- Beide liefern einen Reihenfolge-Integrationstest.

### Runde 7: Mock-Gate und Produkt-UI

- `fam-mgoc` liefert das statische Mock ausschließlich unter `/Volumes/Programme/github/family_app/fam/docs/mockups/gamification/`.
- Eine menschliche Auswahl ist vor `fam-jouk` erforderlich.
- `fam-jouk` ändert nur UI, Hooks, Setup und Command-Client.
- Source-Adapter, Registry, Sync und gemeinsamer Command-Ledger bleiben außerhalb dieses Beads.

### Runde 8: Unabhängiger Review und Release-Gate

- Der Conductor startet eine frische Session für den vollständigen Implementierungsreview.
- Der Review liest aktuelle Beads, Matrix, Source-Handoffs, Tests, Generatorprovenienz, Dirty-Tree-Manifest und SHA-256-Anker.
- Der Review schreibt nur `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-independent-review.md`.
- `fam-gqde` liest diesen Review und besitzt ausschließlich `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md` sowie `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-evidence-index.md`.
- Der Gate-Owner führt danach die exakten fokussierten Commands aus und lässt fehlende Evidence offen.

## 5. Ownership-Locks

| Owner | Verbindliche Grenze |
|---|---|
| `fam-9dmn` | Nur `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts` und Matrix-Test. `fam-gqde` liest diese Datei nur. |
| `fam-huka` | Allgemeine Flächen in `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql` und Rechte in `/Volumes/Programme/github/family_app/fam/supabase/schemas/99_privileges.sql`. Keine Participation- oder Timezone-Definitionen. |
| `fam-2j83` | `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`, `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`, `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts` und `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts`, inklusive gemeinsamer Boundary-Tests. |
| `fam-fzdc` | Gemeinsame Registry und Sync in `/Volumes/Programme/github/family_app/fam/src/lib/db/`, `/Volumes/Programme/github/family_app/fam/src/lib/sync/` und `/Volumes/Programme/github/family_app/fam/supabase/schemas/90_realtime.sql`. `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts` bleibt ausgeschlossen. |
| `fam-hrci` | Cooking Source, `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` und ein neuer lokaler Cooking-Spiegel. Keine Registry-Datei. |
| `fam-mxzm` | Shopping Source und `/Volumes/Programme/github/family_app/fam/supabase/schemas/36_gamification_shopping.sql`. Der vorhandene lokale Pfad `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/shopping.ts` bleibt maßgeblich. |
| `fam-6vov` | Meal-Plan-Completion in `/Volumes/Programme/github/family_app/fam/supabase/schemas/14_meal_plans.sql`. Der vorhandene lokale Pfad `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/meal-planner.ts` bleibt maßgeblich. |
| `fam-xdyu` | Consume-Teil in `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`. Der vorhandene lokale Pfad `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/inventory.ts` bleibt maßgeblich, sofern die Evidence-Felder ausreichen. |
| `fam-evls` | Recipe Source und `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql`. Der vorhandene lokale Pfad `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/recipes.ts` bleibt maßgeblich. |
| `fam-4w37` | Whole-Log-Source in `/Volumes/Programme/github/family_app/fam/supabase/schemas/09_tracking.sql` und `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/`. Der lokale Meal-Log-Spiegel fehlt noch. |
| `fam-vuj5` | Personal-Projection-Folds und deren Query-Verträge. Keine Source-Adapter und keine Registry. |
| `fam-7n4e` | Challenge- und Household-Progress-Folds. Keine gemeinsame Command- oder Sync-Engine. |
| `fam-ghw2` | `/Volumes/Programme/github/family_app/fam/src/lib/sync/account-lifecycle.ts`, Lifecycle, Export, Legacy und Feedback. |
| `fam-mgoc` | Nur statische Mock-Dateien unter `/Volumes/Programme/github/family_app/fam/docs/mockups/gamification/`. |
| `fam-jouk` | Nur UI, Setup, Hooks und Command-Client. Keine Source-Adapter, Registry, Sync-Datei oder `fam-2j83`-Boundary. |
| `fam-gqde` | Nur Releasebericht und Evidence-Index. Matrix bleibt read-only. |

## 6. Acceptance-Risiken und neue Done-when-Bedingungen

Diese Bedingungen dürfen nicht geparkt werden:

1. Jede Source liefert alle fünf Evidence-Arten: Schema, RLS, SQLite, Sync/Reconciliation und Query-Invalidierung.
2. Jede Source liefert den vollständigen 13-Feld-Handoff an `fam-fzdc`.
3. Source-Erfolg bleibt bei Projection-, Feedback- und UI-Fehlern erhalten.
4. Operation ID, Payload-Digest, Completion ID, Logical Source Key und Source Revision bleiben über Retry, Gegenweg und Geräte hinweg stabil.
5. Participation und Timezone-Versionen bleiben pro Schlüssel getrennt und serverbestätigt.
6. Account- und Household-Scopes besitzen vollständige Local-first-Parität.
7. Membership-Purge, Rejoin, Reset, Account-Löschung, Household-Löschung, Export, Legacy und Feedback besitzen getrennte Nachweise.
8. Household Progress enthält keine sichtbare Mitgliedzuordnung oder privaten Details.
9. Direkte Derived Writes und direkte `recordActivity()`-Rewardpfade sind ausgeschlossen.
10. Der unabhängige Review läuft in einer frischen Session vor dem Release-Gate.
11. Der Gate-Report bindet Start- und Endmanifest, SHA-256-Anker, aktuelle SHA, exakte Commands und offene Restfragen.

## 7. Parked Findings

Die folgenden Punkte dürfen außerhalb dieses Release-Gates bleiben, sofern sie als geparkt dokumentiert bleiben:

- D-18 zur Animation oder Importentscheidung bleibt gemäß `fam-gqde`-Vertrag geparkt.
- Die Append-only-Abweichung von `shopping_history` bleibt ein separates Shopping-History-Thema. `shopping_history` ist für den Shopping-Source ausdrücklich keine Evidence.
- Vollständige native E2E- und visuelle Geräteprüfung ist kein Ersatz für die festgelegten fokussierten RNTL-, SQLite-, pgTAP- und Sync-Nachweise. Zusätzliche Geräteprüfung bleibt ein separater Ausbau.
- D-19 bleibt informativ. Es schließt A-16 oder X-16 nicht.

## Schlussentscheidung

Die Registry-Aufteilung ist nicht nur sinnvoll, sondern notwendig. Eine frühe Registry-Schnittstelle, sechs Source-Handoffs und eine spätere `fam-fzdc`-Integration bilden den kleinsten sicheren azyklischen Ablauf.

Bis Runde 0 abgeschlossen ist, bleibt Release 1 blockiert. Dieses Review hat keine Tests, Migrationen, Resets oder Builds ausgeführt.
