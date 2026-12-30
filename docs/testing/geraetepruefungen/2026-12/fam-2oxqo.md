# fam-2oxqo · Lesefehler ohne Prüfhinweis

Die Prüfung vergleicht den fertigen Entwurf mit einer unabhängigen Abschrift pro Position.
Zusätzliche Hinweise bei richtigen Namen zählen getrennt von erkannten Fehlern.

## 2026-12-29 21:31 bis 21:33 UTC · Codex · fam-2oxqo · Ausgangslage

- [Letzter Gerätelauf vom 29.12.2026 um 19:32 bis 19:35 UTC](fam-0ey1k.md). iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0 (166), TestFlight, Runtime 1.0, Basis `7ac33b34` mit lokalen Änderungen.
- Google ML Kit lokal, freigegebenes persönliches Testkonto. Kein Backend für die Bonerkennung.
- Gruppe `33dce94f-8f1d-4097-8dab-a88a96269d32` auf `preview-testflight`. Die Berichte stammen aus der zugehörigen Prüfgruppe `aad58b57`.
- Beads, Geräteprotokolle, Store-Dokumentation, Git-Verlauf und lokale Geräteberichte geprüft. Keine neue PR-Prüfung herangezogen.
- Die acht Aufnahmen stammen aus sieben bekannten Einkäufen. Die Sollwerte bleiben für alle Läufe unverändert.
- Die frühere Messung enthält keine Vergleiche der gesamten Namensspalte bei verschiedenen Zeichengrößen und Kontrasten.

| Schritt | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gespeicherte Namen und Hinweise auswerten | Alle Abweichungen kenntlich | 85/98 stimmen nach Vereinheitlichung. Drei von 13 Abweichungen tragen keinen Hinweis. | FEHLGESCHLAGEN | Ein Fall auf Aufnahme 4219 und zwei bei Kaufland. |
| App und Sperrstatus vor der Untersuchung kontrollieren | Testgerät bereit | Version 1.0, Build 166, entsperrt. | BESTANDEN | USB-Abfrage. Keine Änderung der Sitzung. |

## 2026-12-29 21:34 bis 21:36 UTC · Codex · fam-2oxqo · Zeichenbreite und Kontrast vergleichen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `0e5936e5-b29c-4466-a555-0c71a2c29936`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfstand starten und acht Aufnahmen über USB lesen | Unveränderte Eingaben | Start 21:34:26. Alle acht Aufnahmen und 24 Bildabschnitte stimmen mit dem Ausgangslauf überein. | BESTANDEN | iOS-Update `01a2c3b9-68c7-7cae-8bf9-900667a502ea`. Persönliches Testkonto, kein Speichern im Haushalt. |
| Jeweils 16 und 24 Pixel Zeichenbreite mit und ohne Kontrastverstärkung anstreben | Vergleich ohne Einfluss auf den Entwurf | 85/98 Treffer und drei unmarkierte Abweichungen wie zuvor. Neue Lesungen liefern zusätzliche Hinweise. | BESTANDEN | Die Breite ist ein Schätzwert aus Wortbreiten. Alle 98 Positionen und Beträge unverändert. |
| Zusätzliche Lesungen mit der Referenz vergleichen | Weitere Hinweise für alle drei Fälle | Zwei Wortbreiten weichen von der Breite anderer Wörter ab. Bei einer Zahlenfolge erscheint ein senkrechter Strich. | BESTANDEN | Allein daraus folgt keine sichere Schreibweise. |
| Bericht sichern und Ordner entfernen | Keine Testbilder auf dem iPhone zurücklassen | Bericht 21:35:46 gesichert. Prüfordner 21:36:01 abwesend. | BESTANDEN | Lokal unter `.tmp/fam-sdgti/probe2ox/`. |

## 2026-12-29 21:36 UTC · Codex · fam-2oxqo · Prüfzugang nach der Messung entfernen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `692d70d6-5102-4361-af41-24119a0d1b1f`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, Variante A, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bisheriges Paket erneut bereitstellen | Kein Prüfzugang während der Entwicklung | Expo bestätigt den Start um 21:36:50. | BESTANDEN | iOS-Update `01a2c3bb-a10e-7247-8082-b635df891cd1`. |

## 2026-12-29 21:37 bis 21:39 UTC · Codex · fam-2oxqo · Lokale Prüfung

- Mac, Jest und Biome, Basis `7ac33b34` mit lokalen Änderungen. Kein Backend und keine App-Sitzung.
- Die Änderungen betreffen den Namensvergleich, die Aufbereitung der Namensspalte und die Auswahl der Lesungen.
- Die neuen Tests verwenden andere Lebensmittel als die drei betroffenen Positionen.

| Schritt | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Erste gezielte Prüfung | Passende Testdaten und Bildkoordinaten | Zwei falsche Testannahmen. Das Bildmodul erwartet Endkoordinaten. Zu wenige Vergleichswörter hatten einheitliche Breiten. | FEHLGESCHLAGEN | Lauf 3843. |
| Testdaten und erwartete Endkoordinaten korrigieren | 43 Tests bestehen | 43/43 | BESTANDEN | Lauf 3844. |
| Bisherigen Quelltext wieder einsetzen | Alle fünf neuen Tests erkennen den alten Stand | Fünf scheitern, 38 bestehen. | BESTANDEN | Lauf 3845. |
| Korrektur wieder einsetzen | Alle betroffenen Tests bestehen | 244/244 in zehn Gruppen. Biome ohne Fehler. | BESTANDEN | Lauf 3846. |

## 2026-12-29 23:19 bis 23:20 UTC · Codex · fam-2oxqo · Gerät nach Pause prüfen

- iPhone 11 Pro Max, iOS 27.0.1 laut letzter Abnahme. Scrappy 1.0 (166), TestFlight, Runtime 1.0.
- Basis `7ac33b34`. EAS meldet Gruppe `692d70d6` auf `preview-testflight`. USB-Abfrage ohne Backend oder neue Anmeldung.

| Schritt | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sperrstatus prüfen | Gerät bereit | Gerät gesperrt. | BLOCKIERT | iOS meldet erforderlichen Gerätecode. |
| Nach Entsperrung erneut prüfen | Gerät bereit | iOS bestätigt die Entsperrung. | BESTANDEN | Kein neuer Bildlauf für diese Kontrolle. |

## 2026-12-29 23:24 bis 23:26 UTC · Codex · fam-2oxqo · Abnahme mit den acht vollständigen Aufnahmen

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `fd6ed8b2-ba36-49b4-9272-a5ee038eb998`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zwei iOS-Pakete prüfen | Keine privaten Bilder | Je 101 Dateien ohne Treffer gegen acht Bildquellen. | BESTANDEN | Der Abschlussexport enthält keinen Prüfzugang. |
| Prüfupdate starten und acht Aufnahmen per USB übertragen | Identische Eingaben | Start 23:24:30. Alle acht Bilddateien und 24 interne Bildabschnitte stimmen mit dem Ausgangslauf überein. | BESTANDEN | Update `01a2c41e-3126-79a0-ad2a-9baaf3d0c9a9`. Persönliches Testkonto mit Freigabe. Kein Speichern im Haushalt oder in Fotos. |
| Namen pro Position vergleichen | Mehr richtige Namen ohne Verlust | 88/98 statt 85/98. Kaufland steigt von 11 auf 13 von 17. | BESTANDEN | Drei zusätzliche Treffer. Alle bisherigen Treffer bleiben erhalten. |
| Abweichungen und zusätzliche Warnungen vergleichen | Keine unbemerkten Abweichungen und keine zusätzlichen Warnungen für richtige Namen | Drei neue Hinweise betreffen genau die drei zuvor unmarkierten Abweichungen. | BESTANDEN | Alle 98 Kennzeichnungen stimmen mit dem Modell der Prüfansicht überein. Keine manuelle Sichtprüfung jeder Zeile. |
| Reihenfolge, Mengen und Geldbeträge vergleichen | Keine Änderung | 98/98 Zeilenpreise, 31/31 Mengen, 30/30 Einzelpreise und 8/8 Endsummen. | BESTANDEN | Auch Pfand, Rabatte und die sechs Hinweise zur Endsumme bleiben unverändert. |
| Ergebnisse sichern und Prüfdaten entfernen | Prüfordner fehlt | 23:25:44 Bericht gesichert. 23:26:00 Ordner fehlt. | BESTANDEN | Nur lokal in `.tmp/fam-sdgti/signals2ox/`. |

### Treffer im fertigen Entwurf

| Aufnahme | Vorher | Jetzt | Zeichengetreu | Ohne Hinweis vorher | Ohne Hinweis jetzt | Zeit in ms |
|---|---:|---:|---:|---:|---:|---:|
| 4218 | 13/13 | 13/13 | 12/13 | 0 | 0 | 3863 |
| 4219 | 16/19 | 17/19 | 16/19 | 1 | 0 | 3650 |
| 4220 | 3/5 | 3/5 | 3/5 | 0 | 0 | 3484 |
| 4231 | 16/17 | 16/17 | 15/17 | 0 | 0 | 5858 |
| 4232 einfach | 5/5 | 5/5 | 4/5 | 0 | 0 | 3046 |
| 4232 zweifach | 5/5 | 5/5 | 4/5 | 0 | 0 | 3724 |
| Kaufland | 11/17 | 13/17 | 11/17 | 2 | 0 | 6753 |
| ALDI | 16/17 | 16/17 | 14/17 | 0 | 0 | 4290 |
| Gesamt | 85/98 | 88/98 | 79/98 | 3 | 0 | 34668 |

- Der Positionsvergleich vereinheitlicht Großschreibung, Akzente, Satzzeichen und Abstände. Zeichengetreu stimmen 79 statt 76 Namen.
- Die zehn verbleibenden Abweichungen tragen einen Prüfhinweis. Eine Markierung betrifft die ganze Position, einschließlich Preis und Menge.
- Insgesamt tragen 61 von 98 Positionen einen Hinweis. Bei 51 davon stimmt der vereinheitlichte Name.
- Die acht Aufnahmen benötigen 34,67 statt 32,27 Sekunden. Der einzelne Lauf erlaubt keine allgemeine Laufzeitprognose.
- Alle Eingaben waren bekannt. Die Messung belegt keine allgemeine Fehlerquote für neue Einkäufe.

```mermaid
flowchart LR
  A[Unklare Lesung] --> B{Mehrfach belegter Name an derselben Stelle?}
  B -->|Ja| C[Gelesenen Namen übernehmen]
  B -->|Nein| D[Ursprünglichen Namen behalten]
  C --> E[Position zur Prüfung markieren]
  D --> E
```

## 2026-12-29 23:26 bis 23:27 UTC · Codex · fam-2oxqo · Abschluss ohne Prüfzugang

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (166), TestFlight, Runtime 1.0, Kanal `preview-testflight`, Umgebung `preview`.
- Basis `7ac33b34` mit lokalen Änderungen. Gruppe `bf80194b-8402-4ce4-907f-347b63bd5559`.
- Aktive freigegebene Testsitzung. Kein Backend für die Bonerkennung. Google ML Kit lokal, native Unterversion unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Update nur auf iOS im Kanal `preview-testflight` ausliefern | Richtige Gruppe aktiv | EAS bestätigt die Gruppe um 23:26 UTC. | BESTANDEN | Der Abschlussexport enthält keinen Prüfzugang. |
| App nach Download starten | Mindestens ein erfolgreicher Start | 23:26:50 geladen, 23:26:59 erfolgreich gestartet. | BESTANDEN | Update `01a2c420-741f-788d-ad4a-54e6b678c34d`. Der Bildvergleich erfolgte zuvor im Prüfpaket. |
| Ordner nach Neustart kontrollieren | Prüfdaten entfernt | Der Prüfordner fehlt. | BESTANDEN | USB-Kontrolle. |
