# Independent Review: tasks.md 1.2 — Property 1 (Source-Identität und Operation-Idempotenz)

- Datum: 2026-11-26, ca. 09:39–09:45 CET.
- Reviewer: frische, vom Author getrennte Session (report-only; keine Edits an Produktcode, Tests, tasks.md, Beads, Migrationen, generierten Typen).
- Gegenstand: tasks.md Zeile 1.2 (um Zeile 114) gegen Live-Code in `/Volumes/Programme/github/family_app/fam`.
- HEAD bei Review: `935540dd` (`docs: finalize gamification implementation plan`). Worktree vorbestehend dirty (unzusammenhängende Modified-Dateien, u. a. Inventory/Recipes/Shopping); die vier 1.2-Dateien sind davon nicht betroffen (Hashes unten bytegleich).

## Prüfpunkt 1: Hash-Manifest nachgerechnet

`shasum -a 256` über die vier gelisteten Dateien, frisch in dieser Session:

```
0b3d888e5adbb26dc225c2b93b48cad69d43d2c789b6098bf82d89ae7370ac44  src/features/gamification/domain/source-identity-property.test.ts
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  src/features/gamification/domain/source-contract.ts
70dac3965f5c890a4ae934101c1277366eab4f49da7b2ab471fd5a0b87e7f4a7  src/features/gamification/domain/payload-digest.ts
13c4923d49af2284dcfb0bcff3b651be9eb38bf5f97b339b0df5a8076ba16059  src/features/gamification/domain/index.ts
```

Alle vier Werte sind **bytegleich** mit dem Manifest im Evidence-Report. **GO.**

## Prüfpunkt 2: Frische Läufe (alle in dieser Session ausgeführt)

| Lauf | Ergebnis |
|---|---|
| `bun run test src/features/gamification/domain/source-identity-property.test.ts` | 2/2 PASS (Test 1: 500 ms, Test 2: 606 ms), Exit 0 |
| `bunx biome check src/features/gamification/domain/source-identity-property.test.ts` | Checked 1 file, keine Befunde, Exit 0 |
| `bun run typecheck` (`tsc --noEmit`) | Exit 0, projektweit |
| `git diff --check` | Exit 0 |

Kein `bun test`, kein `bun run test:db`, keine DB-/pgTAP-Läufe (1.2 ist rein TypeScript). **GO.**

## Prüfpunkt 3: Bullet-Mapping gegen Live-Code

Den Property-Test vollständig gelesen (beide `it`-Blöcke, Helfer, Importe) sowie `source-contract.ts` vollständig gegengeprüft.

- **Mindestens 100 Iterationen mit Completion-, Reversal- und Restoration-Operationen:** `ITERATION_COUNT = 100` (Konstante, Zeile 19). Test 1 iteriert `for (const sourceType of GAMIFICATION_SOURCE_TYPES)` × `for (let iteration = 0; iteration < ITERATION_COUNT; ...)` und baut je Iteration `complete` (aus `absent`), `reverse` (aus `active`), `restore` (aus `reversed`) inkl. Retry und Accepted Outcomes. 6 × 100 = 600 Operation-Tripel. Kein `break`, keine Abkürzung; Laufzeiten (~0,5–0,6 s je Test) plausibel für 600 Iterationen. **Erfüllt.**
- **Retries behalten Payload, Completion ID, Logical Source Key und akzeptierte Wirkung:** `retryGamificationOperation(complete, payload)` liefert dasselbe Objekt (`toBe`); Retry-Outcomes `toEqual` den Original-Outcomes; `new Set([...logicalSourceKey])` und `new Set([...sourceCompletionId])` über die drei Outcomes sind einelementig; Payloads `toEqual(payload)` und `Object.isFrozen`. Zusätzlich prüft der Vertrag selbst (`retryGamificationOperation` in source-contract.ts) den Digest erneut. **Erfüllt.**
- **Abweichende Payload mit derselben Operation ID schlägt dauerhaft fehl (wiederholter Wurf):** Test 2 wirft zweimal hintereinander `toThrow('operation_payload_mismatch')` mit derselben Operation und derselben abweichenden Payload; danach akzeptiert `retryGamificationOperation(operation, payload)` die korrekte Payload wieder (`toBe(operation)`). Deckt die Bullet einschließlich des wiederholten Wurfs ab. **Erfüllt.**
- **Alle sechs Source Types, ihre Scope-Grenzen und neue IDs für fachlich neue Vorgänge:** `GAMIFICATION_SOURCE_TYPES` enthält genau die sechs Werte (`cooking_session_completed`, `shopping_run_completed`, `meal_plan_completed`, `inventory_consumed`, `recipe_contributed`, `private_meal_log_saved`); Scope-Matrix: fünf × household, `private_meal_log_saved` × account. Test 2 prüft je Typ: falscher Scope → `invalid_scope` (sowohl über `createLogicalSourceKey` als auch über `createSourceReference`), falscher Owner (`ownerId`-Abweichung) → `invalid_owner`; neuer Completion-Suffix → neue `sourceCompletionId`, neuer `logicalSourceKey`, neue `operationId`. **Erfüllt.**
- **Property-Statement aus tasks.md:** „For all valid source operations, retrying the same operation preserves its payload, Logical Source Key, and accepted state.“ Test 1 belegt genau diese drei Invarianten über alle Retry-Pfade (Payload `toEqual`/frozen, Operation `toBe` → gleicher Logical Source Key, Retry-Outcome `toEqual` → gleicher Accepted State). **Erfüllt.**

**GO** für das Bullet-Mapping.

## Prüfpunkt 4: Alle sechs Source Types durchlaufen, Iterationen nicht abgekürzt

Beide Tests laufen über die live exportierte Konstante `GAMIFICATION_SOURCE_TYPES` (sechs Einträge, verifiziert in `source-contract.ts` Zeilen 25–32) mit `ITERATION_COUNT = 100` und schlichten `for`-Schleifen ohne Early-Exit oder Sampling. Es gibt keine Zufalls- oder Seed-Logik, die Iterationen auslassen könnte; der `idFactory` ist deterministisch, aber vollständig pro Iteration parametrisiert. **GO.**

## Anmerkungen (nicht blockierend)

- „Dauerhaft fehlschlagend“ ist als zweifacher aufeinanderfolgender Wurf derselben abweichenden Payload implementiert, nicht als 100 verschiedene Mismatch-Payloads; das ist eine angemessene Lesart der Bullet und im Evidence-Report korrekt beschrieben.
- Der Worktree ist vorbestehend dirty (viele Modified-Dateien außerhalb des 1.2-Pfads). Die vier 1.2-Dateien sind per Hash bytegleich zum Manifest; die Dirty-Dateien berühren diese Prüfung nicht.
- Test 2 prüft `invalid_owner` nur über `ownerId`-Abweichung (nicht über `ownerType`-Abweichung allein); der Vertrag deckt beide Zweige ab, die Bullet verlangt die Scope-Grenzen — ausreichend für 1.2.

## Urteil

Alle vier Prüfpunkte unabhängig verifiziert: Hash-Manifest bytegleich, vier frische Läufe grün (Test 2/2, Biome sauber, Typecheck Exit 0, `git diff --check` Exit 0), Bullet-Mapping vollständig gegen Live-Code belegt, alle sechs Source Types mit je 100 nicht abgekürzten Iterationen.

VERDICT: GO
