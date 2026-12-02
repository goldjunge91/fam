# Task-1.2-Evidence: Property 1 — Source-Identität und Operation-Idempotenz

Der Property-Test für Task 1.2 ist vorhanden, vollständig und frisch grün.
Alle vier 1.2-Anforderungen sind mit mindestens 100 Iterationen je Source Type belegt.

## Auftrag und Grenzen

- Leaf: tasks.md 1.2, Property 1 als reiner Domain-Test.
- Datum: 2026-11-26, etwa 09:25-09:35 CET.
- Ausführung: Conductor-Session selbst (solo); das Independent Review folgt als eigener Agent.
- 1.2-eigene Datei: src/features/gamification/domain/source-identity-property.test.ts. Unverändert, keine Lücke gefunden.
- Geprüfter Vertrag (Input aus accepted 1.1): source-contract.ts, payload-digest.ts, index.ts — Hashes bytegleich zum 1.1-Manifest.
- Kein Schema-, Migrations-, Typ-, Bead- oder tasks.md-Edit.
- Der Checkbox-Flip von 1.2 folgt dem Independent Review.

## Ausgangslage

- HEAD 935540dd; Worktree vorbestehend dirty; tasks.md 1.2 bleibt - [ ] bis zum Flip.
- git diff --check Exit 0 (Stand 1.1-Leaf).

## Verifizierte Akzeptanz (Task-1.2-Bullets)

| Task-1.2-Anforderung | Evidence | Beleg |
|---|---|---|
| Mindestens 100 Iterationen mit gültigen Completion-, Reversal- und Restoration-Operationen | ITERATION_COUNT = 100; Schleife über alle sechs GAMIFICATION_SOURCE_TYPES; je Iteration complete, reverse, restore | Test 1: 6 x 100 Operation-Tripel |
| Retries behalten Payload, Completion ID, Logical Source Key und akzeptierte Wirkung | retryGamificationOperation liefert dasselbe Objekt (toBe); Retry-Outcomes gleich den Originalen (toEqual); Key- und Completion-ID-Mengen bleiben einelementig | Test 1 Assertions |
| Abweichende Payload mit derselben Operation ID schlägt dauerhaft fehl | zweifaches toThrow('operation_payload_mismatch') hintereinander; danach akzeptiert die korrekte Payload wieder denselben Vorgang | Test 2 Assertions |
| Alle sechs Source Types, ihre Scope-Grenzen und neue IDs für fachlich neue Vorgänge | je Typ falscher Scope -> invalid_scope; falscher Owner -> invalid_owner; neue Completion-ID -> neue Completion-ID, neuer Logical Source Key, neue Operation ID | Test 2 Assertions |
| Property: Retry bewahrt Payload, Logical Source Key und Accepted State | Property-Statement in tasks.md | Test 1 Gesamtbehauptung |

## Verifikation (frische Läufe, 2026-11-26)

| Lauf | Ergebnis |
|---|---|
| bun run test src/features/gamification/domain/source-identity-property.test.ts | 2/2 PASS, Exit 0 |
| bunx biome check src/features/gamification/domain/source-identity-property.test.ts | Checked 1 file, 0 Fehler |
| bun run typecheck | projektweit Exit 0 (Stand 1.1-Leaf; seither nur Markdown-Edits) |
| git diff --check | Exit 0 |

## Hash-Manifest (SHA-256)

```
0b3d888e5adbb26dc225c2b93b48cad69d43d2c789b6098bf82d89ae7370ac44  src/features/gamification/domain/source-identity-property.test.ts
01df322b345bee9295f66a8049104322e1aa79e40f812a1839e760322825f1ef  src/features/gamification/domain/source-contract.ts
70dac3965f5c890a4ae934101c1277366eab4f49da7b2ab471fd5a0b87e7f4a7  src/features/gamification/domain/payload-digest.ts
13c4923d49af2284dcfb0bcff3b651be9eb38bf5f97b339b0df5a8076ba16059  src/features/gamification/domain/index.ts
```

Die drei Vertrags-Hashes sind bytegleich zum 1.1-Manifest (unverändert seit 1.1-Akzeptanz).

## Offene Punkte

- Der Checkbox-Flip von 1.2 folgt dem Independent Review.
- Die Verifikationszeile in tasks.md nennt den Platzhalter "bun run test not-executed/open"; ausgelegt und ausgeführt als fokussierter Lauf dieser Datei mit 100 Iterationen.
- Dieser Bericht wurde per Shell-Heredoc geschrieben, weil das File-Write-Tool in dieser Session wiederholt den content-Parameter verlor (sechs Fehlversuche dokumentiert).
