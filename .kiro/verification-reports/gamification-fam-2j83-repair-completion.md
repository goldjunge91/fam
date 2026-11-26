# Gamification fam-2j83 Repair Completion

## 1. Ergebnis

Die fünf Befunde F-01 bis F-05 wurden innerhalb der fam-2j83-Grenze repariert.
Der akzeptierte unabhängige Review blieb unverändert.

Der Nachweis liegt hier:

`/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-repair-completion.md`

Die finale Bewertung gilt nur für die geänderten Command- und Participation-Flächen.
Sie ist keine Freigabe für Local-first, Sync oder Release 1.

## 2. Geänderte Owner-Flächen

| Pfad | Vorher | Nachher |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | Source-Gate prüfte den aktuellen Participation-State. Timezone-Lookup verlangte nur die angegebene Revision. | Source-Gate prüft bestätigte Intervalle. Timezone-Lookup wählt die höchste wirksame Revision. |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | Vorhandene serverautoritative Participation- und Timezone-Mutationen. | Keine Änderung nötig. Die vorhandene Interval- und Revision-Historie wird jetzt durch das Source-Gate verwendet. |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts` | Scope-Matrix fehlte im Command-Validator. IDs nutzten ein allgemeines stabiles String-Format. | Matrix-Prüfung und strikte UUID-Wire-Validierung mit Kleinschreibung vor Digest und Lock-Key. |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts` | Lokaler Helper erzeugte lokale Revisionen aus Client-Transitions. Der aktuelle State bestimmte die Zeitprüfung. | Fold akzeptiert serverbestätigte Revisionen und Interval-Historie. Niedrigere Pulls überschreiben keine höhere Revision. |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | Keine späte Source nach Opt-out und keine Endpunktprüfung. | Späte Source innerhalb `[started_at, ended_at)` und Source nach `ended_at` sind abgedeckt. |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | Keine stale-Timezone-Revision im Source-Command. | Höchste wirksame Revision wird akzeptiert. Eine ältere Revision wird abgelehnt. |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts` | Keine Scope-Matrix- und UUID-Digest-Regression. | Alle sechs gültigen und ungültigen Scope-Kombinationen sowie SQL-kompatible UUID-Digest-Evidence. |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts` | Lokale Client-Transitions wurden als Fold verwendet. | Serverrevisionen, out-of-order Pulls, Historienkonvergenz und Intervallgrenzen sind getestet. |

## 3. Reparierte Befunde

### F-01: Confirmed Participation Interval

Vorher prüfte `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` den aktuellen State mit `state = 'enabled'` und `effective_at <= occurred_at`.

Jetzt prüft die Boundary die passende Interval-Historie:

- `started_at <= occurred_at`.
- `ended_at IS NULL OR occurred_at < ended_at`.
- Personal und Household bleiben getrennte Schlüssel.
- Ein später eintreffender Source innerhalb eines geschlossenen Intervalls bleibt gültig.
- Ein Source nach dem Disable-Ende wird abgelehnt.

Die Regressionen liegen in `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`.
Der Test verwendet eine serverbestätigte Interval-Historie und einen representierbaren Millisekunden-Zeitpunkt.

### F-02: Höchste wirksame Timezone Revision

Vorher suchte die Boundary nur nach der vom Command angegebenen Revision.

Jetzt wählt sie für `occurred_at` die Version mit dem spätesten `effective_at`.
Die Revision dient zusätzlich als Konfliktprüfung.
Eine ältere Revision liefert `gamification_timezone_revision_stale`.
Der erwartete Domain Day wird erst danach berechnet.

Die Regressionen liegen in `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`.
Sie prüfen die Annahme der Revision 2 und die Ablehnung der stale Revision 1.

### F-03: Source-Scope-Matrix vor SQL

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts` verwendet jetzt `GAMIFICATION_SOURCE_SCOPE_MATRIX`.
Der Validator prüft die erwartete Scope-Zuordnung für alle sechs Source Types.

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts` prüft:

- Alle sechs gültigen Source-Scope-Paare.
- Alle sechs vertauschten Scope-Paare.
- Ablehnung vor Command-Ausführung.

### F-04: UUID-Wire-Identity und Digest

Die SQL-Boundary nutzt PostgreSQL-UUID-Parameter.
Der TypeScript-Command-Adapter akzeptiert deshalb nur hyphenierte UUID-Wire-Werte.
Er normalisiert Großschreibung vor Digest, Retry und Lock-Key.

Die Regression prüft:

- Großgeschriebene UUID wird in die SQL-Schreibweise normalisiert.
- `occurredAt` erhält die SQL-kompatible Millisekundenform.
- Der Digest entspricht dem geprüften SQL-JSON-Shape.
- Nicht-UUID-Operation IDs werden vor der Boundary abgelehnt.

Der Digest-Nachweis lautet:

`sha256:2bc418b4694b4a46e2c90ea1515a8a166405d366a590ec81dab1a25a8d251b42`

Die SQL-Validierung wurde nicht abgeschwächt.

### F-05: Serverbestätigter Participation-Fold

`/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts` akzeptiert jetzt explizite `ConfirmedParticipationRevision`-Snapshots.
Der Input enthält State, Revision, Operation ID, Effective At und Interval-Historie.

Der Fold:

- Speichert nur serverbestätigte Revisionen.
- Behält die höchste Revision bei out-of-order Pulls.
- Führt bestätigte Intervalle append-only zusammen.
- Erkennt widersprüchliche Intervalldaten.
- Prüft aktive Participation mit `[startedAt, endedAt)`.
- Erzeugt keine lokale Autorität aus Client-Transitions.

Die Regressionen prüfen Forward- und Reverse-Ankunft derselben Revisionen.
Sie prüfen außerdem Start inklusive und Ende exklusiv.

```mermaid
flowchart LR
  Wire[UUID Wire Command] --> Normalize[Normalize and validate]
  Normalize --> Gate[Confirmed interval and timezone gate]
  Gate --> Outcome[Server source outcome]
  Snapshot[Server participation revision] --> Fold[Local confirmed fold]
  Fold --> Interval[Interval history and [start,end)]
```

## 4. Generator-Provenienz

Die Schema-Datei blieb deklarativ.
Die Migration wurde nicht manuell editiert.

| Command | Exit | Zeit | Ergebnis |
|---|---:|---|---|
| `bun run db:diff` | 0 | `2026-11-24T17:06:48Z` bis `2026-11-24T17:07:10Z` | Keine weiteren Schemaänderungen. Migration stammt aus dem Generator. |
| `bun run db:reset` | 0 | `2026-11-24T17:07:14Z` bis `2026-11-24T17:08:35Z` | Lokale wegwerfbare Supabase-Instanz frisch aufgebaut. |
| `bun run db:types` | 0 | `2026-11-24T17:08:39Z` bis `2026-11-24T17:08:40Z` | Generiert aus dem lokalen Schema. Die Datei meldete nur eine bestehende Formatwarnung. |

Erzeugte Migration:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124165636_declarative_sync.sql`
- SHA-256: `bbf5df9a13b0d325b9d5df2cc3e54614819d2953ee37949643c2d98a2e4d4850`

`/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` wurde nicht von Hand editiert.
Sein SHA-256 blieb gegenüber der Baseline unverändert:

`f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964`

## 5. Testnachweise

| Command | Exit | Zeit | Ergebnis |
|---|---:|---|---|
| `bun run test /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts` | 0 | `2026-11-24T17:05:36Z` bis `2026-11-24T17:06:13Z` | 2 Suites, 15 Tests bestanden. |
| `supabase test db --local /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | 0 | `2026-11-24T17:08:44Z` bis `2026-11-24T17:08:49Z` | 2 Dateien, 72 pgTAP-Tests bestanden. |
| `bunx biome check --no-errors-on-unmatched /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts /Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts` | 0 | `2026-11-24T17:06:33Z` bis `2026-11-24T17:06:34Z` | 4 Owner-Dateien geprüft. |
| `git diff --check` | 0 | `2026-11-24T17:06:33Z` bis `2026-11-24T17:06:34Z` | Keine Whitespace-Fehler in getrackten Änderungen. |

Der Wrapper `bun run test:db <exact paths>` wurde nicht verwendet.
Das Script ignoriert seine Argumente und startet `supabase/tests/*.test.sql`.
Das hätte die verbotene Vollsuite ausgeführt.
Der direkte fokussierte Supabase-Befehl wurde deshalb verwendet.

## 6. Baseline und Schutz fremder Arbeit

Die Baseline entstand vor Source-Änderungen:

- Manifest: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-repair-baseline-manifest.txt`
- Baseline-Zeit: `2026-11-24T16:43:24Z`
- HEAD: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Baseline-Statuszeilen: 152

Der Vergleich entstand nach den Source-, Test- und Berichtänderungen:

- Finales Manifest: `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-repair-final-manifest.txt`
- Entfernte Baseline-Statuszeilen: 0
- Neue Statuszeilen im Vergleich: 8
- Neue Einträge: fünf temporäre Vergleichsdateien, das Vergleichsskript, die generierte Migration, das erforderliche Reparaturprotokoll und das finale Manifest.

Die temporären Vergleichsartefakte wurden von diesem Worker erzeugt.
Keine vorbestehende Datei wurde gelöscht, zurückgesetzt, gestasht oder überschrieben.

Der akzeptierte unabhängige Review blieb unverändert:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-independent-review.md`
- SHA-256 vor und nachher: `34f01be3b668d77ebf5e59537a5b9015f67214be71cc8abc471a5e33f4034d2d`

Es gab keinen Commit, Push, Pull Request, `git reset`, `git clean` oder `git stash`.

## 7. Finaler Hash-Stand

| Datei | SHA-256 |
|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `8216c227c0a9c9224c753c9f9fe4a4f3cdb8106163024e71332ced64416658db` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `4c56e12247ce6ecfe973c7d368655cf408ddf1c46c39c86dacad354c0393666` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts` | `e5f8ae9ec2e0b61b73a3c86c3b3be796e514fe034b48364b5e5bd3212e2c3a2c` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts` | `9095f294aa9fb0e25e4a941b5c869d9cdf8071e0d79d890d70db386e298573da` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts` | `5980ba49ba86752f11f1b4fd653dee3e26fa9f535dc4ebffbb3bce67db3bc55a` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts` | `f46ddc7a199c73963c2ff1d388433df64b5f03dad1e10ed3a102e571faca4f3b` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `ced5631b5cc348588896dda922272229339cea654e7fd943124f2b4606579424` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `e36f8c999173966fc7f60d6ab9ef96565bcb55d0020cb597eeaa4fd585a89ab6` |
| `/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` | `f8f9e9ff9013b8651d84912754d8499c883f6200e2ce478eb6a90639d82fe964` |

## 8. Open gates and ownership boundaries

The following checks remain open or outside this item:

- `bun run typecheck` exited 2 at `2026-11-24T17:01:53Z` to `2026-11-24T17:02:15Z`.
  The remaining errors are in pre-existing Inventory and Shopping paths.
  No fam-2j83 owner error remained after repair.
- `bun run check` exited 1 at `2026-11-24T17:02:19Z`.
  Biome found the pre-existing nested root `/Volumes/Programme/github/family_app/fam/.worktrees/i18n-complete/biome.json`.
  The four changed owner files passed the direct Biome command above.
- The complete test suite was not run.
- Hosted Supabase was not used.
- Local-first SQLite, Outbox, Push, Pull, Realtime, Sync and two-device convergence remain outside fam-2j83.
- Source-specific handlers remain with their source owners.
- Challenge, Lifecycle, Legacy, Reset, Export and Feedback owners remain unchanged.
- The generated database types were not reformatted because the generator owns that file.

The required separate reviewer must inspect this repair before Local-first or Sync dispatch.

## 9. Final scope statement

This repair changes only the fam-2j83 Command and Participation owner paths, focused tests, generated schema migration, baseline manifests, and this completion report.
No second command boundary, command ledger, sync engine, registry, or generated type implementation was added.
