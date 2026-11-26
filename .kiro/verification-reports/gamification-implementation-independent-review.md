Die vier fam-9dmn-Dateien sind live vorhanden.
Die lokale Vertrags- und Matrixprüfung ist grün, aber sie beweist keine Gamification-Runtime.

# Unabhängige Review der fam-9dmn-Implementierung

## 1. Auftrag und Urteil

- Bead: `fam-9dmn`.
- Work Item: `it_a9b2a50a`.
- Review: unabhängig vom Autor-Worker.
- Arbeitsweise: report-only.
- Start: `2026-11-24T15:51:35+01:00`.
- Finaler Review-Zeitpunkt: `2026-11-24T15:54:42+01:00`.
- Geändert wurde nur dieser neue Bericht.

### Empfehlung

**GO für die enge fam-9dmn-Abnahme als lokale Vertrags- und Matrix-Arbeit.**

Diese Empfehlung gilt nur für die Acceptance-Kriterien des Beads.

**NO-GO für Release, Runtime-Abnahme oder Start einer positiven Gamification-Gesamtfreigabe.**

Die nachfolgenden Source-, DB-, RLS-, SQLite-, Sync-, Lifecycle-, Projection- und Recovery-Flächen fehlen oder bleiben ungeprüft.

```mermaid
flowchart LR
  A[Sechs Source-Verträge] --> B[Lokale Validatoren]
  B --> C[D/A/X-Matrix]
  C --> D[Fokussierte lokale Tests]
  C --> E[Geplante Evidence-Pfade]
  E --> F[DB/RLS/Sync/Runtime noch offen]
```

## 2. Maßgebliche Quellen

Gelesen und verglichen wurden:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`.
- `/Volumes/Programme/github/family_app/fam/CONTEXT.md`.
- `/Volumes/Programme/github/family_app/fam/.claude/skills/using-agent-skills/SKILL.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-completion.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-start-gate-rereview.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-domain-audit.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-implementation-architecture-audit.md`.
- Live-Bead `fam-9dmn` über `bd show fam-9dmn --json`.
- Live-Owner-Beads `fam-2j83`, `fam-fzdc`, `fam-ghw2`, `fam-mxzm` und `fam-jouk`.

Die beiden akzeptierten Audits bleiben die Vergleichsbasis.
Ihre offenen Runtime-Befunde wurden durch diese Review nicht als erledigt behandelt.

## 3. Baseline und Dirty-Tree-Grenze

Live gelesen am Reviewstart:

```text
branch: main
HEAD: 935540dd24387a0ab5abcdbd293ddddd428f0f76
origin/main: 935540dd24387a0ab5abcdbd293ddddd428f0f76
HEAD == origin/main: yes
git diff --stat: 44 files changed, 5021 insertions(+), 475 deletions(-)
open GitHub PRs: []
Bead fam-9dmn: OPEN
```

Der Arbeitsbaum enthielt bereits viele fremde Änderungen.
Dazu gehören Inventory-, Meal-Plan-, Recipe-, Shopping-, Tracking-, SQLite-, Sync- und Supabase-Pfade.
Er enthielt außerdem mehrere ungetrackte Verification-Reports, Worktrees, Migrationen und Source-Dateien.

Vor diesem Bericht waren diese vier fam-9dmn-Ausgaben vorhanden:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`.
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts`.

Der Completion-Report war ebenfalls vorhanden:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-completion.md`.

Der Zielbericht dieses Reviews war vor dem Schreiben nicht vorhanden.

Die benachbarten ungetrackten Dateien unter
`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/`
existierten bereits im geschützten Baseline-Manifest.
Dazu gehören `index.ts`, `payload-digest.ts`, `source-contract.ts` und deren Tests.
Die vier geprüften Dateien importieren diese vorhandenen Bausteine.
Sie erzeugen keine zweite Source-Registry, Command-Grenze oder Sync-Engine.

Es wurden nicht ausgeführt:

- `git reset`.
- `git clean`.
- `git stash`.
- Commit oder Push.
- Verwerfen oder Überschreiben fremder Arbeit.

## 4. Hash- und Manifestprüfung

Die Hashwerte stimmen vor und nach den fokussierten Checks überein.

```text
5b518e6a54fc2b29bbf03efb5de4974c5d1dd84cf4da851587a1cc747a5ddf91  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts
eed2668712e574e283037cc7b2a4b722fdbb6392db30f7a2267f24f607132eba  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts
839a161a14caa6ee4beb9386fdd1bf417ab61fd207a65c9c3906ad55d2c56dff  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts
4a5f7c043af6a9b46039bffd596c3bb89a250ad600426d535ea62d644d520ba3  /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts
9dde2a5554bc5b398f50e4ffe159c902ed5b661e206e06db0c57198da9f2a736  /Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-9dmn-completion.md
```

Der Finalstatus entsprach dem Baseline-Status plus dem erwarteten neuen Review-Bericht.
`HEAD`, `origin/main` und der getrackte Diff blieben unverändert.

Eine historische Abweichung bleibt offen:

- Round-1-Bericht: `5024 insertions(+), 474 deletions(-)`.
- Aktuelle und spätere Audits: `5021 insertions(+), 475 deletions(-)`.

Der Round-1-Bericht enthält keine Pfad-Hashes.
Die Abweichung ist deshalb nicht pfadgenau erklärbar.
Sie verhindert keinen lokalen Bead-Nachweis, aber einen positiven Gesamtmanifest-Nachweis.

## 5. Requirements- und Design-Abgleich

| Fläche | Live-Befund | Bewertung |
|---|---|---|
| Sechs erlaubte Sources | `GAMIFICATION_SOURCE_DEFINITIONS` und der wiederverwendete Source-Vertrag enthalten genau `cooking_session_completed`, `shopping_run_completed`, `meal_plan_completed`, `inventory_consumed`, `recipe_contributed` und `private_meal_log_saved`. | **behoben im Bead-Scope** |
| Scope und Owner | Jede Source besitzt Scope-, Owner-, Evidence- und Completion-ID-Angaben. Private Meal Logs bleiben accountbezogen. | **behoben im Bead-Scope** |
| Completion-ID-Autorität | Die fünf Household-Sources verwenden die geplante fachliche ID. Meal Plan ist als serverautoritative ID markiert. | **behoben als lokaler Vertrag** |
| Complete, Reverse, Restore | `GAMIFICATION_SOURCE_REVERSE_STATES` und `assertSourceTransition` bilden `absent -> active -> reversed -> active` ab. | **behoben im Bead-Scope** |
| Retry und Digest | `createGamificationOperation` erzeugt Operation ID und Digest. `retryGamificationOperation` lehnt Payload-Abweichungen ab. | **behoben als lokaler Vertrag** |
| Participation-Intervalle | `validateParticipationInterval` prüft ID, Revision, Operation ID sowie `[start, end)`. `isParticipationActiveAt` prüft die Intervallgrenze. | **Rest-Risiko** |
| Participation-Revisionen | Positive Revisionen, Effective-At-Werte und Operation IDs sind typisiert. Serverseitige Reihenfolge und höchste bestätigte Revision fehlen weiterhin. | **Release-Blocker für Runtime** |
| Statuswerte | `confirmed`, `provisional`, `rejected` und `unavailable` sind explizit definiert und getestet. | **behoben als lokaler Vertrag** |
| Projection-Gates | Jede deklarierte Projection trägt `directClientWrite: 'denied'` und einen Owner. | **Rest-Risiko** |
| Exclusions und Farming-Schutz | `GAMIFICATION_EXCLUDED_INPUTS` enthält die geforderten Gewichts-, Workout-, Fasten-, Kind-, UI-, History-, Food-Entry- und Inventory-Negativpfade. | **behoben als lokaler Vertrag** |
| Source- und Projection-Autorität | Lokale Definitionen ersetzen weder RPC, RLS, Persistenz noch Projection-Fold. | **Release-Blocker für Runtime** |

### Konkretes Rest-Risiko im Source-Vertrag

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.ts`
`validateSourceParticipation` prüft bei Household-Sources den Household-Bezug.
Die Funktion verlangt jedoch keine Personal- und Household-Referenz mit `state = enabled`.
Sie akzeptiert auch eine leere Referenzliste.

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts`
`validateParticipationInterval` besitzt keinen Status oder ein bestätigendes Herkunftsfeld.

Das ist für einen reinen lokalen Formvertrag noch erklärbar.
Ein Projection-Adapter darf diese Funktionen jedoch nicht als serverbestätigte Teilnahme behandeln.
Die Folgearbeit gehört in `fam-2j83` und den gemeinsamen Runtime-/Sync-Pfad.

## 6. Matrixprüfung

Die Live-Matrix enthält:

- D-01 bis D-19 vollständig und in Reihenfolge.
- A-01 bis A-20 vollständig und in Reihenfolge.
- X-01 bis X-20 vollständig und in Reihenfolge.
- Gegenseitige D/A/X-Verknüpfungen.
- Primär-Bead und Unterstützer je Zeile.
- Requirements und Design-Abschnitte je Zeile.
- Absolute Primär- und Evidence-Pfade.
- Die fünf Evidence-Arten `schema`, `rls`, `sqlite`, `syncReconciliation` und `query`.
- Exakte Testcommand-Felder je Handoff.
- Restfragen und Statusregeln.
- Scope-, Outbox-, Push-, Pull-, Realtime-, Query- und Reconciliation-Grenzen.
- Reverse-State- und Local-first-Grenzen.
- Owner für Command-Ledger, Sync-Register, Realtime, Membership-Purge und direkte `recordActivity`-Caller.

Alle Matrixstatus lauten `not-executed`.
Das ist richtig für den aktuellen Stand.
Die Statusregel verlangt einen passenden Lauf auf dem aktuellen Manifest.
Die Matrix behauptet damit keine ausgeführte DB-, RLS-, Sync- oder Runtime-Evidence.

Die aktuellen Owner-Angaben stimmen mit den Live-Beads überein:

| Gemeinsame Fläche | Owner | Live-Befund |
|---|---|---|
| Command-Ledger und generische Boundary | `fam-2j83` | Bead besitzt Ledger, Digest, Locks, Revisionen und Savepoint-Grenze. |
| Sync-Register und Realtime | `fam-fzdc` | Bead besitzt Registry, Account-Runner, Pull, Push, Realtime und Membership-Purge. |
| Lifecycle und Account-Lifecycle | `fam-ghw2` | Bead besitzt Lifecycle, Legacy, Export und Feedback-Marker. |
| Shopping-Source-Schema | `fam-mxzm` | Bead besitzt `36_gamification_shopping.sql` und die Shopping-Source-Fläche. |
| Direkte `recordActivity`-Caller und finales Wiring | `fam-jouk` | Bead verlangt den Audit aller direkten Caller und keine zweite Boundary. |

### Geplante Evidence-Pfade

Mehrere in X-01 bis X-20 genannte Pfade existieren noch nicht.
Beispielhafte Live-Prüfungen:

```text
supabase/schemas/34_gamification_cooking.sql: test -e -> exit 1
supabase/schemas/36_gamification_shopping.sql: test -e -> exit 1
src/lib/db/schemas/gamification.ts: test -e -> exit 1
src/lib/sync/gamification-source-sync.test.ts: test -e -> exit 1
src/lib/sync/gamification-query-invalidation.test.ts: test -e -> exit 1
src/features/gamification/domain/command.ts: test -e -> exit 1
src/lib/sync/mirror-write.ts: test -e -> exit 0
```

Diese fehlenden Pfade sind als geplante Nachweise erkennbar.
Die Matrix setzt ihren Status deshalb nicht auf `implemented`.
Das ist kein falscher Runtime-Claim.
Es bleibt ein offenes Folge-Risiko für die späteren Owner-Beads.

### Validator-Grenzen

`validateAcceptanceMatrix` prüft absolute Pfadpräfixe.
Die Funktion prüft nicht, ob Evidence-Dateien existieren.
Sie prüft Testcommands nur über den Präfix `bun run test`.
Sie prüft nicht die tatsächliche Eindeutigkeit von Owner-Symbolen über doppelte Matrixzeilen.

Die aktuelle Matrix enthält keine sichtbare doppelte Owner-Zeile.
Die Tests prüfen außerdem einen mutierten Evidence-Fehler und die erwarteten D/A/X-IDs.
Die Validator-Grenzen bleiben trotzdem ein **Rest-Risiko**.

## 7. Tests und Nachweise

Die fokussierten Commands wurden erneut ausgeführt.

| Command | Exit | Ergebnis |
|---|---:|---|
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-contract.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/source-identity-property.test.ts` | 0 | 4 Suites, 20 Tests bestanden. |
| `bun run typecheck` | 0 | `tsc --noEmit` ohne Fehler. |
| `bunx biome check /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/contracts.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.test.ts` | 0 | Vier Dateien geprüft, keine Änderungen. |
| `git diff --check` | 0 | Keine Whitespace-Fehler in getrackten Änderungen. |
| `gh pr list --state open --limit 100 --json number,title,headRefName,url` | 0 | Keine offenen Pull Requests. |

Die Tests sind nicht nur ein einzelner Tautologie-Check:

- `contracts.test.ts` prüft sechs Sources, IDs, Gegenwege, Intervalle, Statuswerte und Ausschlüsse.
- `source-contract.test.ts` prüft Scope-Konflikte, Payload-Digest, Retry und Projektionsform.
- `source-identity-property.test.ts` prüft die sechs Sources jeweils in 100 Iterationen.
- `acceptance-matrix.test.ts` prüft die vollständigen ID-Listen, fünf Evidence-Felder, Owner und einen mutierten Fehlerfall.

Die Testabdeckung bleibt lokal und strukturell.
Sie beweist keine serverbestätigte Participation, keine RLS und keine Synchronisation.

Die historische rote TDD-Ausführung aus dem Completion-Report wurde nicht reproduziert.
Eine Reproduktion würde die vier Dateien entfernen oder verändern.
Das war ausdrücklich ausgeschlossen.

## 8. Befunde mit Bewertung

| ID | Befund | Bewertung | Folgearbeit |
|---|---|---|---|
| F-01 | Vier Primärdateien, Completion-Report, lokale Tests und Typecheck passen zum fam-9dmn-Scope. | **behoben** | Keine Änderung im Bead-Scope. |
| F-02 | Die vier neuen Pfade importieren vorhandene Source-Contract- und Digest-Bausteine. Es gibt keine zweite Command-Grenze, Sync-Engine oder Registry. | **behoben** | Gemeinsame Owner-Pfade weiterhin nur durch ihre Beads ändern. |
| F-03 | D/A/X-Matrix ist vollständig, bidirektional verknüpft und konservativ `not-executed`. | **behoben** | `fam-gqde` liest die Matrix nur. |
| F-04 | Matrix-Validator prüft keine Dateiexistenz, keine Command-Ausführbarkeit und keine doppelte Owner-Symbolik. | **Rest-Risiko** | Validator bei Bedarf in fam-9dmn nachschärfen, ohne geplante Evidence als ausgeführt zu markieren. |
| F-05 | Einige Evidence-Pfade sind live nicht vorhanden. | **nicht ausgeführt** | X-01 bis X-20 bleiben offen, bis die jeweiligen Owner-Beads liefern und ausführen. |
| F-06 | Lokale Participation-Helfer beweisen keine aktiven, serverbestätigten Intervalle. | **Rest-Risiko** | `fam-2j83` muss Revision, Effective At, State und Reconciliation ausführen. |
| F-07 | Cooking-, Shopping-, Recipe- und Inventory-Source-RPCs sowie der generische Projection-Pfad fehlen im aktuellen Baum. | **Release-Blocker** | Source-Beads und `fam-2j83` müssen die äußere Source-Transaktion und den Projection-Subblock liefern. |
| F-08 | Direct Food Entry und der alte MMKV-Streak bleiben alternative Pfade. | **Release-Blocker** | `fam-4w37`, `fam-jouk`, `fam-vuj5` und Lifecycle-Owner müssen die Grenzen schließen. |
| F-09 | Gamification-Entities, Migrationen, Entity-Union, Push, Pull, Realtime und Account-Scope fehlen. | **Release-Blocker** | `fam-fzdc` muss Registry, Account-Runner, Revisionen und Purge liefern. |
| F-10 | RLS, Grants, Views, Projection-Writes, Reset, Delete, Export, Recovery und Zwei-Geräte-Verhalten sind nicht ausgeführt. | **nicht ausgeführt** | pgTAP, lokale DB-, Sync-, Lifecycle- und Fault-Injection-Läufe nach Owner-Bead. |
| F-11 | Die historische Diffstat-Abweichung `5024/474` gegen `5021/475` bleibt ungeklärt. | **Rest-Risiko** | Keine positive Gesamtmanifest-Aussage ohne pfadgenaue historische Quelle. |
| F-12 | Die lokale Vertragsprüfung ist mit dem aktuellen Manifest reproduzierbar grün. | **behoben** | Keine Produktänderung durch diese Review. |

## 9. Offene Runtime-, DB- und Sync-Checks

Diese Checks bleiben offen und dürfen nicht aus dem lokalen Testlauf abgeleitet werden:

- PostgreSQL-Schema laden und deklarative Gamification-Funktionen ausführen.
- pgTAP für fremde Accounts, Admins, Opt-out, Membership-Verlust, Views und Direct-Write-Denial.
- `bun run db:diff`, `bun run db:reset` und `bun run db:types` für spätere Schema-Beads.
- Gamification-Entity-Union, Drizzle-Migration und lokale Spiegel.
- Outbox, Push, Pull, Account-Runner mit `householdIds = []` und Reconciliation.
- Realtime als Pull-/Invalidation-Hinweis.
- Server-Revisionen und Participation Effective At.
- Projection-Fold, `projection_pending`, Job-Producer, Worker, Retry und Idempotenz.
- Zeitversionen, IANA-Domain-Day, Backdating und Future-Day-Grenze.
- Direct Food Entry außerhalb der Whole-Meal-Log-Grenze.
- Alter MMKV-Streak, Migration Decision und sichtbares UI-Gate.
- Reset, Household-Löschung, Account-Löschung, Sign-out, Account-Wechsel und Export.
- Feedback-Marker je Account, Installation und Logical Source Key.
- Zwei Geräte, Reversal, Restoration, Realtime und Wiederholbarkeit.

## 10. Handoff an den Conductor

- Diesen Bericht als unabhängiges Review-Artefakt für `it_a9b2a50a` registrieren.
- Die Hashwerte und den unveränderten Dirty-Tree als Review-Grenze übernehmen.
- `fam-gqde` bleibt alleiniger Release-Gate-Owner und liest die Matrix nur.
- Das lokale GO für fam-9dmn nicht als GO für Gamification-Release oder Runtime-Abnahme verwenden.
- Die Befunde F-07 bis F-10 an die jeweiligen Owner-Beads übergeben.
- Die offene Diffstat-Differenz und die fehlenden Evidence-Pfade im nächsten Manifest erneut prüfen.

**Kurzfazit:** fam-9dmn erfüllt seine enge lokale Vertrags- und Matrix-Aufgabe. Die Implementierung bleibt für eine Gamification-Release-Abnahme blockiert.
