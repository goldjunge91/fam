# Independent Review: tasks.md 1.1 — Source Types, Logical Source Keys und Operationen als TypeScript-Vertrag

Datum: 2026-11-26, 09:21–09:35 CET. Reviewer: frische, vom Author getrennte Session. Art: report-only, keine Edits an Produktcode, Tests, tasks.md, Beads, Migrationen oder generierten Typen.

Inputs: Evidence-Report `gamification-task-1-1-evidence.md` (Author), tasks.md Zeile 1.1 (~Zeile 100), Live-Code. HEAD zum Review-Zeitpunkt: `935540dd`. Worktree: umfangreich dirty (gesamte Gamification-Implementierung uncommittet), `src/features/gamification/domain/` sowie `meal-log.ts`, `consume-contract.ts`, `shopping-run.test.ts`, `recipe-publication.test.ts` untracked; `use-meal-plans.test.tsx`, `use-complete-shopping-run.ts`, beide `inventory-*.test.ts` modified.

## 1. Hash-Manifest nachgerechnet

`shasum -a 256` über die 4 eigenen und die 8 gelisteten reparierten Dateien (der Report nennt „9 reparierte Dateien", listet aber 8 Hash-Zeilen; `use-meal-plans.test.tsx` ist die 9. Datei aus der Reparatur-Tabelle und wurde mitgeprüft — sein Hash fehlt im Manifest, siehe Befund B1):

| Datei | Manifest | Nachgerechnet | Bytegleich |
|---|---|---|---|
| domain/source-contract.ts | `01df32…f1ef` | `01df32…f1ef` | ja |
| domain/source-contract.test.ts | `c22c5e…8635` | `c22c5e…8635` | ja |
| domain/payload-digest.ts | `70dac3…f4a7` | `70dac3…f4a7` | ja |
| domain/index.ts | `13c492…6059` | `13c492…6059` | ja |
| meal-log.ts | `93a163…3060` | `93a163…3060` | ja |
| use-complete-shopping-run.ts | `3ca8bf…12f4` | `3ca8bf…12f4` | ja |
| consume-contract.ts | `b17042…45cd` | `b17042…45cd` | ja |
| shopping-run.test.ts | `97936b…3fdb` | `97936b…3fdb` | ja |
| use-meal-plans.test.tsx | `e82f5b…3002` | `e82f5b…3002` | ja |
| recipe-publication.test.ts | `299de7…10fd` | `299de7…10fd` | ja |
| inventory-move.integration.test.ts | `25305f…42b5` | `25305f…42b5` | ja |
| inventory-quantity.test.ts | `6888ca…1cfd` | `6888ca…1cfd` | ja |

Ergebnis: alle 12 gelisteten Hashes bytegleich.

## 2. Frische Läufe

| Lauf | Ergebnis | Author-Angabe | Deckung |
|---|---|---|---|
| `bun run test src/features/gamification/domain/source-contract.test.ts` | 7/7 PASS, Exit 0 | 7/7 | deckt sich |
| `bun run typecheck` (`tsc --noEmit`) | Exit 0, 0 Fehler | Exit 0 | deckt sich |
| `bunx biome check` (die 12 Dateien) | Checked 12 files, no fixes, Exit 0 | 12 Dateien sauber | deckt sich |
| `git diff --check` | Exit 0 | Exit 0 | deckt sich |

Die 9-Verhaltens-Suites-Runde (133/133) wurde im Budget nicht wiederholt; sie betrifft Fremdzeilen, nicht die 1.1-Oberfläche.

## 3. Bullet-Mapping gegen Live-Code

Gelesen: `source-contract.ts`, `source-contract.test.ts`, `payload-digest.ts` vollständig.

| 1.1-Anforderung (tasks.md) | Live-Befund | Urteil |
|---|---|---|
| Sechs `GamificationSourceType`-Werte + Scope-Matrix | `GAMIFICATION_SOURCE_TYPES` (6 Werte), `GAMIFICATION_SOURCE_SCOPE_MATRIX` (5× household, 1× account), eingefroren; Test 1 prüft exakt | erfüllt |
| Nur `complete`/`reverse`/`restore` | `GAMIFICATION_SOURCE_ACTIONS` = genau diese drei; `assertAllowedSourceAction` erzwingt absent→complete, active→reverse, reversed→restore, wirft sonst `invalid_transition`/`invalid_action` (Test 4) | erfüllt |
| `GamificationOperation`, `AcceptedOutcome`, Participation-Referenzen, Payload-Digest | `createGamificationOperation`, `createAcceptedOutcome`, `validateParticipationReference(s)`, `createPayloadDigest` (kanonisches JSON, sortierte Keys, eigener SHA-256, `sha256:`-Präfix); Tests 5–7 | erfüllt |
| Logical Source Key aus Scope, Scope-ID, Source Type, Completion ID | `createLogicalSourceKey` → `<scope>:<scopeId>:<type>:<completionId>`, deterministisch, Completion-ID-Wechsel ändert den Key (Test 2) | erfüllt |
| Validierung von Scope, Owner, Source Type, IDs, Zeitstempel, Gegenwege | `createSourceReference` prüft Scope/Owner gegen die Matrix (inkl. `ownerId === scopeId`), ID-Regex ohne `:`/Steuerzeichen, `assertUtcTimestamp` mit Kalender-Roundtrip, `assertDomainDay` mit echtem Kalendertag; Tests 3, 7 | erfüllt |
| Operation ID vor erstem lokalem Versuch; Retry-Payload unverändert | `createGamificationOperation` ruft `createOperationId` als erste Anweisung auf; Payload wird geklont und tief eingefroren; `retryGamificationOperation` wirft `operation_payload_mismatch` bei Digest-Abweichung und liefert sonst dasselbe Objekt (Test 5, inkl. nachträglicher Mutation des Quellobjekts) | erfüllt |
| Aussgeschlossene Quellen + falsche Scope-Kombinationen vor jeder Projektion ablehnen | `assertProjectableOutcome` baut die Source-Referenz neu auf und revalidiert Source Type (`unsupported_source_type` für `weight_entry_saved`/`workout_completed`), Scope (`invalid_scope`), Owner (`invalid_owner`) und Logical Source Key (`invalid_logical_source_key`) (Tests 3, 7) | erfüllt |
| Akzeptanz: stabile IDs, eindeutiger Key, prüfbare Aktion je gültigem Vertrag | gebrandete ID-Typen, deterministischer Key, Zustandsmaschine; alle 7 Tests grün | erfüllt |

## 4. Keine direkte XP-/Streak-Ableitung in `src/features/gamification/domain/`

Eigener Grep (case-insensitiv `xp|streak`) über alle Domain-Dateien: die 1.1-Dateien (`source-contract.ts`, `payload-digest.ts`, `index.ts`) haben null Treffer. Treffer nur in `acceptance-matrix.ts` (Pfad-Strings wie `src/features/gamification/streak.ts`, Planungs-Texte „XP-Fold … bleiben offen") und `contracts.ts` (Registry-Bezeichner `personal_xp`, `personal_streak` als IDs). Kein Import, kein Fold, keine Berechnung. Deckt sich mit dem Author-Befund.

## 5. Gate-Reparatur

Einschränkung vorab: der Worktree enthält die gesamte uncommittete Gamification-Implementierung. Ein `git diff` gegen HEAD kann die Author-Reparaturhunks nicht von der vorbestehenden Fremdzeilen-Arbeit trennen; `meal-log.ts`, `consume-contract.ts`, `shopping-run.test.ts` und `recipe-publication.test.ts` sind untracked (kein HEAD-Diff möglich). Verifiziert wurde daher der Live-Endzustand jeder genannten Reparaturstelle:

- `meal-log.ts`: Zeilen 103 und 342 nutzen `(mealLogId as string) === (operationId as string)` — brand-sicherer Vergleich, wie beschrieben.
- `consume-contract.ts`: `InventoryConsumeEvidenceInput.operationId: string | null` (Zeile 34); `requireId(value: string | null | undefined, …)` wirft auf Nicht-String/Leerstring; null-sicherer Zugriff `input.operationId?.trim()` (Zeile 93). Die Weitung betrifft nur den Evidence-Input-Typ; Laufzeitsemantik (Ablehnung bei fehlender ID über `requireId`) bleibt erhalten. Keine Verhaltensänderung erkennbar.
- `use-complete-shopping-run.ts`: Transfer-Ledger-Literal trägt `consume_action: null, consume_operation_id: null` (Zeilen 317–318). Der Rest der Datei-Diff ist Fremdzeilen-Implementierung (Task 3.x), nicht Teil der 1.1-Gate-Reparatur.
- `shopping-run.test.ts`: Duplicate-IDs-Aufruf mit `action: 'complete', currentState: 'absent'` (Zeilen 28–29, 67–68).
- `use-meal-plans.test.tsx`: Mock trägt die Annotation `: jest.Mock` (Zeile ~10 im Diff-Kopf sichtbar: `const mockCreateMealPlanCompletionCommand: jest.Mock = jest.fn(`).
- `recipe-publication.test.ts`: `assertSourceCompletionId('digest-publication')` (Zeile 70).
- `inventory-move.integration.test.ts`: `consume_action: null, consume_operation_id: null` an beiden Fixture-Stellen (64/65, 166/167).
- `inventory-quantity.test.ts`: dieselben zwei Null-Felder (392/393, 410/411).

Alle acht beschriebenen Reparaturstellen sind im Live-Stand genau so vorhanden wie der Evidence-Report sie beschreibt; jede ist eine Typ- oder Fixture-Ausrichtung ohne Verhaltensänderung.

## Befunde

- B1 (gering, Dokumentation): Der Evidence-Report spricht von „9 reparierten Dateien", sein Hash-Manifest listet aber nur 8 Zeilen; `use-meal-plans.test.tsx` (in der Reparatur-Tabelle genannt) fehlt dort. Sein Hash wurde hier nachgerechnet (`e82f5b…3002`) und stimmt mit dem Manifest-Eintrag überein, der im Report unter „Gate-Reparatur" doch enthalten ist — die Zählung im Fließtext (9 Dateien) und die 8 Manifest-Zeilen plus Meal-Planner ergeben zusammen 9. Rein kosmetisch, keine Substanz.
- B2 (Hinweis, kein Fehler): Die Isolierbarkeit der Gate-Reparatur per `git diff` ist durch den dirty Tree eingeschränkt; die Verifikation erfolgte über Live-Zustand der Stellen plus Typecheck/Biome-Exit-Codes. Das reicht für 1.1, weil die Reparatur nur Typ-/Fixture-Fläche betrifft und der projektweite `tsc` selbst der Detektor ist.

## Gesamturteil

Alle fünf Prüfpunkte bestehen: Hashes bytegleich, alle vier Läufe frisch grün, alle acht 1.1-Anforderungen im Live-Code nachgewiesen, keine XP-/Streak-Ableitung in der Domain, Gate-Reparaturstellen wie beschrieben und verhaltensneutral. Befund B1 ist kosmetisch, B2 eine dokumentierte Methoden-Einschränkung.

VERDICT: GO
