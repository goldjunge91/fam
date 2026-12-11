# Plan: Einkaufsliste und Einkaufshistorie absichern

Status: freigegeben. Shopping- und CLI-v3-Änderungen sind umgesetzt und lokal geprüft. Das Astra-Abschlussreview fand keine offenen Befunde. Die CI-Unit-Coverage-Prüfung steht im PR noch aus.
Task-Liste: Beads. Dieser Plan ordnet die Aufgaben und Grenzen.

## Ziel

Der Einkaufslisten-Screen behandelt Lesefehler sichtbar und erhält bereits geladene Daten.
Die Einkaufshistorie begrenzt Haushaltszugriffe auf Lesen und Einfügen.

## Annahmen und Grenzen

- Atomarität und Transfer-Zuordnung sind im aktuellen Code bereits gelöst.
- Die alten Beads `fam-ie54`, `fam-gng6` und `fam-jlkw` bleiben geschlossen.
- Die neuen Codeaufgaben erhalten eigene Beads.
- Der vorhandene Fehlerstil der Märkte-Seite dient als UI-Vorbild.
- `missing-ingredients-screen.tsx` zeigt bereits Fehler mit und ohne gespeicherte Query-Daten.
- Die History-RLS-Änderung nutzt getrennte SELECT- und INSERT-Policies.
- Tabellen-Grants bleiben unverändert. Ohne UPDATE- und DELETE-Policy dürfen
  Haushaltsmitglieder keine History-Zeile ändern oder löschen.
- Datenbank-Prüfungen laufen nur lokal. Es gibt keinen Remote- oder Linked-Zugriff.
- Der vorhandene Arbeitsedit in `supabase/functions/ai-gateway/recipe-source_test.ts`
  bleibt außerhalb dieses Scopes.
- Die vorhandenen Runner-Änderungen stammen aus fremder Arbeit im gemeinsamen Worktree.
- `package.json`, `scripts/run-test-db.sh`, `AGENTS.md` und `CLAUDE.md` bleiben außerhalb dieses Beads und unangetastet.

## Separater Auftrag nach der Freigabe

Der Maintainer bat danach um eine gemeinsame Supabase-CLI-v3-Version.
Der separate Auftrag `fam-a0xe` richtet die CLI auf 3.4.0 aus.
Seine Änderungen an Paketdateien, CI, Skripten und Anleitungen gehören nicht zu den Shopping-Beads.
Die DB-Prüfungen des Shopping-Plans liefen lokal mit der aktualisierten CLI.

## Abhängigkeiten

```mermaid
flowchart LR
  UI["fam-nt1f: Screen-Fehler und Retry"] --> DOC["fam-a1mu: Architektur-Doku"]
  RUNNER["Vorhandenen DB-Runner nur lesend prüfen"] --> RLS
  RLS["fam-0i2m: History-RLS und pgTAP"] --> DOC
```

Die beiden Codeaufgaben sind unabhängig. `fam-a1mu` wartet auf beide.
Die RLS-Abnahme nutzt den vorhandenen Runner nach einer rein lesenden Prüfung.

## Aufgaben

### Phase 1: Zwei Code-Slices

#### Aufgabe 1: Einkaufslisten-Lesefehler anzeigen

- Bead: `fam-nt1f`, P2, offen.
- Beschreibung: Initiale SQLite-Lesefehler zeigen derzeit den Leerzustand.
- Abnahme:
  - Initialer Fehler zeigt eine Meldung mit Retry; erfolgreicher Retry zeigt Daten oder den echten Leerzustand.
  - Refresh-Fehler behält geladene Artikel oder das bereits geladene leere Array und zeigt einen Fehlerhinweis.
  - Eine deaktivierte Query ohne Haushalt erzeugt keinen Fehlerhinweis und keinen Retry-Button.
  - Die Szenario-Matrix unten bestimmt die erforderlichen Erfolgs-, Fehler- und Grenzfälle.
- Prüfung: `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx`.
- Weitere Prüfungen: `bun run check` und `bun run typecheck`.
- Dateien: Screen, Screen-Test, bestehender Hook-Test und deutsche sowie englische Meldungen.
- Testdaten: Query-Zustände und Artikel mit dem zuständigen Typ oder `satisfies` typisieren.
- `undefined` und `[]` bleiben getrennte Testzustände. Die Fixtures erhalten einen steuerbaren `refetch`-Mock.
- Vor Teständerungen die Projektregeln und die installierten RNTL-Dokumente lesen.
- Größe: Mittel.
- Abhängigkeiten: Keine.

#### Aufgabe 2: Einkaufshistorie auf Lesen und Einfügen begrenzen

- Bead: `fam-0i2m`, P2, offen.
- Beschreibung: Die bestehende Policy erlaubt `FOR ALL`.
- Abnahme:
  - Nur Haushaltsmitglieder lesen und einfügen; Fremdhaushalte und `anon` erhalten keinen Zugriff.
  - UPDATE und DELETE ändern für normale Mitglieder keine gespeicherte Zeile.
  - Migration, lokaler pgTAP-Nachweis und generierte Typen stimmen mit dem Schema überein.
- Prüfungen:
  - `bun run db:diff` und `bun run db:reset`.
  - `bun run db:types`.
  - `bun run test:db supabase/tests/07_inventory.test.sql`.
  - Das Testprotokoll muss ausschließlich diese eine ausgeführte pgTAP-Datei nachweisen.
  - `bun run check` und `bun run typecheck`.
- Dateien: `supabase/schemas/08_inventory.sql`, der fokussierte pgTAP-Test,
  generierte Migration und `src/lib/database.types.ts` nach Generatorlauf.
- Die vorhandenen Runner-Dateien bilden eine fremde Worktree-Abhängigkeit und gehören nicht zum Dateiumfang dieses Beads.
- Größe: Mittel.
- Abhängigkeiten: Rein lesend geprüfter Runner, erfolgreicher DB-Zielcheck und verfügbare lokale Projektinstanz.

### Vorhandener Datenbank-Test-Runner

Die neueste `AGENTS.md` verlangt gezielte Datenbanktests über `bun run test:db <Datei>`.
Die vorhandenen Runner-Änderungen im gemeinsamen Worktree unterstützen diesen Aufruf bereits.

- Beleg: `package.json:187` ruft `bash scripts/run-test-db.sh` auf.
- Der vorhandene Wrapper führt zuerst `scripts/check-clean-db.sh` aus.
- Nur bei fehlenden Argumenten ergänzt der Wrapper `supabase/tests/*.test.sql`.
- Bei übergebenen Dateipfaden kommt der Gesamtglob nicht hinzu.
- Der tatsächliche Aufruf lautet `exec supabase test db "$@"`; der Wrapper setzt selbst kein `--local`.
- Die installierte CLI-Hilfe bestätigt lokale Tests als Standard. Remote-Zugriff benötigt `--remote` und bleibt ausgeschlossen.
- Beleg: `.github/workflows/ci.yml:161` nutzt weiterhin den argumentlosen Aufruf für die vollständige CI-Abnahme.
- Lokal erhält jeder Aufruf einen konkreten Dateipfad. Die vollständige Suite läuft lokal nicht.
- `exec` übernimmt den Exit-Code des pgTAP-Laufs.

`package.json` und `scripts/run-test-db.sh` gehören zu fremder Arbeit und bleiben ausdrücklich außerhalb dieses Beads.
Vor der RLS-Abnahme beide Dateien ausschließlich lesend auf unveränderte Argumentweitergabe prüfen.

- Die Abnahme verwendet `bun run test:db supabase/tests/07_inventory.test.sql`.
- Das Testprotokoll muss nur `07_inventory.test.sql` und genau eine ausgeführte pgTAP-Testdatei ausweisen.
- Die rote Probe muss einen erfolglosen Exit-Code liefern.
- Falls die Argumentweitergabe inzwischen abweicht, die RLS-Abnahme offenlassen und den Befund melden.
- Keine Runner-Reparatur innerhalb dieses Beads vornehmen.
- Keine Fake-Docker- oder Fake-Supabase-Programme zur Prüfung anlegen.

### Verbindlicher Vorabcheck des Datenbankziels

Der Guard wählt aktuell den ersten laufenden Container mit `supabase_db_` im Namen.
Sein automatischer Reset benötigt deshalb vor jedem Aufruf einen eindeutig bestätigten Projektkontext.

Der Check erfolgt vor Schema-Diff, Reset, Typgenerierung und jedem gezielten DB-Test.
Insbesondere vor `bun run test:db` muss er abgeschlossen sein, weil der Wrapper zuerst den Guard startet.

1. Im Projektverzeichnis `/Volumes/Programme/github/family_app/fam` arbeiten und das Verzeichnis mit `pwd` bestätigen.
2. `rg -n '^project_id' supabase/config.toml` lesen. Der geprüfte Stand enthält `project_id = "fam"`.
3. Den lokalen Projektstatus mit `supabase status --workdir /Volumes/Programme/github/family_app/fam --output-format json` intern auswerten.
4. Nur Laufstatus sowie bereinigten DB-Host und Port festhalten. Keine vollständige Statusantwort oder API-Schlüssel protokollieren.
5. `docker ps --filter name=supabase_db_ --format '{{.Names}}\t{{.Ports}}'` lesen. Das ist derselbe Namensfilter wie im Guard.
6. Genau einen Treffer verlangen. Sein Name muss zur aktuellen Projektkennung passen, beim geprüften Stand exakt `supabase_db_fam`.
7. Projektstatus und Docker-Portzuordnung vergleichen. Beide müssen dieselbe laufende lokale Datenbankinstanz beschreiben.
8. Erst danach den vorgesehenen lokalen Befehl ausführen. Unmittelbar vor jedem erneuten Guard-Aufruf den Containerabgleich wiederholen.

**Abbruchbedingungen:**

- Kein passender laufender Container: stoppen.
- Mehr als ein `supabase_db_`-Treffer: stoppen, auch wenn `supabase_db_fam` darunter ist.
- Abweichender Containername, fehlgeschlagener Projektstatus oder widersprüchliche Portzuordnung: stoppen.
- Unklarer Projektkontext: stoppen und ausschließlich die unsensiblen Prüfergebnisse melden.
- Bei jedem Abbruch weder `supabase start` noch einen Testlauf, Reset oder anderen schreibenden Datenbankbefehl ausführen.
- Keine fremde Instanz stoppen, um den Check passend zu machen.

Der Nachweis enthält Arbeitsverzeichnis, Projektkennung, Containernamen, Trefferzahl und das bestätigte lokale Ziel ohne Zugangsdaten.
`scripts/run-test-db.sh` und `scripts/check-clean-db.sh` werden dafür ausschließlich gelesen und bleiben außerhalb dieses Beads.

## Szenario-Matrix: Einkaufslisten-Screen

Der Cache ist der bereits gespeicherte Query-Datenstand. Ein leeres Array zählt ebenfalls als vorhandener Datenstand.

`S1` gilt für die Gesamtübersicht und eine marktgefilterte Ansicht.
Die Tests müssen sichtbares Verhalten prüfen; reine Aufrufzählungen ersetzen die Zustandswechsel nicht.

| Fall | Ausgangslage und Aktion | Erwartetes Ergebnis | Testdatei | Testbefehl |
| --- | --- | --- | --- | --- |
| S1: Initialer Fehler ohne Cache | `data: undefined`, `isError: true`, `isLoading: false`. | Fehlerhinweis und Retry sichtbar. Kein erfolgreicher Leerzustand und keine erfundenen Nullbestände. | `src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx` |
| S2: Retry liefert Daten | Aus S1 Retry drücken. Danach erfolgreiche Query mit Artikeln rendern. | Genau ein `refetch` pro Druck. Artikel beziehungsweise passende Übersicht sichtbar. Fehlerhinweis verschwindet. | `src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx` |
| S3: Retry liefert echten Leerzustand | Aus S1 Retry drücken. Danach `data: []`, `isError: false`. | Erfolgreicher Leerzustand sichtbar. Fehlerhinweis und Fehler-Retry verschwinden. | `src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx` |
| S4: Wiederholter Retry-Fehler | Aus S1 Retry drücken. Die erneute Query schlägt ebenfalls fehl. | Fehlerhinweis bleibt. Retry bleibt möglich. Kein erfolgreicher Leerzustand. Ein weiterer Druck startet einen weiteren `refetch`. | `src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx` |
| S5: Refetch-Fehler mit Artikeln | Erst erfolgreiche Daten anzeigen. Danach Fehler bei unverändert vorhandenem `data` rendern. | Dieselben Artikel bleiben sichtbar. Zusätzlich erscheinen Aktualisierungsfehler und Retry. Kein Wechsel zum Leerzustand. | `src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx` |
| S6: Refetch-Fehler mit leerem Array | Erst erfolgreiches `data: []`. Danach Fehler mit weiterhin vorhandenem leerem Array. | Bekannter Leerzustand bleibt sichtbar. Zusätzlich erscheinen Aktualisierungsfehler und Retry. Keine Behandlung als fehlender Cache. | `src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx` |
| S7a: Kein Haushalt im Screen | `householdId: undefined`, `data: undefined`, `isError: false`, `isLoading: false`. | Kein Lesefehler, kein Fehler-Retry und kein endloser Ladezustand. Die bestehende Ansicht ohne Haushalt bleibt erhalten. | `src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx` |
| S7b: Query ohne Haushalt deaktiviert | Den echten `useShoppingList(undefined)` mit neuem QueryClient rendern. | `fetchStatus: idle`, `isError: false`, `isLoading: false`. `getDatabase` und `getAllAsync` bleiben unaufgerufen. | `src/features/shopping-list/hooks/use-shopping-list.test.ts` | `bun run test src/features/shopping-list/hooks/use-shopping-list.test.ts` |
| S8: Normaler Leerzustand | Erfolgreiches `data: []` ohne vorausgehenden Fehler. | Bestehender Leerzustand und vorhandene Hinzufügen-Aktion bleiben erhalten. Kein Fehlerhinweis. | `src/features/shopping-list/screens/shopping-list-screen.test.tsx` | `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx` |

## Szenario-Matrix: History-RLS

RLS begrenzt den Zugriff auf einzelne Datenbankzeilen. Die Tabellen-Grants bleiben im freigegebenen Minimalumfang unverändert.

- Die bestehende Alice/Bob/Carol-Fixture aus `07_inventory.test.sql` weiterverwenden.
- Alice und Bob gehören zum selben Haushalt. Carol gehört nicht zu diesem Haushalt.
- Eine gültige History-Zeile mit fester `history_id` anlegen und ihren vollständigen JSONB-Inhalt als `history_before` speichern.
- Abgewiesene Inserts erhalten eigene IDs. Dadurch kann kein doppelter Primärschlüssel den erwarteten RLS-Fehler ersetzen.
- Rollen über `tests.authenticate_as`, `tests.authenticate_as_anon` und `tests.as_postgres` wechseln.
- Alle Matrixaufrufe nutzen den vorhandenen Runner. Seine Dateipfad-Weitergabe wird vor der RLS-Abnahme ausschließlich lesend geprüft.

| Fall | Aktion und SQL-Assertion | Erwartetes Ergebnis | Testdatei | Testbefehl |
| --- | --- | --- | --- | --- |
| R1: Haushaltsmitglied fügt ein | Gültigen Insert für Alice mit `lives_ok` prüfen. | Assertion besteht; die History-Zeile entsteht. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |
| R2: Haushaltsmitglied liest | Als Bob `is((select count(*)::int from public.shopping_history where id = :'history_id'), 1, ...)`. | Bob sieht die von Alice erstellte Zeile. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |
| R3: Fremdhaushalt liest | Als Carol denselben Count mit `is(..., 0, ...)` prüfen. | Keine fremde History-Zeile sichtbar. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |
| R4: Fremdhaushalt fügt ein | Als Carol einen gültigen Insert in Alices Haushalt mit `throws_ok(..., '42501', null, ...)` prüfen. | RLS verweigert den Insert. Keine neue Zeile entsteht. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |
| R5: Anonymer Client liest | Nach `tests.authenticate_as_anon()` denselben Count mit `is(..., 0, ...)` prüfen. | Keine History-Zeile sichtbar. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |
| R6: Anonymer Client fügt ein | Als `anon` einen gültigen Insert mit `throws_ok(..., '42501', null, ...)` prüfen. | RLS verweigert den Insert. Keine neue Zeile entsteht. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |
| R7: Mitglied versucht UPDATE | Als Bob `item_name` ändern. Danach `is(to_jsonb(gespeicherte_Zeile), :'history_before'::jsonb, ...)`. | Kein SQL-Fehler erforderlich. Die vollständige gespeicherte Zeile bleibt identisch. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |
| R8: Mitglied versucht DELETE | Als Bob die Zeile löschen. Danach denselben vollständigen JSONB-Vergleich ausführen. | Kein SQL-Fehler erforderlich. Die Zeile bleibt vorhanden und identisch. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |
| R9: Alte breite Policy fehlt | Als Postgres in `pg_policies` alte Policy oder `cmd = 'ALL'` zählen; `is(..., 0, ...)`. | Weder `shopping_history_all_member` noch eine andere History-Policy mit `ALL` existiert. | `supabase/tests/07_inventory.test.sql` | `bun run test:db supabase/tests/07_inventory.test.sql` |

R2 und R3 sind bereits abgedeckt. Die konkrete Matrix ergänzt sieben Assertions; dafür steigt `plan(18)` auf `plan(25)`.
Die tatsächliche Assertion-Anzahl nach der Umsetzung nochmals zählen.

### Konkrete SQL-Nachweise

Die folgenden Abfragen gehören ausschließlich in die pgTAP-Testtransaktion. Sie sind keine manuelle Migration und kein separater SQL-Aufruf.

Die unveränderte Zeile vor den Schreibversuchen speichern:

```sql
select to_jsonb(history) as history_before
from public.shopping_history as history
where history.id = :'history_id'::uuid
\gset
```

Nach dem UPDATE-Versuch und erneut nach dem DELETE-Versuch denselben Zustand prüfen:

```sql
select is(
  (select to_jsonb(history)
   from public.shopping_history as history
   where history.id = :'history_id'::uuid),
  :'history_before'::jsonb,
  'History-Zeile bleibt unveraendert'
);
```

Eine gelöschte Zeile liefert hier `NULL` und lässt die Assertion scheitern.
Ein geänderter Feldwert lässt den JSONB-Vergleich ebenfalls scheitern.

Die Entfernung der breiten Policy zusätzlich prüfen:

```sql
select tests.as_postgres();
select is(
  (select count(*)::int
   from pg_policies
   where schemaname = 'public'
     and tablename = 'shopping_history'
     and (policyname = 'shopping_history_all_member' or cmd = 'ALL')),
  0,
  'History besitzt keine breite FOR ALL-Policy'
);
```

`lives_ok` kapselt den gültigen Insert. `throws_ok` kapselt denselben gültigen Insert unter der jeweils unberechtigten Rolle.
Die verweigerten Inserts erwarten SQLSTATE `42501`; Constraint-Fehler oder doppelte IDs gelten nicht als bestandener Zugriffstest.

## Testabfolge und Rückbauprobe

Red→Fix→Green bedeutet: Ein neuer Verhaltenstest zeigt zuerst den vorhandenen Fehler, danach beseitigt die Reparatur diesen Fehler.
Die zusätzliche Rückbauprobe belegt, dass derselbe Test die entfernte Reparatur wieder erkennt.

```mermaid
flowchart LR
  RED["Neuer Test: Rot am bekannten Fehler"] --> FIX["Reparatur"]
  FIX --> GREEN["Gezielter Test: Grün"]
  GREEN --> BACK["Eigene Reparatur kurz zurückbauen"]
  BACK --> RED2["Gleiche Assertions: Rot"]
  RED2 --> RESTORE["Reparatur wieder einsetzen"]
  RESTORE --> GREEN2["Gleiche Tests: Grün"]
```

1. Neue Screen- und RLS-Assertions gegen den unveränderten Ausgangsstand ausführen.
2. Das erwartete fachliche Scheitern festhalten. Ein Setup-, Typ- oder Verbindungsfehler zählt nicht als Red-Nachweis.
3. Die freigegebene Reparatur umsetzen und dieselben gezielten Tests bis zum grünen Ergebnis ausführen.
4. Die Reparatur vorübergehend zurückbauen. Test-Assertions bleiben identisch; fremde Arbeitsänderungen bleiben erhalten.
5. Dieselben Tests erneut ausführen. Die fachlich zugehörigen Assertions müssen wieder rot werden.
6. Die Reparatur wieder einsetzen und dieselben Tests erneut grün ausführen.
7. Erst danach die abschließende Prüfung, betroffene Coverage und den Typecheck durchführen.

Damit enthält der Ablauf ausdrücklich die vorgeschriebene Folge Reparatur→Test→Rückbau→Rot→Wiedereinbau→Grün.

### Screen-Probe

- Nach dem ersten grünen Lauf nur die neue Fehlerbehandlung vorübergehend auf das bisherige Render-Verhalten zurückstellen.
- Neue Tests, Fixture-Zustände und Meldungen bleiben verfügbar.
- Mindestens S1 muss am fehlenden Fehlerhinweis und am falschen Leerzustand scheitern.
- S5 muss den fehlenden Hinweis für den Hintergrundfehler erkennen.
- Danach die neue Fehlerbehandlung wieder einsetzen und alle Screen-Szenarien grün ausführen.
- Kein `git reset` und kein Zurücksetzen anderer Arbeitsänderungen verwenden.

### RLS-Probe

- Die fachliche Reparatur besteht aus der Entfernung der breiten Policy und den getrennten Lese-/Insert-Policies.
- Für den Rückbau die frühere `FOR ALL`-Policy innerhalb der pgTAP-Testtransaktion temporär wiederherstellen.
- Dafür ausschließlich eine vorübergehende Fixture unter Postgres ergänzen. Anschließend wieder die jeweilige Testrolle aktivieren.
- Die SELECT- und INSERT-Policies dürfen bestehen bleiben. Die zusätzliche breite Policy stellt das ursprüngliche Fehlverhalten wieder her.
- Alle R1–R9-Assertions bleiben identisch. R7, R8 und R9 müssen unter dieser Fixture scheitern.
- Das vorhandene `rollback` entfernt die temporäre Policy nach dem Testlauf.
- Die vorübergehende Fixture entfernen und denselben pgTAP-Lauf erneut grün ausführen.
- Keine Migration von Hand ändern und keinen SQL-Aufruf außerhalb der pgTAP-Datei verwenden.
- Diese Probe erfolgt ausschließlich gegen die wegwerfbare lokale Projektinstanz.

## Verifizierte Quellen

Quellenabgleich: 10. Dezember 2026. Diese Belege beschreiben den Ausgangsstand vor der geplanten Implementierung.

| Quelle | Bestätigter Ausgangsstand |
| --- | --- |
| `src/features/shopping-list/screens/shopping-list-screen.tsx:164` und `:501` | `data` erhält sofort `[]`; der Renderpfad prüft nur `isLoading`. |
| `src/features/shopping-list/screens/shopping-list-screen.test.tsx:105` | Der Query-Mock liefert bislang Daten und `isLoading`, aber keinen steuerbaren Fehler-/Retry-Zustand. |
| `src/features/shopping-list/hooks/use-shopping-list.ts:121` | Ohne Haushalt bleibt die Query durch `enabled: !!householdId` deaktiviert. |
| `src/features/shopping-list/hooks/use-shopping-list.test.ts:95` | Ein echter Hook-Test belegt bereits den SQLite-Fehlerzustand im Offline-Betrieb. |
| `node_modules/@tanstack/query-core/src/queryObserver.ts:584` | `isLoading` erfordert einen ausstehenden und aktiv ladenden Zustand. Eine deaktivierte Query lädt nicht. |
| `src/features/meal-planner/missing-ingredients-screen.tsx:87` und `:216` | Das vorhandene Muster unterscheidet fehlende Daten, vorhandene Daten und Aktualisierungsfehler. |
| `supabase/schemas/08_inventory.sql:1829` | `shopping_history_all_member` erlaubt weiterhin `FOR ALL`. |
| `supabase/schemas/99_privileges.sql:72` | Die Rollen besitzen Tabellenrechte; die geplante Einschränkung erfolgt über RLS. |
| `supabase/tests/07_inventory.test.sql:166` | Gültiger Insert sowie Lesen innerhalb und außerhalb des Haushalts sind vorhanden. |
| `supabase/tests/helpers.sql:37`, `:60` und `:73` | Die Suite bietet vorhandene Helfer für Mitglied, Postgres und `anon`. |
| `package.json:187` und `scripts/run-test-db.sh` | Der vorhandene Wrapper reicht Dateipfade weiter und ergänzt den Gesamtglob ausschließlich ohne Argumente. |
| `.github/workflows/ci.yml:161` | CI verwendet weiterhin den argumentlosen Aufruf für die vollständige Suite. |
| `supabase/config.toml:5` und `scripts/check-clean-db.sh:32` | Das Projekt heißt `fam`; der Guard wählt trotzdem nur den ersten allgemeinen `supabase_db_`-Treffer. |
| `scripts/check-clean-db.sh:54` | Bei Daten außerhalb der Test-Transaktionen kann der Guard selbst `supabase db reset` ausführen. Der Zielcheck muss davor erfolgen. |
| `src/features/shopping-list/hooks/use-complete-shopping-run.ts:138` und `:203` | Transfer-Zuordnung und gemeinsame lokale Transaktion existieren bereits. |

## Kontrollpunkt: Code-Slices

- Alle gezielten Tests aus der Szenario-Matrix bestehen.
- `bun run check` und `bun run typecheck` bestehen.
- Die unveränderten Rückbau-Assertions haben den jeweiligen ursprünglichen Fehler erneut erkannt.
- Die neue oder geänderte Produktivlogik besitzt passende Verhaltenstests.
- Die Query-Fixtures bleiben typisiert; Pflichtfelder fehlen nicht.
- Die lokale History-Abnahme zeigt keine unberechtigte Änderung oder Löschung.
- Produktcode und Schema bleiben außerhalb des freigegebenen Umfangs unverändert.

## Phase 2: Architektur-Dokumentation aktualisieren

### Aufgabe 3: Dokumentationsbefunde berichtigen

- Bead: `fam-a1mu`, P3, offen.
- Abhängigkeit: `fam-nt1f` und `fam-0i2m`.
- Abnahme:
  - Atomarität und Transfer-Prüfung beschreiben heutigen Code und vorhandene Tests.
  - Alle drei alten Beads behalten ihren historischen Verwerfungsgrund.
  - Die neuen Beads belegen die nun implementierten Screen- und RLS-Änderungen getrennt vom damaligen Abschluss.
  - Der historische Stand bleibt datiert; nur die gezielte Nachprüfung erhält ein neues Datum.
- Prüfung: Betroffene Bead-Referenzen und Verhaltensaussagen in `ARCHITECTURE.md`
  gegen Code, Tests, Schema und Bead-Abschlussgründe abgleichen.
- Dateien: `src/features/shopping-list/ARCHITECTURE.md`.
- Umfang: Einkaufsabschluss-Zusammenfassung, Atomarität, Fehlerbehandlung, Transfer-Zuordnung, History-Policy und die wiederholte Hook-Beschreibung.
- Kein erneutes Gesamtaudit und keine neue Planung für Reverse-Aktionen oder die Listenstruktur.
- Größe: Klein.

## Abschlusskontrolle

- Produkt gezielt prüfen: "I'm going over the product once more before the final check run, looking for anything a strict evaluator would catch."
- Danach fokussierte Tests, `bun run check` und `bun run typecheck` ausführen.
- Die betroffene Screen-Datei zusätzlich mit gezielter Coverage prüfen:
  `bun run test src/features/shopping-list/screens/shopping-list-screen.test.tsx --coverage --collectCoverageFrom=src/features/shopping-list/screens/shopping-list-screen.tsx --coverageDirectory=coverage/shopping-list-code-reliability`.
- Coverage-Lücken der eigenen Änderung beheben. Meldungen zu unveränderten Dateien getrennt als Bestandslücken ausweisen.
- `scripts/check-per-file-coverage.ts` nicht gegen einen unvollständigen Gesamtbericht als vollständige Abnahme ausgeben.
- Der PR gilt erst nach erfolgreicher CI-Prüfung `Unit-Coverage` als fertig.
- Temporärdaten und Logs ausschließlich in einem eigenen ignorierten Arbeitsordner unter `/Volumes/Programme` ablegen.
- Keine vollständige Testsuite und keinen Build starten.
- Änderungen und vorhandene Arbeitsdateien mit `git status` prüfen.

## Risiken

| Risiko | Auswirkung | Gegenmaßnahme |
| --- | --- | --- |
| `data ?? []` verdeckt einen initialen Query-Fehler | Nutzer sieht fälschlich eine leere Liste | Query-Daten vor dem Fallback auswerten. |
| Refresh-Fehler überschreibt sichtbare Daten | Vorhandene Artikel verschwinden | Vorhandene Daten behalten und Fehler separat anzeigen. |
| Alte `FOR ALL`-Policy bleibt zusätzlich aktiv | UPDATE und DELETE bleiben möglich | Alte Policy beim Schema-Diff entfernen. |
| Fremde Runner-Änderungen verändern vor der Abnahme die Argumentweitergabe | Unbeabsichtigte vollständige lokale Suite | Runner vorher nur lesend prüfen; im Testprotokoll ausschließlich die angegebene Datei nachweisen. |
| Mehrere lokale Supabase-Instanzen oder falscher Projektkontext | Guard prüft eine fremde Instanz oder löst einen Reset im falschen Kontext aus | Genau einen passenden Container verlangen und mit Projektstatus abgleichen; andernfalls vor Guard und Testlauf stoppen. |
| `undefined` und ein geladenes `[]` werden vermischt | Refetch-Fehler zeigt den falschen Zustand | S1 und S6 mit getrennten Query-Fixtures prüfen. |
| Rückbauprobe scheitert im Setup | Falscher Nachweis für die Regression | Nur das Scheitern an den festgelegten fachlichen Assertions akzeptieren. |
| Lokale Supabase-Instanz fehlt | pgTAP kann nicht laufen | Nicht starten; fehlende Umgebung melden. |

## Freigabe

Der Maintainer hat diesen Plan vor den Produktcode-Änderungen freigegeben.
Die ausgeschlossenen Dateien blieben außerhalb der Shopping-Beads; die CLI-v3-Änderungen liefen getrennt über `fam-a0xe`.
