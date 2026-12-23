# Geräteprüfung: appweite Überschriften

## 2026-12-07 02:03 UTC · codex · fam-an1b · normale Schriftgröße

- Methode: manuelle iOS-Abnahme mit Accessibility-Snapshot und Screenshots.
- Gerät: iPhone 12 mini, iOS 26.2. Systemschrift „accessibility-medium“.
- App-Version, Build, Profil, Commit, Update, Backend und Testrolle: nicht dokumentiert.
- Erwartung: Seitentitel fehlen sichtbar. Zugängliche Namen bleiben erhalten.
- Ergebnis: **FEHLGESCHLAGEN** für die volle Aufgabe; mehrere Routen bestanden.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Übersicht, Assistant-Paywall, Vorrat, Einkauf, Rezepte, Prospekte, Essensplan, Tagebuch und Einstellungen öffnen. Danach Gewicht, Rezeptdetail, Import, Filter und Formularschritt 1 ansehen. | Sichtbare Seitentitel fehlen; Screenreader-Namen bleiben verfügbar. | Gemeinsame Seitentitel fehlten. Die Karte „Plus & KI“ zeigte weiter eine große Überschrift, die bei großer Schrift bis auf Einzelbuchstaben umbrach. | FEHLGESCHLAGEN | Bead-Kommentar von 2026-12-07 02:03 und Screenshots in `agent-output/appwide-headings-qa/`. |
| Gleiche Hauptseiten bei iOS 26.2 prüfen. | Überschrift bleibt verborgen, Datenname bleibt zugänglich. | Sichtbare Seitentitel fehlten. Rezeptname war zugänglich, aber unsichtbar. | BESTANDEN | Bead-Kommentar vom 05:12; Screenshots von Übersicht, Plan, Tagebuch, Rezepten und Einstellungen. Gesamtauftrag blieb wegen abgeschnittener Rezeptaktionen offen. |
| Übersicht bei „accessibility-medium“ erneut prüfen. | Nur vereinbarte Daten bleiben sichtbar. | Dashboard zeigte sichtbare Karten- und Bereichstexte. | FEHLGESCHLAGEN | Korrektur im Bead-Kommentar vom 05:19. Screenshot `overview-accessibility-medium.png`. |

## 2026-12-10 · UTC-Zeit unbekannt · fam_an1b_worker · fam-an1b · spätere Simulatorprüfung

- Methode: native iOS-Harness und manuelle iOS-Prüfung.
- Gerät: iPhone 12 mini Simulator, iOS 26.2 laut verfügbarer Simulatorliste.
- App-Version, Build, Profil, Commit, Update, Backend und Testrolle: unbekannt.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Zwei native iOS-Harness-Tests ausführen. | Die geänderten Produktflächen öffnen und prüfen. | 2/2 Tests bestanden. | BESTANDEN | `fam-an1b`, Notiz vom 10.12. Keine vollständige manuelle Abnahme. |
| Tagebuch nach Scrollversatz prüfen. | Der Test erreicht den sichtbaren Zielbereich. | Die Harness-Oberfläche bot keine Wischgeste. | BLOCKIERT | `fam-an1b`, Notiz vom 10.12. Kein Produktfehler belegt. |
| Dashboard mit normaler Schrift prüfen. | Überschriften sind entfernt. | „Kalorien heute“ und „Aus Vorrat kochen“ blieben sichtbar. | FEHLGESCHLAGEN | `fam-an1b`, Notiz vom 10.12. |
| Dashboard mit großer Systemschrift sowie Vorrat, Rezepte, Einkauf, Prospekte, Assistant, Profil, Einstellungen, Tagebuch und Essensplan prüfen. | Titel fehlen sichtbar. Aktionen bleiben erreichbar. | Titel fehlten. Sortieraktion blieb per Screenreader erreichbar. Ein nicht erreichbarer „Schließen“-Ref startete Spracheingabe; sie wurde ohne Eingabe abgebrochen. | BESTANDEN | `fam-an1b`, Notiz vom 10.12. Keine Datenänderung. |
| Lauf mit CoreSimulatorService-Verbindung | App-Verbindung bleibt verfügbar. | `simctl` meldete eine abgebrochene Verbindung. | BLOCKIERT | Bead-Kommentare vom 10.12. Kein Build, Simulator- oder Metro-Prozess wurde gestartet oder beendet. |

Die Chronologie enthält frühere Fehler und spätere Teilbestätigungen. Diese Zeilen werden nicht zu einem einzigen Gesamtergebnis zusammengezogen.
