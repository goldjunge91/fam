# Haushaltsprüfung für Plus, KI, Rezeptbilder und Watch

Der Prüfablauf übernimmt die bestätigten Apple-Käufe aus der [Geräteakte](../../docs/testing/geraetepruefungen/2026-12/fam-rvzb.2.md).
Er trennt diese Käufe vom Ergebnis der Käuferanzeige.

## Einstieg

```sh
bun run qa:household verify
```

Der Lauf verändert keine Abos oder Mitgliedschaften. Er startet weder Builds noch Deployments.

| Modus | Umfang |
|---|---|
| `verify` | USB-Abfrage, alte und neue Fassung, lokale Tests, beide Live-Konten und Prüfung der Gerätebelege |
| `simulator` | Bestehenden Entwicklungsclient starten. Testmitglied und beide aktiven Tarife in der Oberfläche prüfen. |
| `sim-access` | Zusätzlich das Testrezept öffnen. Sperre, Ausblenden und Wiederaufnahme mit dem freigegebenen Testmitglied prüfen. |
| `local` oder ohne Argument | Belege, Swift, gezielte Jest-Tests, Skripttests, Typecheck, Biome und Git-Prüfung |
| `all` | `local` sowie der Live-Abgleich beider Testkonten |
| `evidence` | Bestätigungen für Plus und KI vom 26.12.2026 auf Build 155 |
| `replay` | Kaufansicht, Haushaltsabgleich und Bildzugriff mit kontrollierten Testantworten |
| `live` | RevenueCat und Supabase für beide Testkonten mit normalen Kontorechten |
| `device` | Installierte Scrappy-Version auf dem per USB verbundenen iPhone 11 Pro Max |
| `buyer` | Kaufbelege, USB-Version und aktueller Live-Abgleich im selben Bericht. Kein neuer Kauf. |
| `watch` | Schnittstelle gegen das Apple-SDK und sechs Zustände der Verbindung |
| `regression` | Gegenprobe mit den drei alten Modulen aus `8f348e26`. Keine Änderung am Arbeitsbaum. |
| `access` | Separater Schreibtest. Sperrt ausschließlich das freigegebene Testmitglied und nimmt es danach wieder auf. |
| `recover` | Schließt eine unterbrochene Wiederaufnahme anhand der lokalen Sicherung ab. |

Alle Varianten verwenden denselben Einstieg. Der Modus ersetzt `verify`.

## Auswertung

- Jeder Aufruf schreibt unter `.tmp/household-qa/<Lauf>/report.json`. Der lesbare Bericht heißt `report.md`.
- `.tmp/household-qa/latest-verify.txt` nennt den letzten abgeschlossenen Gesamtlauf. Prüfe dort auch den Wert `passed`.
- Bei fehlender USB-Verbindung führt `verify` alle übrigen Prüfungen durch. Der Gerätepunkt bleibt fehlgeschlagen.
- Ein abgelaufenes Abo ändert nur den aktuellen Status. Beide ursprünglichen Käufe bleiben im Bericht stehen.
- Die Protokolle enthalten UTC-Zeit, Commit, Änderungen im Arbeitsbaum und Ergebnisse. Die Zugangsdaten bleiben getrennt.
- Exitcode null bestätigt nur die ausgewählten Prüfungen. Bei `verify` müssen zusätzlich alle Gerätebelege passen.
- Exitcode 1 meldet einen Prüffehler. Exitcode 2 meldet bei `verify` erfolgreiche technische Prüfungen mit offener Geräteabnahme.
- `checks_passed` beschreibt die technischen Prüfungen. Für das Gesamtziel zählt `passed` im Modus `verify`.
- Die USB-Version allein belegt keinen Kaufdialog. Der Swift-Test ersetzt keinen Installationswechsel auf dem gekoppelten Simulatorpaar.
- Die [Kaufansicht](../../src/features/premium/household-purchase-replay.test.tsx) nutzt den echten PremiumProvider und den echten Haushaltsabgleich.
- Der Test simuliert Store-Antworten, veraltete lokale Daten, den Server und die Synchronisierung der KI-Zuordnung.
- Je Tarif prüft er direkte Freigabe und „Erneut versuchen“. Jede Variante erlaubt genau einen simulierten Kauf.
- Der Live-Abgleich trennt den ursprünglichen Jahreskauf von Verlängerungen und einem späteren Ablauf.
- Bei widersprüchlichen Rechten liest die Prüfung nach 5, 15 und 30 Sekunden erneut. Der Bericht behält jeden Versuch.
- Eine dauerhafte Abweichung erzeugt einen Fehler. Die Prüfung erteilt keine Rechte.
- Die USB-Abfrage prüft die installierte Version. Sie erkennt kein nachgeladenes Update und bedient keinen Kaufdialog.

```mermaid
flowchart TD
    A[Bestätigte Käufe aus Geräteakte] --> B[Lokaler Anzeigetest]
    A --> C[Zwei echte Testkonten]
    B --> D[Bericht je Lauf]
    C --> D
    E[USB-Version separat prüfen] --> F{Korrigierter Stand belegt?}
    F -->|Nein| G[Kein weiterer Kauf für den alten Stand]
    F -->|Ja| H[Geräteabnahme getrennt dokumentieren]
```

## Voraussetzungen

- Projekt unter `/Volumes/Programme`, Python 3.10 oder neuer, Bun und installierte Projektabhängigkeiten.
- Node 24 für Live-Prüfungen. Xcode mit iOS-Simulator-SDK für Swift und USB.
- Für `regression` muss Git den Vergleichscommit lesen können.
- Die Live-Prüfung liest die öffentliche App-Konfiguration aus `.env.prod`.
- Die lokale Datei `.tmp/household-qa/accounts.json` enthält `buyer` und `member` mit jeweils `email` und `password`.
- Nur das lokale Benutzerkonto darf diese Datei lesen. Keine Zugangsdaten in Argumenten, Prüfakten oder Git ablegen.
- Beide Konten müssen genau einen gemeinsamen Testhaushalt mit zwei Mitgliedern haben. Der Käufer ist Administrator.
- Die Prüfungen melden nur ihre eigenen Sitzungen wieder ab.

## Separater Sperrtest

- `access` verändert die Mitgliedschaft auf der gehosteten Supabase. Nur mit Freigabe für genau dieses Testmitglied starten.
- Die geschützte Datei `.tmp/household-qa/fixture.json` bindet `actor`, `uid`, `hid`, `recipe`, `step` und `image` an vorbereitete Testdaten.
- Das Skript kontrolliert vor der Sperre beide Rollen, den Testtitel, die Bildpfade und die Testdateigröße.
- Es prüft die [App-Funktion](../../src/features/recipes/data/download-household-image.ts) vor, während und nach der Sperre.
- Die App verweigert bei fehlendem Haushalt den Abruf. Der Test bewertet keine direkten Downloads außerhalb der App.
- Vor der Sperre sichert der Test eine Einmaleinladung in `rejoin.json`. Das Skript nimmt das Mitglied auch nach Prüffehlern wieder auf.
- Nach einem Prozessabbruch nutzt `recover` dieselbe Sicherung. Ein weiterer Sperrlauf bleibt bis zur Wiederaufnahme gesperrt.
- Der Lauf versendet keine E-Mail. Er ändert weder Käufe noch Einwilligungen.

## Geräteabnahme

- Für `simulator` und `sim-access` muss der vorhandene iPhone-12-mini-Simulator im Device Hub laufen.
- Die geschützte Datei `.tmp/household-qa/simulator.json` enthält `simulator` und `runner`.
- `simulator` bezeichnet das freigegebene Gerät. `runner` verweist auf den vorhandenen XCTest-Ordner im Projekt.
- Das Skript startet Metro auf dem freien Port 8188. Es verwendet das angemeldete Testmitglied und prüft das Profil.
- Von den Simulatorläufen ändert nur `sim-access` die Mitgliedschaft. Die Regeln des separaten Sperrtests gelten auch hier.
- Nach der Wiederaufnahme öffnet die Prüfung die Rezeptliste. Dort startet die App den Abgleich der Rezepte.
- `python3 scripts/qa/simulator.py restored` prüft diesen Rückweg separat. Der Lauf sperrt niemanden und ersetzt keine vollständige Sperrprobe.
- `verify` liest die letzten Gerätebelege aus `.tmp/household-qa/<Lauf>/`. Für Käufe zählt der letzte Beleg je Tarif.
- Der Beleg muss zum geprüften Quellstand passen. Ein unvollständiger späterer Lauf hebt einen älteren Erfolg auf.
- Die Geräteprüfung des Käuferdialogs und die Prüfung am gekoppelten Watch-Paar benötigen jeweils eine passende Installation.
- `python3 scripts/qa/simulator.py watch-pair` liest die Kopplung und die Methoden des installierten Swift-Senders.
- Das Skript startet keine App. Es unterscheidet den Verweis auf das Systemprotokoll von der eigenen Methode des Senders.
- Ein erfolgreicher Aufruf bestätigt nur die Abfrage. Der Befund steht in `watch-pair.json` im jeweiligen Laufordner.
- Der Installationswechsel erfordert den Empfang des neuesten Listenstands ohne erneutes Senden durch die App-Oberfläche.

### Bestehende Sandbox-Käufe auf dem iPhone wiederherstellen

Der Lauf prüft die Anzeige auf Scrappy 1.0 mit Build 162. Er startet keine neuen Käufe.

1. Prüfe vorab die TestFlight-Installation aus dem [Produktionslauf](https://github.com/goldjunge91/fam/actions/runs/52006159272) und das verwendete Apple-Testkonto.
2. Verbinde das iPhone 11 Pro Max per USB. Öffne die Scrappy-Startseite mit dem Testkäufer.
3. Verwende die aktive XCTest-Sitzung. Hinterlege ihre Werte in `.tmp/household-qa/phone.json` mit Dateirechten `0600`.
4. Verwende die Schlüssel `udid`, `session`, `state-dir`, `ios-xctestrun-file` und `ios-xctest-derived-data-path`. Alle Pfade müssen im Projekt liegen.
5. Starte `python3 scripts/qa/buyer_restore.py`. Das Skript prüft beide Konten vor und nach den Dialogen.
6. Prüfe die zweite Oberfläche separat mit `bun run qa:household simulator`.

Das Skript prüft das Käuferprofil vor jedem Tarif. Es bricht bei Kaufangeboten und mehrdeutigen Schaltflächen ab.
Der Beleg liegt unter `.tmp/household-qa/<Lauf>/fam-x6w7o.device.json`.
Bei erfolgreicher Wiederherstellung vermerkt `verify` den Teilerfolg. Die automatische Kaufprüfung verlangt getrennte Aufzeichnungen der beiden Kaufdialoge.
Ein fehlender Mitschnitt belegt keinen fehlgeschlagenen Kauf. Prüfe zuerst [Geräteakte](../../docs/testing/geraetepruefungen/2026-12/fam-x6w7o.md), Apple-Status und Haushalt.
Starte für einen fehlenden Mitschnitt keinen weiteren Kauf.

### Jahreskäufe nach Ablauf prüfen

Der Modus ohne Argument liest den aktuellen Stand beider Tarife. Ein aktives Monatsabo sperrt nur den Jahreskauf desselben Tarifs.

1. Starte `python3 scripts/qa/buyer_checkout.py --tier plus` oder `python3 scripts/qa/buyer_checkout.py --tier ai`.
2. Vergleiche die Laufzeiten des Haushalts mit den aktiven Monats- und Jahresabos bei RevenueCat. Automatische Verlängerungen können die Zeiten ändern.
3. Rückgabewert 2 sperrt den Kauf bei aktiven Rechten. Fehler im Kontoabgleich brechen den Lauf ebenfalls ab.
4. Prüfe die Freigabe für den gewählten Testkauf und die Installation von 1.0 (162). Öffne die Startseite mit dem Testkäufer.
5. Starte `python3 scripts/qa/buyer_checkout.py --tier plus --start-sandbox`. Verwende für KI separat `--tier ai`.
6. Bestätige am iPhone ausschließlich „Nur zu Testzwecken“ mit 44,99 € für Plus und 74,99 € für KI jährlich.
7. Schließe Apples Erfolgsmeldung mit „OK“. Lass die App im Vordergrund. Das Skript liest und schließt die Scrappy-Erfolgsmeldung.
8. Prüfe das Mitglied über `python3 scripts/qa/simulator.py plans plus` oder `python3 scripts/qa/simulator.py plans ai`.
9. Starte `bun run qa:household verify`. Der Bericht kombiniert die letzten Kaufbelege je Tarif für denselben geprüften Build.

Der Lauf öffnet jedes Angebot höchstens einmal. Er betätigt keine Schaltfläche im Apple-Dialog.
Bei einem Abbruch zuerst den Kontostand prüfen. Ein abgeschlossener Kauf kann trotz fehlender App-Meldung gültig sein.
Der Beleg verlangt je Tarif eine neue Sandbox-Transaktion, die aktive Anzeige im Dialog und die Freigabe für beide Konten.
Der Status steht in `checkout-status.json`. Nur ein Kaufversuch schreibt `fam-x6w7o.<Tarif>.device.json` im jeweiligen Laufordner.

### Watch-App im Simulator neu installieren

Der Lauf entfernt nur die Watch-App im gekoppelten Simulator. Er installiert dieselbe Watch-App aus dem geprüften Paket erneut.

- Starte das freigegebene Paar in Device Hub. Beide Apps müssen bereits zum entpackten GitHub-Paket passen.
- Verwende das angemeldete Testmitglied mit leerer Einkaufsliste auf beiden Geräten.
- Übernimm den vollständigen Commit aus dem GitHub-Lauf. Prüfe vorab die Herkunft des entpackten Pakets.
- Starte `python3 scripts/qa/simulator.py watch-install <Paketordner> <Commit>`.
- Das Skript vergleicht beide Debug-Bibliotheken. Es prüft die Kopplung und startet Metro auf Port 8188.
- Ohne installierte Watch-App sendet der Simulator die Teststände A und B. Die Watch muss ausschließlich B speichern.
- Der Test überträgt zum Schluss die ursprüngliche leere Liste. Der Beleg liegt unter `.tmp/household-qa/<Lauf>/fam-btp6r.device.json`.
