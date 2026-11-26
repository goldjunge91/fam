# Task-1.1-Evidence: Source Types, Logical Source Keys und Operationen als TypeScript-Vertrag

Der Task-1.1-Vertrag ist vollständig implementiert und durch frische fokussierte Läufe belegt.
Als Gate-Voraussetzung wurde der projektweite Typecheck repariert (14 Fehler in 8 fremden Zeilen-Dateien).

## Auftrag und Grenzen

- Leaf: tasks.md 1.1, Source Types, Logical Source Keys und Operationen als TypeScript-Vertrag.
- Datum: 2026-11-26, etwa 08:50-09:20 CET.
- Ausführung: Conductor-Session selbst (User-Order „beginne alleine mit der implementierung", keine Subagents).
- 1.1-eigene Dateien: `src/features/gamification/domain/source-contract.ts`, `payload-digest.ts`, `index.ts`, `source-contract.test.ts`. Keine davon musste geändert werden.
- Gate-Reparatur (fremde Zeilen-Dateien): 8 Dateien aus den Zeilen 3.x, 4.x, 5.x, 6.x, 7.x und Sync. Nur Typ- und Fixture-Ausrichtung, keine Verhaltensänderung.
- Kein Schema-, Migrations-, Typ-Generierungs-, Bead- oder tasks.md-Edit.
- Der Checkbox-Flip von 1.1 und das Independent Review bleiben dem Conductor-Prozess.

## Ausgangslage

| Prüfung | Wert |
|---|---|
| `HEAD` | `935540dd24387a0ab5abcdbd293ddddd428f0f76` |
| Worktree | vorbestehend umfangreich dirty (gesamte Gamification-Implementierung uncommittet), nicht bereinigt |
| tasks.md | `MM` vorbestehend, 1.1 bleibt `- [ ]` bis zum Conductor-Flip |
| `git diff --check` | Exit 0 |

## Gate-Voraussetzung: projektweiter Typecheck war rot

Die 1.1-Zeile nennt „Fokussierter Domain-Test, Typecheck und Biome" als Verifikation. `bun run typecheck` (`tsc --noEmit`) schlug mit 14 Fehlern in 8 Dateien fehl. Kein Fehler lag in der 1.1-eigenen Oberfläche. Die Fehler waren dokumentierte Altstände (vgl. `gamification-fam-xdyu-inventory-consume-completion.md`: „missing action/currentState ... missing Consume fields").

### Reparierte Stellen

| Datei | Fehler | Reparatur |
|---|---|---|
| `src/features/calorie-tracking/domain/meal-log.ts` (2x, TS2367) | Vergleich `SourceCompletionId === OperationId` ohne Overlap | Brand-sicherer String-Vergleich `(mealLogId as string) === (operationId as string)` an beiden Guard-Stellen |
| `src/features/shopping-list/hooks/use-complete-shopping-run.ts` (TS2345) | Transfer-in-Ledger-Literal ohne `consume_action`, `consume_operation_id` | Beide Felder als `null` ergänzt (reason ist `null`, DB-CHECK erlaubt null/null) |
| `src/features/inventory/domain/consume-contract.ts` (TS2345) | `InventoryConsumeEvidenceInput.operationId` ließ `null` nicht zu, obwohl reale Transaktionszeilen `operation_id = null` tragen und die Laufzeit das seit jeher toleriert | `operationId: string \| null` geweitet; `requireId` akzeptiert `string \| null \| undefined` (wirft weiterhin auf Nicht-String); Null-sicherer Zugriff `operationId?.trim()` |
| `src/features/shopping-list/domain-logik/shopping-run.test.ts` (TS2345) | Duplicate-IDs-Aufruf ohne `action`, `currentState` | `action: 'complete', currentState: 'absent'` ergänzt |
| `src/features/meal-planner/use-meal-plans.test.tsx` (TS7022/7024) | Mock referenziert sich selbst im Initializer, implizites `any` | Annotation `: jest.Mock`; danach `biome check --write` (nur Umbruch) |
| `src/features/recipes/domain/recipe-publication.test.ts` (TS2322) | `string` nicht zuweisbar zu gebrandeter `SourceCompletionId` | `assertSourceCompletionId('digest-publication')` wie beim benachbarten `assertOperationId` |
| `src/lib/sync/inventory-move.integration.test.ts` (4x TS2322) | Zwei Move-Fixtures ohne Consume-Felder | `consume_action: null, consume_operation_id: null` im Helper und im Konstanten-Literal |
| `src/lib/sync/inventory-quantity.test.ts` (2x TS2322) | Zwei Move-Leg-Fixtures ohne Consume-Felder | dieselben zwei Null-Felder |

### Vierstufige Prüfung

1. Reparatur: siehe Tabelle.
2. Test: `bun run typecheck` Exit 2 -> Exit 0 (0 Fehler). Zusätzlich 9 betroffene Verhaltens-Suites: 133/133 Tests grün.
3. Rückbau: Der rote Zustand ist dokumentiert (`.kiro/work/task-1-1/typecheck.log`, 14 Fehler, Exit 2). Für Typfehler ist `tsc` selbst der Detektor: ohne Reparatur rot, mit Reparatur grün.
4. Wiedereinbau: entfällt (die Reparatur wurde nicht zurückgebaut; Rot-Nachweis liegt als Log vor).

Die `meal-log.ts`-Guard-Laufzeit (unterschiedliche IDs) ist bereits durch `meal-log.test.ts` Assertions abgesichert („müssen verschieden sein", Zeilen 35, 83, 90, 97) und blieb grün.

## Verifizierte Akzeptanz (Task-1.1-Bullets)

| Task-1.1-Anforderung | Evidence | Beleg |
|---|---|---|
| Sechs erlaubte `GamificationSourceType`-Werte und Scope-Matrix | `GAMIFICATION_SOURCE_TYPES`, `GAMIFICATION_SOURCE_SCOPE_MATRIX` (5x household, 1x account) | Test „declares exactly the six allowed source types and their scopes" |
| `complete`, `reverse`, `restore` als einzige Source-Aktionen | `GAMIFICATION_SOURCE_ACTIONS` | Test „accepts only complete, reverse, and restore in the defined state order" |
| `GamificationOperation`, `AcceptedOutcome`, Participation-Referenzen, Payload-Digest | `createGamificationOperation`, `createAcceptedOutcome`, `validateParticipationReference(s)`, `createPayloadDigest` | Tests „creates an operation ...", „creates accepted outcomes ...", „validates timestamps, participation references, and projectable outcomes" |
| Logical Source Keys aus Scope, Scope-ID, Source Type, Completion ID | `createLogicalSourceKey` -> `<scope>:<scopeId>:<type>:<completionId>` | Test „builds a stable logical source key from the four identity parts" |
| Validierung von Scope, Owner, Source Type, IDs, Zeitstempel, Gegenwege | `createSourceReference`, `assert*`-Familie, `assertAllowedSourceAction` (absent->complete, active->reverse, reversed->restore) | Tests „validates every source scope and owner ...", „accepts only ... in the defined state order" |
| Operation IDs vor dem ersten lokalen Versuch; Payloads bei Retries unverändert | `createOperationId` als erster Schritt in `createGamificationOperation`; Payload geklont + eingefroren; `retryGamificationOperation` mit Digest-Gleichheit | Test „creates an operation before the local attempt and keeps retry payloads immutable" (inkl. `operation_payload_mismatch`) |
| Ausgeschlossene Quellen und falsche Scope-Kombinationen vor jeder Projektion ablehnen | `assertProjectableOutcome` revalidiert Source Type, Scope, Owner und Logical Source Key | Test wirft `unsupported_source_type` (`weight_entry_saved`, `workout_completed`), `invalid_scope`, `invalid_owner`, `invalid_logical_source_key` |
| Akzeptanzsatz: stabile IDs, eindeutiger Logical Source Key, prüfbare Aktion je gültigem Vertrag | gebrandete ID-Typen, deterministischer Key, Zustandsmaschine | alle sieben Tests der Suite |

## Verifikation (frische Läufe, 2026-11-26)

| Lauf | Ergebnis |
|---|---|
| `bun run test src/features/gamification/domain/source-contract.test.ts` | 7/7 PASS, Exit 0 |
| `bun run typecheck` | Exit 0, 0 Fehler (zuvor 14) |
| `bun run test` (9 reparaturbetroffene Suites) | 133/133 PASS, Exit 0 |
| `bun run test src/features/meal-planner/use-meal-plans.test.tsx` (nach Format) | PASS, Exit 0 |
| `bunx biome check` (12 Dateien: 9 reparierte + 4 eigene, `index.ts` doppelt gezählt entfällt) | Checked 12 files, 0 Fehler |
| `git diff --check` | Exit 0 |
| Keine direkte Ableitung in XP oder Streak-Code | Grep über `src/features/gamification/domain/`: Treffer nur Pfade in `acceptance-matrix.ts` (Planungsdaten) und der Registry-Bezeichner `personal_streak` in `contracts.ts`. Kein Import, kein Fold, keine XP-/Streak-Berechnung im Vertrag. Das Legacy `src/features/gamification/streak.ts` liest den lokalen Gerätespeicher und ist vom Vertrag unabhängig. |

## Hash-Manifest (SHA-256)

### 1.1-eigene Dateien (unverändert)

```
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  src/features/gamification/domain/source-contract.ts
c22c5ed48ab3ab36b5d0466debc82456d9af79ec5f0d206eeaea5181814b8635  src/features/gamification/domain/source-contract.test.ts
70dac3965f5c890a4ae934101c1277366eab4f49da7b2ab471fd5a0b87e7f4a7  src/features/gamification/domain/payload-digest.ts
13c4923d49af2284dcfb0bcff3b651be9eb38bf5f97b339b0df5a8076ba16059  src/features/gamification/domain/index.ts
```

### Gate-Reparatur (fremde Zeilen-Dateien, Stand nach Reparatur)

```
93a1633eb2b77f017bb30ca8e70fc097a0db84c5d21e4a509af250183c373060  src/features/calorie-tracking/domain/meal-log.ts
3ca8bfcf366c08436d42c4f57dce2e4bac39e6f5567187c0d93f464030ef12f4  src/features/shopping-list/hooks/use-complete-shopping-run.ts
b1704274d1d09c67a39c7cadfc907a6cc10ee27ff9b486c07a2865f53edb45cd  src/features/inventory/domain/consume-contract.ts
97936b55fb63ab1e98b8af35dce837a56a2e344e3fd2914a73510b38c13e3fdb  src/features/shopping-list/domain-logik/shopping-run.test.ts
e82f5ba051e9c939eaa65b17243b52ad0789017341296125ba29cf922eed3002  src/features/meal-planner/use-meal-plans.test.tsx
299de73ff1ccdfdd5f119a6bdc74496911319ac3d5f82875181a93217a9b10fd  src/features/recipes/domain/recipe-publication.test.ts
25305f358f10ba1dab137ffbc56ccef2849493139816b3c4e133beddf3c42b5f  src/lib/sync/inventory-move.integration.test.ts
6888ca25f694b2f2a309c65400575e9d39c406d2958962d598efcfa13d1a9cfd  src/lib/sync/inventory-quantity.test.ts
```

## Offene Punkte

- Task 1.2 (Property 1, >= 100 Iterationen) liegt als Datei vor (`source-identity-property.test.ts`), ist aber eine eigene tasks.md-Zeile und wird separat belegt.
- Die Property-Tests 1.2 setzen auf diesem Vertrag auf; der Checkbox-Flip von 1.1 folgt dem Independent Review.
- Die reparierten Fremddateien werden in ihren eigenen Zeilen (3.x, 4.x, 5.x, 6.x, 7.x, 12.x Sync) erneut verifiziert.
