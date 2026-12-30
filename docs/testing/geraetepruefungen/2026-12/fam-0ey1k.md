# fam-0ey1k · Artikelnamen auf mehrzeiligen Bons

Die App vergleicht mehrere Lesungen derselben Zeile. Sie übernimmt nur vollständige Namen aus Google ML Kit.

## 2026-12-29 19:26 bis 19:29 UTC · Codex · fam-0ey1k · Ausgangsmessung und lokale Prüfung

- [iPhone-Vergleich vom 29.12.2026 um 19:21 UTC](fam-jh361.md). Scrappy 1.0 (166), iPhone 11 Pro Max, iOS 27.0.1.
- Der vorherige Prüfstand lieferte 83/98 Namen nach Vereinheitlichung. Bei Kaufland stimmten 9/17 Namen.
- Der Abschlussstand trägt die Gruppe `0203e00b-894c-459b-8c3d-0080ac9bd937`. Der Vergleich nutzt dieselben vollständigen Aufnahmen.
- Durchsucht wurden Beads, Geräteprotokolle, Store-Unterlagen, Git-Verlauf und lokale Geräteberichte. Keine zugehörige neue PR-Prüfung.
- Die lokale Prüfung nutzt Jest, Biome und TypeScript auf dem Mac mit Basis `7ac33b34` und lokalen Änderungen.
- Die neue Auswahl betrifft belegte Wortgrenzen, Packungsgrößen und widersprüchliche Großschreibung. Deshalb folgt ein neuer Gerätelauf.
- Die lokale Prüfung nutzt keine App-Sitzung und kein Backend.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Namensvergleich mit neuen Fällen | Regeln greifen nur bei passender Position und ausreichender Bestätigung | 20 Tests bestehen. | BESTANDEN | Lokale Läufe 3838, 3839 und 3840. |
| Vorherige Fassung einsetzen | Genau drei neue Tests erkennen die fehlenden Regeln | Drei neue Tests schlagen fehl. Alle 17 bisherigen bestehen. | BESTANDEN | Kontrolllauf 3841. |
| Korrektur wieder einsetzen | Alle gezielten Tests bestehen | 239 Tests in zehn Gruppen, Typprüfung und Biome ohne Fehler. | BESTANDEN | Lauf 3842. Im App-Quelltext ändert sich gegenüber dem letzten Paket nur der Namensvergleich. |

```mermaid
flowchart LR
  A[Name im Bon] --> B{Zeile eindeutig?}
  B -->|Nein| C[Original behalten]
  B -->|Ja| D[Lesungen vergleichen]
  D --> E{Änderung belegt?}
  E -->|Nein| C
  E -->|Ja| F[Gelesenen Namen zur Prüfung übernehmen]
```

## 2026-12-29 19:32 bis 19:34 UTC · Codex · fam-0ey1k · Acht vollständige Bonaufnahmen vergleichen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `aad58b57-2e75-4376-9f40-ce43f4338840`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zwei iOS-Pakete prüfen | Keine privaten Bilder | Je 101 Dateien ohne Namens- oder Inhaltstreffer gegen acht Bilder. | BESTANDEN | Das Abschlusspaket enthält keine Prüfmarker. |
| Prüfupdate starten und acht Bilder per USB übertragen | Identische Eingaben | Start 19:32:51. Acht Bilder und 24 interne Bildabschnitte stimmen mit dem früheren Lauf überein. | BESTANDEN | Update `01a2c34a-1d10-71ed-88a4-70205b5d51b7`. Freigegebenes persönliches Testkonto. Keine Ablage als Haushaltsbon. |
| Namen im fertigen Entwurf pro Position vergleichen | Mehr Treffer bei Kaufland ohne Verluste | Kaufland gewinnt zwei Treffer. Alle 83 bisherigen Treffer bleiben erhalten. | BESTANDEN | Die erste Lesung vor der Auswahl blieb bei allen Aufnahmen unverändert. |
| Alle Abweichungen prüfen | Jede Abweichung hat einen Prüfhinweis | 10 von 13 Abweichungen tragen einen Hinweis. Drei bleiben ohne Hinweis. | FEHLGESCHLAGEN | Wie im Ausgangslauf betreffen zwei Fälle Kaufland und einer die Aufnahme 4219. |
| Reihenfolge, Mengen und Geldbeträge abgleichen | Alle Werte unverändert | Alle 98 Positionen bleiben an derselben Stelle. Auch die acht Endbeträge stimmen. | BESTANDEN | Rabatte, Pfand und die sechs Hinweise zur Endsumme bleiben unverändert. |
| Protokoll sichern und Daten auf dem iPhone löschen | Vollständiger Bericht und kein Prüfordner | 19:34:09 gesichert. Um 19:34:26 fehlt der Prüfordner. | BESTANDEN | Nur lokal unter `.tmp/fam-sdgti/names0ey1a/`. |

### Positionsvergleich im fertigen Entwurf

| Aufnahme | Vorher | Jetzt | Zeichengetreu | Preise | Mengen | Einzelpreise | Zeit |
|---|---:|---:|---:|---:|---:|---:|---:|
| 4218 | 13/13 | 13/13 | 12/13 | 13/13 | 3/3 | 3/3 | 3,72 s |
| 4219 | 16/19 | 16/19 | 15/19 | 19/19 | 4/4 | 4/4 | 3,42 s |
| 4220 | 3/5 | 3/5 | 3/5 | 5/5 | 1/1 | 1/1 | 3,44 s |
| 4231 | 16/17 | 16/17 | 15/17 | 17/17 | 5/5 | 5/5 | 5,30 s |
| 4232 einfach | 5/5 | 5/5 | 4/5 | 5/5 | 1/1 | 1/1 | 3,00 s |
| 4232 zweifach | 5/5 | 5/5 | 4/5 | 5/5 | 1/1 | 1/1 | 3,76 s |
| Kaufland | 9/17 | 11/17 | 9/17 | 17/17 | 10/10 | 9/9 | 5,77 s |
| ALDI | 16/17 | 16/17 | 14/17 | 17/17 | 6/6 | 6/6 | 3,85 s |
| Gesamt | 83/98 | 85/98 | 76/98 | 98/98 | 31/31 | 30/30 | 32,27 s |

- Vorher und jetzt vergleichen Namen nach Vereinheitlichung von Großschreibung, Akzenten, Satzzeichen und Abständen.
- Die zeichengetreue Wertung steigt von 74 auf 76. Die Preise enthalten weiterhin einen rechnerisch bestätigten Zeilenbetrag.
- Zwei Lesungen bestätigen die Packungsgröße. Bei einer Abkürzung bestätigen zwei Lesungen das zusammenhängende Wort.
- Eine zusätzliche Lesung liefert bei einem Buchstabenkonflikt eine weitere Schreibweise. Der Entwurf behält dort den ursprünglichen Namen.
- Sieben Einkäufe liefern acht Aufnahmen. Die bereits bekannten Bilder belegen keine allgemeine Trefferquote für neue Einkäufe.
- Der Vergleich prüft das Modell der Prüfansicht für alle acht Bilder. Er umfasst keine manuelle Prüfung jeder Bildschirmzeile.

## 2026-12-29 19:34 bis 19:35 UTC · Codex · fam-0ey1k · Abschluss ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `33dce94f-8f1d-4097-8dab-a88a96269d32`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| OTA auf iOS veröffentlichen | Nur `preview-testflight` | EAS bestätigt die Gruppe um 19:35 UTC. | BESTANDEN | Der Namensvergleich im Abschlusspaket entspricht dem geprüften Quelltext. |
| Scrappy nach Download starten | Mindestens ein erfolgreicher Start | Um 19:35:17 lag das Update vor. Um 19:35:27 meldet Expo einen erfolgreichen Start. | BESTANDEN | iOS-Update `01a2c34c-6de2-75d1-b9f0-0cf630cb08a5`. Der Vergleich der acht Bilder erfolgte zuvor mit dem Prüfpaket. |
| Prüfordner nach dem Neustart kontrollieren | Keine Testbilder im Prüfordner | Der Ordner fehlt. | BESTANDEN | Kontrolle über USB. |
