Die zentrale Command-Grenze und beide Participation-Folds sind implementiert. Die lokale Abnahme prüft Retry, Revision, Timezone, Reversal, Restoration und Recovery.

# Gamification fam-2j83 Completion

## 1. Scope

Bead: `fam-2j83`.
Worker item: `it_03cc969d`.

Geändert wurden nur die benannten Owner-Dateien:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts`

Der geforderte Nachweis liegt hier:

- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-fam-2j83-completion.md`

Andere Dateien unter `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/` gehören anderen Vorarbeiten. Ich habe sie nicht geändert.

## 2. Umsetzung

### Zentrale Command-Grenze

- `public.apply_gamification_command(uuid, jsonb)` ist die einzige generische Boundary.
- `gamification_command_results` wird vor jedem Handler gelesen.
- Ein identischer Retry liefert die gespeicherte Antwort.
- Ein anderer Payload mit derselben Operation ID liefert `operation_payload_mismatch`.
- JSON Commands werden vor dem Digest normalisiert.
- Der Digest nutzt SHA-256.
- Advisory Locks enthalten Namespace und fachlichen Schlüssel.
- Source Outcome, Source Operation und Projection Job bleiben in einem Owner-Pfad.
- Der Boundary-Guard akzeptiert nur `accepted`, `noop` und `projection_pending`.

### Source Operations und Recovery

- Source Revisions steigen je Logical Source Key.
- `complete`, `reverse` und `restore` verwenden dieselbe Source Completion ID.
- Source Writes liegen außerhalb des Projection-Subblocks.
- Ein Fehler im Projection-Subblock rollt nur diesen Subblock zurück.
- Evidence erhält `projection_pending`.
- Ein Projection Job bleibt für die Wiederaufnahme erhalten.
- Reconciliation liest die gespeicherten Source- und Command-Ergebnisse.
- Reconciliation replayt keine Source Operation.
- Identitäts-Retries erzeugen keine zweite Source Operation.

### Participation und Zeit

- Personal Participation startet mit `disabled` und Revision `0`.
- Household Participation nutzt einen getrennten Schlüssel pro Account und Household.
- Enable, Disable und Re-enable vergeben serverseitige Revisionen.
- `effective_at` stammt vom Server.
- Offene Participation Intervalle schließen genau einmal über `ended_at`.
- Historische Intervalle bleiben unveränderlich.
- Account- und Household-Timezones speichern IANA-ID, `effective_at` und Revision.
- Domain Days lösen die damals wirksame Timezone-Version auf.
- Spätere Timezone-Revisionen ändern historische Domain Days nicht.

```mermaid
flowchart LR
  Client --> Boundary[apply_gamification_command]
  Boundary --> Ledger[Command Results]
  Boundary --> Handler[Participation oder Source Handler]
  Handler --> Source[Source Outcome und Source Operation]
  Handler --> Fold[Projection Subblock]
  Fold --> Confirmed[projection_confirmed]
  Fold --> Pending[projection_pending plus Job]
  Pending --> Reconcile[Reconciliation]
  Reconcile --> Ledger
```

## 3. Baseline und Schutz des Arbeitsbaums

Die Fortsetzung begann am `2026-11-24T17:18:40.768+01:00`.

- `HEAD`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- `origin/main`: `935540dd24387a0ab5abcdbd293ddddd428f0f76`
- Bead: offen, kein verknüpfter PR in `bd show fam-2j83`.
- Initialer getrackter Diffstat: 45 Dateien, 7378 Einfügungen, 485 Löschungen.
- Der initiale Status enthielt umfangreiche fremde Änderungen und ungetrackte Gamification-Dateien.
- Der finale getrackte Diffstat bleibt 45 Dateien, 7378 Einfügungen, 485 Löschungen.
- Fremde Änderungen wurden nicht zurückgesetzt, gestasht, bereinigt oder überschrieben.
- Es gab keinen Commit, Push, `git reset`, Stash, Clean-Lauf oder PR.

Die ursprünglichen Owner-Dateien waren bei der Fortsetzung ungetrackt. Der unterbrochene Worker hat seine frühere SHA-256-Tabelle nicht als Artefakt gespeichert. Deshalb erfinde ich keine Vorher-Hashes. Die finalen Hashes stehen unten.

Der geschützte Vorgängerpfad blieb unverändert:

- `/Volumes/Programme/github/family_app/fam/supabase/schemas/30_gamification.sql`
- SHA-256: `29e5c6ac2b01d121db84aafa394a20b1de57dcbef480daca36399d1862529dec`

## 4. Generator-Provenienz

Die Migrationen entstanden ausschließlich mit `bun run db:diff`.
Sie wurden nicht manuell editiert.

Erzeugte Migrationen dieser Umsetzung:

- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124161948_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124162341_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124162616_declarative_sync.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124162923_declarative_sync.sql`

`/Volumes/Programme/github/family_app/fam/src/lib/database.types.ts` wurde nicht geändert. Die erforderlichen Gamification-Felder waren bereits im bestehenden Generator-Ergebnis enthalten. Der Vorgängerbericht `gamification-fam-huka-completion.md` dokumentiert den vorherigen erfolgreichen `bun run db:types`-Lauf.

## 5. Exakte Prüfungen

### Declarative Diff

- Zeit: `2026-11-24`, Fortsetzungslauf.
- Command: `bun run db:diff`
- Exit: `0`
- Ergebnis: neue deklarative Migrationen unter `/Volumes/Programme/github/family_app/fam/supabase/migrations/`.

### Lokaler Reset

- Command: `bun run db:reset`
- Exit: `0`
- Ergebnis: lokale, wegwerfbare Supabase-Instanz erfolgreich neu aufgebaut.
- Die Prüfung nutzte keine gehostete oder verknüpfte Instanz.

### Fokussierte SQL-Prüfung

Der Repository-Wrapper `bun run test:db` expandiert aktuell auf `supabase/tests/*.test.sql`. Er ignoriert damit den gewünschten Dateifilter und würde die Vollsuite starten. Deshalb lief die fokussierte CLI-Prüfung direkt:

- Command: `supabase test db /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql /Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql`
- Letzter Exit: `0`
- Letzte Prüfung: `2026-11-24T17:33:53+01:00`
- Ergebnis: 67 Tests erfolgreich.

Die SQL-Prüfung belegt:

- RLS- und direkte Schreibsperren.
- Payload-Digest und Mismatch-Rejection.
- Gespeicherte Identitäts-Retries.
- Personal- und Household-Revisionen.
- Enable, Disable und Re-enable.
- Complete, Reverse und Restore.
- IANA-Timezones, Effective At und historische Domain Days.
- Einmaliges Schließen von Participation Intervallen.
- Advisory-Lock- und Boundary-Nachweise.
- Source-Erfolg trotz absichtlich erzwungenem Projection-Fehler.
- `projection_pending`, Projection Job und gespeicherte Pending-Antwort.
- Reconciliation aus gespeicherten Ergebnissen.
- Retry nach Reconciliation ohne Source-Replay.

### Domain-Prüfung

Der unterbrochene Worker meldete die fokussierten Domain-Tests vor dieser SQL-only-Fortsetzung als grün:

- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts`

Diese Tests wurden nach der SQL-only-Fortsetzung nicht erneut gestartet. Die Domain-Dateien blieben unverändert.

## 6. Finaler SHA-256-Stand

| Absoluter Pfad | SHA-256 nach der Umsetzung |
|---|---|
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/31_gamification_commands.sql` | `558c3a658b6f5f60f55d6a7aca1fbd8201e775287e2c5bc0759b705859046296` |
| `/Volumes/Programme/github/family_app/fam/supabase/schemas/32_gamification_participation.sql` | `4c56e12247ce6ecfe973c7d368655cf408cedf1c46c39c86dacad354c0393666` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.ts` | `ec548a00e39300ff5abf06c7253583ccb16aaea0226860ba48055028d296140d` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.ts` | `37e96c3f4876959dc731a45d945e6ae809f5e6cb417f25f8c68a017028b61fdb` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-commands.test.sql` | `c211f09b7a70c54f842efdb80a62a6d5f7a038a5bfe4421363bf8b4edad4b4d8` |
| `/Volumes/Programme/github/family_app/fam/supabase/tests/gamification-participation.test.sql` | `367f57f538c90e35ceda613e21e73e92680c6a045aaf9154e6e988b83ca608dc` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/commands.test.ts` | `817f8b35641140142885489229e0e02e1a8bf58322296732bfde9858aec5e8be` |
| `/Volumes/Programme/github/family_app/fam/src/features/gamification/domain/participation.test.ts` | `65e796bced3c5835ece0726d0e58aa870264e95bd7cb80849d74cfba6d041fff` |
| `/Volumes/Programme/github/family_app/fam/supabase/migrations/20261124162923_declarative_sync.sql` | `04c8da75c0299e233e452c5f5fd6a3d973dfdeb07aeb238680f2d4e1bb9cd68a` |

## 7. Offene Prüfungen und Risiken

- Kein vollständiger Testlauf wurde ausgeführt.
- Kein Build wurde ausgeführt.
- `bun run check` und `bun run typecheck` wurden nicht ausgeführt.
- `bun run db:types` wurde nach den finalen Function- und Trigger-Änderungen nicht erneut ausgeführt.
- Hosted Supabase, Realtime, SQLite-Mirror, Outbox und Sync wurden nicht geprüft.
- Source-spezifische Handler bleiben bei ihren jeweiligen Beads.
- Challenge-, Legacy-, Reset- und Lifecycle-Handler bleiben außerhalb dieses Beads.
- Der unabhängige Review muss als neue, separate Review-Session erfolgen.

Die lokale SQL-Abnahme ist grün. Die verbleibenden Risiken betreffen ausschließlich fremde Handler, Sync-Flächen, Hosted Runtime und nicht ausgeführte Gesamtprüfungen.
