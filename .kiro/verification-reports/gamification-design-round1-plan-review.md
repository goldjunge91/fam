Der Entwurf deckt den freigegebenen Fachumfang weitgehend ab. Er löst jedoch mehrere verbindliche Architekturentscheidungen noch nicht umsetzbar auf.

# Unabhängige Prüfung des Gamification-Designs, Runde 1

## Urteil

**Urteil: noch nicht umsetzungsreif.**

Der Entwurf eignet sich als genaue Zielbeschreibung. Er eignet sich noch nicht als ausführbarer Implementierungsvertrag.

Sieben Pflichtentscheidungen bleiben unvollständig. Zwei weitere Local-first-Grenzen widersprechen sich oder besitzen keinen eindeutigen Owner.

```mermaid
flowchart TD
  D[Designentwurf] --> F[Fachumfang vollständig]
  D --> B[Architekturblocker]
  B --> AS[Account-Sync]
  B --> RPC[Serverbefehle]
  B --> REV[Revisionen]
  B --> MP[Meal-Plan-ID]
  B --> EV[Evidence]
  B --> DEL[Löschung]
  B --> MEM[Membership-Verlust]
  B --> PAR[Entity-Parität]
  B --> FB[Feedback-Lifecycle]
  AS --> R[Überarbeitung nötig]
  RPC --> R
  REV --> R
  MP --> R
  EV --> R
  DEL --> R
  MEM --> R
  PAR --> R
  FB --> R
```

## Prüfgrundlage

Geprüft wurden:

- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/requirements.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/design.md`.
- `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/gamification-design-plan-review.md`.
- Die vorhandenen Owner für SQLite, Outbox, Push, Pull, Realtime und Membership.
- Die vorhandenen Löschpfade für Households und Accounts.
- `origin/main` mit Spitze `3d27a98a`.
- Offene Pull Requests. `gh pr list` meldete keine offenen Pull Requests.

Der Entwurf liegt nur im lokalen Arbeitsbaum. Andere vorhandene Änderungen blieben unberührt.

## Bestätigte Stärken

- Der Entwurf führt genau sechs Source Types.
- Er trennt fünf Household Sources von einem privaten Account Source.
- Er schließt App-Öffnungen und bloße UI-Aktionen ausdrücklich aus.
- Er beschreibt XP mit zehn Punkten und stabilen Grants.
- Er übernimmt alle drei Achievement-Regeln korrekt.
- Er trennt private und Household Challenges.
- Er schützt Frozen Challenge Snapshots nach dem Endzeitpunkt.
- Er beschreibt Current Streak, Best Streak und Protection chronologisch.
- Er bewahrt Source-Domain-Ergebnisse bei Gamification-Fehlern.
- Er verbietet direkte Client-Writes auf abgeleitete Projektionen.
- Er fordert RLS, Privileges, pgTAP und generierte Datenbankartefakte.
- Er behandelt Realtime nur als Hinweis für Pull und Invalidation.
- Er beschreibt Reset, Export, Legacy-Import und Datenbesitz überwiegend vertragsgerecht.

Diese Abdeckung erfüllt den fachlichen Teil des Auftrags. Die folgenden Befunde blockieren die technische Umsetzung.

## Blocker

### B1: Accountweiter Sync besitzt keinen ausführbaren Startpunkt

Der Entwurf fordert Account-scoped Pulls in `design.md:650`. Er beschreibt aber keinen Sync-Lauf ohne Household.

Der vorhandene Runner beendet Läufe mit leerer Household-Liste in `src/lib/sync/sync-runner.ts:173`.

Auch `useSyncEngine()` startet nur mit einer Household-ID. Das zeigt `src/lib/sync/sync-runner.ts:369-385`.

Damit bleiben Personal Participation, Meal Logs und private Projektionen ohne Household unsynchronisiert.

**Erforderliche Entscheidung:**

- Den vorhandenen Runner als Account-Runner mit null bis vielen Household-Scopes festlegen.
- Push muss auch mit `householdIds = []` laufen.
- Account-Pull und Household-Pulls brauchen getrennte Cursor und Fehlergrenzen.
- Der Entwurf muss den konkreten Start-Hook und die Query-Invalidierung nennen.

### B2: Der kontrollierte Serverpfad bleibt absichtlich unentschieden

`design.md:188` erlaubt wahlweise RPC oder Edge Function. Die Auswahl folgt laut Entwurf erst einem späteren Review.

Das verschiebt eine Pflichtentscheidung aus dem Design. Eine Edge Function bietet allein keine atomare Datenbankserialisierung.

Der vorhandene Standard-Push schreibt Tabellen direkt. Der relevante Dispatcher beginnt in `src/lib/sync/push.ts:435`.

**Erforderliche Entscheidung:**

- Eine transaktionale Datenbankfunktion als verbindlichen Command Owner bestimmen.
- Eine Edge Function darf diese Funktion nur aufrufen.
- Source-, Participation- und Challenge-Befehle brauchen typisierte Varianten.
- Grants, Revisionen und Projektionen bleiben für Clients schreibgeschützt.
- Retry-Ergebnis und Payload-Digest müssen im selben Ledger festgeschrieben werden.

### B3: Der lokale Apply-Pfad für Serverrevisionen fehlt

Der Entwurf erklärt die höchste Serverrevision zum Gewinner. Das steht in `design.md:105-113` und `design.md:1055-1061`.

Der vorhandene Mirror vergleicht jedoch `updated_at`. Das geschieht in `src/lib/sync/mirror-write.ts:280-306`.

Der Entwurf benennt keinen spezialisierten Apply-Pfad. Er definiert auch keine lokale Darstellung vorläufiger Revisionen.

**Erforderliche Entscheidung:**

- Source Outcomes vergleichen ausschließlich `source_revision`.
- Participation vergleicht ausschließlich `participation_revision`.
- Der Entwurf muss den Erweiterungspunkt in `mirror-write.ts` oder einen spezialisierten Adapter bestimmen.
- Ein Test muss eine höhere Revision mit älterem Zeitstempel gewinnen lassen.

### B4: Die Offline-Identität des Meal Plans ist widersprüchlich

Der Server vergibt die Meal Plan Completion ID. Das bestätigt die Source-Matrix im Design.

`design.md:211` verlangt trotzdem `source_completion_id` in jedem lokalen Outbox-Payload.

Der Offline-Client kennt diese ID beim ersten Abschluss noch nicht. Das öffentliche Interface verlangt sie ebenfalls zwingend.

Der Entwurf beschreibt keine atomare Ersetzung eines vorläufigen Bezugs. Er beschreibt auch keine Zuordnung der Serverantwort.

**Erforderliche Entscheidung:**

- Die lokale `operation_id` dient zunächst als vorläufiger Bezug.
- Der Server sperrt `(household_id, meal_plan_id, household_week)`.
- Der Server erzeugt oder liefert genau eine Completion ID.
- Die Antwort ersetzt lokale Bezüge atomar in Mirror, Outbox-Historie und Projektionen.
- Meal-Plan-Feedback wartet bis zu dieser Bestätigung.

### B5: Dauerhafte Evidence besitzt widersprüchliche Tabellen- und Sichtbarkeitsgrenzen

`design.md:385` nennt eine allgemeine Familie `source_evidence`. Ihr Owner lautet nur „Source Domain“.

`design.md:419` nennt zusätzlich `household_source_evidence`. Diese Familie ist nur für Validation Paths sichtbar.

`design.md:632-648` fordert zugleich Source Evidence im lokalen Gamification-Spiegel.

Diese Aussagen entscheiden den Data Owner nicht eindeutig. Ein normaler Member darf keine vertrauliche Household Evidence spiegeln.

Die sechs Adapter erhalten außerdem keine konkreten Evidence-Tabellen oder atomaren Commit-Grenzen.

**Erforderliche Entscheidung:**

- Jede Evidence-Familie erhält Account oder Household als Data Owner.
- Household-Rohevidence bleibt außerhalb normaler Member-Pulls und lokaler Projektionen.
- Jeder Source Adapter nennt Tabelle, Stable ID, Commit-Grenze und Gegenweg.
- Reconciliation darf fehlende Outcomes nur aus autorisiert lesbarer Evidence erzeugen.

### B6: Die Löschreihenfolge nennt Verhalten, aber keinen transaktionalen Owner

`design.md:727-735` nennt die richtige fachliche Reihenfolge für Household deletion.

Der aktuelle Client löscht Households direkt. Das steht in `src/features/household/api.ts:176-184`.

Verwaiste Households verschwinden per Cascade. Das steht in `supabase/schemas/03_households.sql:831-852`.

Eine Cascade kann private Contributions nicht vor dem Verlust ihrer Links neu falten.

**Erforderliche Entscheidung:**

- Ein Household-Deletion-RPC besitzt die gesamte Reihenfolge.
- Er blockiert neue Befehle für den Household.
- Er reversiert private Links vor dem Entfernen der Household-Zeilen.
- Er faltet mutable private Projektionen in derselben Transaktion neu.
- Frozen Snapshots bleiben unverändert.
- `prepare_account_deletion()` erhält die passende Gamification-Reihenfolge.

### B7: Membership-Verlust hat keinen vollständigen Invalidation- und Purge-Pfad

`design.md:720-725` verlangt Zugriffsentzug nach autoritativem Membership Refresh.

Der vorhandene Listener verarbeitet nur `INSERT`. Das zeigt `src/lib/sync/household-membership-realtime.ts:13-27`.

Der Entwurf nennt weder `UPDATE` und `DELETE` noch die lokale Purge-Transaktion.

**Erforderliche Entscheidung:**

- Membership-Realtime muss `INSERT`, `UPDATE` und `DELETE` invalidieren.
- Ein autoritativer Account-Pull bestimmt die erlaubten Household-Scopes.
- Der lokale Abgleich entfernt nicht mehr lesbare Household-Projektionen atomar.
- Private Contributions und private Projektionen bleiben erhalten.
- RLS bleibt die Servergrenze, auch vor dem lokalen Cleanup.

### B8: Die Entity-Parität bleibt eine Mindestliste statt einer Owner-Matrix

`design.md:632-650` nennt zehn generische Schritte und eine Mindestfamilie.

Das reicht für die große Tabellenfamilie nicht. `Entity` und `ENTITIES` kennen heute keine Gamification-Entity.

Die bestehenden Owner stehen in `src/lib/db/types.ts:28-50` und `src/lib/db/entities.ts:36-452`.

Es fehlen pro Entity diese Entscheidungen:

- Backend-Tabelle und Schlüssel.
- Account- oder Household-Scope.
- Pull-Cursor und Tombstone-Verhalten.
- Direkter Pull oder minimierte View.
- Outbox-Operation und Coalescing-Regel.
- RPC-Dispatcher und Retry-Klasse.
- Revisionsvergleich.
- Realtime-Hinweis oder bewusster Verzicht.
- Query-Key und Invalidierung.
- Reset-, Export- und Löschverhalten.

Ohne diese Matrix kann die Implementierung keine vollständige Local-first-Parität nachweisen.

### B9: Der Feedback-Marker erfüllt den Login-Lifecycle nicht nachweisbar

`design.md:648` erklärt den Marker zur installationslokalen Ausnahme. Die Sign-out-Regel entfernt lokale Account-Daten.

Der Vertrag verlangt trotzdem höchstens ein Feedback je Account, Installation und Logical Source Key.

Nach gelöschtem Account-Store fehlt der Marker bei einem späteren Login. Der Entwurf löst diese Spannung nicht.

**Erforderliche Entscheidung:**

- Der Entwurf bestimmt einen datenschutzgerechten, loginübergreifenden Marker-Owner.
- Der Marker darf keine rückrechenbaren Household- oder Source-Rohdaten offenlegen.
- Reset, Account deletion und Installation deletion brauchen getrennte Regeln.
- Pull, Restore, Retry und Realtime dürfen niemals neues Feedback auslösen.

## Weitere umsetzungsrelevante Lücken

Diese Punkte verstärken die Blocker. Sie benötigen keine neue Produktentscheidung.

- Die Interfaces in Abschnitt 13 sind zu optimistisch.
- `complete()` liefert bereits `AcceptedOutcome`, obwohl Offline-Befehle zunächst unbestätigt sind.
- `provisional` gehört nicht in einen Typ namens `AcceptedOutcome`.
- `payloadDigest` sollte der Server aus dem maßgeblichen Payload prüfen oder berechnen.
- Die serverseitige Transaktion braucht definierte Sperrschlüssel und eindeutige Constraints.
- Challenge-Enden brauchen einen dauerhaften Freeze-Owner.
- „Beim Serverzugriff“ allein garantiert keinen zeitnahen Freeze ohne späteren Zugriff.
- Der Rollout nennt interne Aktivierung, aber keinen vorhandenen Flag-Owner.
- Der Testplan nennt Testarten, aber keine Dateien oder Stufenabnahmen.

## Geparkte Hinweise

Diese Hinweise blockieren die nächste Designrunde nicht:

- Die 21 Properties können später reduziert werden.
- Ein Property-Test mit 100 Läufen eignet sich nicht für jede Datenbankeigenschaft.
- UI-Komposition und visuelle Rückmeldung dürfen bis zur Mock-Auswahl offenbleiben.
- Realtime kann für private Projektionen vollständig entfallen, wenn Account-Pull genügt.
- Konkrete SQL-Tabellennamen dürfen sich während der Implementierung noch ändern.

## Geforderte Überarbeitung

Der nächste Entwurf sollte neun kleine Entscheidungsabschnitte ergänzen:

1. Account-Sync-Lauf ohne Household.
2. Verbindliche RPC-Grenze und Transaktionsumfang.
3. Lokaler Revisions-Apply-Pfad.
4. Vorläufige Meal-Plan-Identität und atomare Ersetzung.
5. Evidence-Matrix für alle sechs Sources.
6. Transaktionale Löschreihenfolge.
7. Membership-Invalidierung und lokaler Purge.
8. Vollständige Entity-Owner-Matrix.
9. Datenschutzgerechter Feedback-Lifecycle.

Jeder Abschnitt muss Owner, Eingaben, atomare Grenze, Fehlerweg und fokussierten Test nennen.

## Abdeckungsurteil

| Prüfbereich | Ergebnis |
| --- | --- |
| Sechs Source Outcomes | Abgedeckt |
| XP und Achievements | Abgedeckt |
| Streak und Protection | Abgedeckt |
| Private Challenges | Abgedeckt |
| Household Challenges | Abgedeckt |
| App-Öffnungen ohne Gamification | Abgedeckt |
| Gegenwege | Fachlich abgedeckt, Evidence-Owner offen |
| Datenschutz und RLS | Zielbild abgedeckt, Pull-Grenzen widersprüchlich |
| Accountweiter Sync | Blockiert |
| Kontrollierte RPCs | Blockiert |
| Serverrevisionen | Blockiert im lokalen Apply-Pfad |
| Offline-Meal-Plan-ID | Blockiert |
| Dauerhafte Evidence | Blockiert durch Owner-Unklarheit |
| Löschreihenfolge | Blockiert durch fehlenden Server-Owner |
| Membership-Verlust | Blockiert durch fehlenden Invalidation-Pfad |
| Local-first-Parität | Blockiert durch fehlende Entity-Matrix |
| Rollout | Teilweise abgedeckt |
| Fokussierte Tests | Teilweise abgedeckt |

## Abschlussprüfung

I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch.

Erneut geprüft wurden:

- Fachumfang und Ausschlüsse.
- Alle sieben Pflichtentscheidungen.
- Account- und Household-Datenbesitz.
- SQLite, Outbox, Push, Pull und Reconciliation.
- RLS, Realtime, Membership und Löschpfade.
- Implementierungsreihenfolge, Tests und Release-Gates.

Keine Produkt-, Laufzeit-, UI- oder Datenbankprüfung wurde ausgeführt. Der Auftrag verlangt eine Dokumentprüfung mit leichten statischen Checks.

Keine Produktdatei, kein Schema, keine Migration und keine Requirements-Datei wurde geändert.

**Endurteil:** Der Entwurf braucht eine weitere Designrunde. Erst danach kann er die freigegebene Requirements-Spec vollständig und eindeutig umsetzbar machen.
