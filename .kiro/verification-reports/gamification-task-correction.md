# Gamification-Beads-Korrektur

Die fünf Besitzlücken sind im Live-Graphen korrigiert. Der Graph behält seine gültige Kette und bleibt ohne Zyklus.

## Auftrag und unveränderter Scope

- Grundlage: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-final-review.md`.
- Weitere Grundlagen: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-task-authoring.md`, `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md` und `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- Es wurden ausschließlich bestehende Beads mit `bd update` geändert.
- Es wurden keine Gamification-Aufgaben erstellt.
- Es wurden keine Duplikate erstellt.
- Requirements, Design, Produktcode, Schema-Dateien, Migrationen und Tests blieben unverändert.
- Es gab keinen Commit, Push oder Pull Request.
- Fremde Aufgaben und bestehende Worktree-Änderungen blieben unangetastet.

## Vorher/Nachher-Besitz

### 1. Allgemeines Backend und Command-Ledger

**Vorher:**

- `fam-huka` nannte `gamification_command_results`, `gamification_source_operations` und `gamification_projection_jobs` als eigene Tabellen.
- `fam-2j83` nannte dieselben Tabellenlogiken sowie Digest, Locks, Savepoint, `projection_pending`, Reconciliation und die generische Boundary.
- Die Done-Bedingung von `fam-2j83` verlangte zusätzlich Tests für alle späteren Command-Varianten.

**Nachher:**

- `fam-huka` besitzt ausschließlich allgemeine Gamification-Tabellen, Safe-Pull-Flächen, versionierte Seeds, RLS und Privileges.
- `fam-huka` besitzt weder die drei Command-Ledger-Tabellen noch deren Boundary, Digest, Locks, Savepoint, `projection_pending`, Reconciliation oder Handler.
- `fam-2j83` ist alleiniger Besitzer von:
  - `gamification_command_results`
  - `gamification_source_operations`
  - `gamification_projection_jobs`
  - Idempotenz und normalisiertem Payload-Digest
  - `operation_payload_mismatch`
  - Advisory-Locks
  - Source-/Participation-Revisionen
  - gespeicherten Retry-Antworten
  - Savepoint-/Subblock-Grenze
  - `projection_pending`
  - Reconciliation aus gespeicherten Ergebnissen
  - generischer `apply_gamification_command`-Boundary
- Die Done-Bedingung von `fam-2j83` ist auf generische Boundary, Participation und IANA-Timezone-Versionen begrenzt.
- `fam-7n4e` besitzt Challenge-Handler, Payload-Validierung und deren Boundary-Nachweise.
- `fam-ghw2` besitzt Lifecycle-, Legacy- und Reset-Handler sowie deren Boundary-Nachweise.
- `fam-hrci`, `fam-mxzm`, `fam-6vov`, `fam-xdyu`, `fam-evls` und `fam-4w37` besitzen jeweils ihren Source-Handler, Source-RPC, Payload-Validierung, Source-Tests und eigene Boundary-Nachweise.

### 2. Vertragsmatrix und Release-Gate

**Vorher:** `fam-9dmn` und `fam-gqde` nannten beide `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/acceptance-matrix.ts`.

**Nachher:**

- `fam-9dmn` bleibt alleiniger Besitzer der Vertrags- und Abnahme-Matrix sowie ihrer Tests.
- `fam-gqde` besitzt ausschließlich:
  - `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-gate.md`
  - `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-release-evidence-index.md`
- `fam-gqde` liest die Matrix, ändert sie aber nicht.

### 3. Eindeutige Cooking- und Recipe-Schemaflächen

**Vorher:** `fam-hrci` und `fam-evls` nannten beide `/Volumes/Programme/github/family_app/fam/supabase/schemas/11_recipes.sql` als mögliche Besitzfläche.

**Nachher:**

- `fam-hrci` besitzt ausschließlich `/Volumes/Programme/github/family_app/fam/supabase/schemas/34_gamification_cooking.sql` für Cooking-Evidence und `complete_cooking_session`.
- `fam-evls` besitzt ausschließlich `/Volumes/Programme/github/family_app/fam/supabase/schemas/35_gamification_recipe.sql` für Recipe-Publication-Evidence und `publish_recipe`.
- Beide Aufgaben dürfen die bestehende Rezeptdomäne fachlich referenzieren.
- Keine der beiden Aufgaben besitzt die gemeinsame Rezept-Schemafläche.

### 4. Gemeinsame Source-Registry

**Vorher:** `fam-fzdc` besaß die gemeinsamen DB-/Sync-Dateien. Die sechs Source-Aufgaben besaßen ihre lokalen Source-Flächen. Der Übergabepunkt für Registry, Dispatcher, Pull/Push, Realtime und Query-Keys war nicht ausdrücklich abgenommen.

**Nachher:**

- `fam-fzdc` besitzt ausdrücklich die gemeinsame Source-Registry-Integration in:
  - `/Volumes/Programme/github/family_app/fam/src/lib/db/schemas/index.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/db/types.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/db/entities.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/db/outbox.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/sync/push.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/sync/pull.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/sync/mirror-write.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/sync/remote-sync-engine.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/sync/sync-runner.ts`
  - `/Volumes/Programme/github/family_app/fam/src/lib/sync/realtime.ts`
- Die Integrationsübergabe umfasst sechs Source-Entities:
  - `cooking_session_completed`
  - `shopping_run_completed`
  - `meal_plan_completed`
  - `inventory_consumed`
  - `recipe_contributed`
  - `private_meal_log_saved`
- Für jede Entity nimmt `fam-fzdc` Scope, technische ID, Remote-/lokale Relation, Revision, Cursor, Outbox-Dispatcher, Pull-/Push-Zuordnung, Realtime-Entscheidung und Query-Key-Registrierung ab.
- Die sechs Source-Aufgaben bleiben Besitzer ihrer Source-Domain, Evidence, RPC-Payload-Validierung und Source-Tests.
- Die sechs Source-Aufgaben ändern die gemeinsame Registry nicht.

## Geänderte Beads

Diese 13 bestehenden Beads wurden mit `bd update` geändert:

- `fam-huka`
- `fam-2j83`
- `fam-fzdc`
- `fam-hrci`
- `fam-evls`
- `fam-7n4e`
- `fam-ghw2`
- `fam-gqde`
- `fam-9dmn`
- `fam-mxzm`
- `fam-6vov`
- `fam-xdyu`
- `fam-4w37`

Es wurden keine Dependency-Felder geändert. Die bestehende gültige Kette bleibt erhalten.

## Live-Prüfung

- `bd show fam-huka fam-2j83 fam-fzdc fam-hrci fam-evls fam-7n4e fam-ghw2 fam-gqde fam-9dmn --json --brief-deps` bestätigt die neuen Beschreibungen, Abnahmen und Notizen.
- Alle 16 Gamification-Aufgaben stehen live auf `open`.
- `bd dep cycles --json` liefert `[]`.
- Die 20 bestehenden `blocks`-Kanten bleiben erhalten.
- `bd ready --label gamification --json` gibt ausschließlich `fam-9dmn` frei.
- `bd blocked --label gamification --json` zeigt die erwarteten 15 abhängigen Gamification-Aufgaben.
- Die Kette bleibt fachlich geordnet: Vertrag, allgemeines Backend, generische Boundary, gemeinsame Registry, Source-Flächen, Projektionen, Challenges, Lifecycle, Mock, UI und Release-Gate.

## Lint und geparkte Hinweise

`bd lint` beendet sich mit Status 1. Es meldet genau 15 alte Fremdaufgaben ohne `## Acceptance Criteria`:

- `fam-z1e8.7`
- `fam-z1e8.5`
- `fam-z1e8.4`
- `fam-z1e8`
- `fam-vfoq`
- `fam-re3.2`
- `fam-a1mu`
- `fam-2p4t`
- `fam-a7ex`
- `fam-okqk`
- `fam-c9zj`
- `fam-ojg5`
- `fam-cscp`
- `fam-md3l`
- `fam-bfit`

Keine der 16 Gamification-Aufgaben erscheint in der Lint-Warnliste. Die Warnungen bleiben außerhalb dieses Ziels geparkt.

Weitere geparkte Hinweise aus dem Live-Review:

1. `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/tasks.md` enthält weiterhin den älteren 19-Schritte-Plan. Die Live-Beads sind die maßgebliche Aufgabenquelle.
2. Die Kette serialisiert Lifecycle nach Challenges. Das verlängert den Ablauf, erzeugt aber keinen ungültigen Start.
3. Konkrete Feedbackdarstellung und Animation bleiben laut freigegebenem Design offen.
4. Challenge-Inhalte außerhalb der drei freigegebenen Definitionen bleiben eine spätere Produktentscheidung.
5. Die exakten Generatorbefehle `bun run db:diff`, `bun run db:reset` und `bun run db:types` stehen nicht in jeder Done-Bedingung. Der bestehende Prüfpfad bleibt erhalten.
6. Es wurden keine Tests gestartet. Diese Runde korrigiert ausschließlich Beads-Besitz und Abnahmen.

## Ergebnis

Die fünf live geprüften Besitzlücken sind geschlossen. Die Command-Ledger-Grenze, die Handler-Grenze, die Matrixgrenze, die beiden konkreten SQL-Flächen und die Source-Registry-Übergabe sind jetzt unabhängig prüfbar.
