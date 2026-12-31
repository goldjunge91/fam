# Bonvarianten · fam-du8rp

Vorbefund vom 31.12.2026 auf Build 169 siehe [Lidl und Querformat](fam-mhnyw.md).

## 31.12.2026 03:01 bis 03:08 UTC · Codex · fam-du8rp · Bonvarianten

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- Diagnoseupdate `01a2ca0b-c051-7186-bcf4-a73115d5a6ff`, fünf ergänzende Skalierungen je Bild. Stand vor den beiden Korrekturen.
- 02:17 UTC war das Gerät unerreichbar. Die Werkzeugfreigabe scheiterte um 02:19 UTC. Ab 03:01 UTC gelang der Zugriff.
- Um 03:11 UTC bestätigte die USB-Kontrolle einen leeren Prüfordner ohne Arbeitskopien.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Verbindung um 02:17 UTC | Zugriff | Gerät unerreichbar | BLOCKIERT | Werkzeugproblem |
| 18 Bilder einlesen | 18 Ergebnisse | 18 Ergebnisse | BESTANDEN | Lokaler Bericht run169probe/k2report.json |
| Artikelpreise der Reihe nach prüfen | 18 Folgen | 4218 JPEG, 4220 JPEG und 4231 V2 HEIC weichen ab | FEHLGESCHLAGEN | 18 korrekte Endbeträge |
| Händler abgleichen | 18 Treffer | 16 Treffer | FEHLGESCHLAGEN | Zwei beschnittene 4231-Bilder |

## 31.12.2026 03:17 bis 03:21 UTC · Codex · fam-du8rp · Bonvarianten

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- [Prüfupdate 01a2ca19-98b8-7aa7-a01f-916df9fae3ab](https://expo.dev/accounts/goldjunge91/projects/fam/updates/a378c73b-7883-4293-a5d1-d969a807c92d).
- Bericht lokal unter run169again/k2report.json. Um 03:21:28 UTC bestätigte die USB-Kontrolle die Bereinigung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alle 18 Bilder mit Prüfsummen einlesen | 18 vollständige Ergebnisse | 18 Ergebnisse | BESTANDEN | Siehe lokaler Bericht |
| Preise und Endbeträge vergleichen | 218 Positionen und 18 Summen | Alle stimmen | BESTANDEN | Auch die drei zuvor fehlerhaften Varianten |
| Händler abgleichen | 18 Treffer | Alle stimmen | BESTANDEN | Zwei beschnittene EDEKA-Köpfe und Lidl bleiben Vorschläge |

## 31.12.2026 03:23 bis 03:27 UTC · Codex · fam-du8rp · Bonvarianten

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- Vorgesehenes [Paket 01a2ca20-9149-71cd-8932-9b513e2ed111](https://expo.dev/accounts/goldjunge91/projects/fam/updates/5ce50c95-71b9-407c-8505-d0da2a5b1574). Kein Start dieses Prüflaufs.
- Die Größenabfrage über den Bildlader speichert zusätzliche Kopien im SDImageCache. Der frühere USB-Check erfasste nur die Eingaben und Arbeitskopien.
- 550 Cache-Dateien stammen aus den Zeitfenstern der beiden letzten Läufe. Der nächste Lauf prüft die Bereinigung gesondert.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 18 Bilder über USB bereitstellen | 18 vollständige Dateien | Drei vollständig, vierte unvollständig. Zwei Wiederholungen scheiterten ebenfalls. | ABGEBROCHEN | CoreDevice 7000/11001, Fehler 28. Keine Bildauswertung. |
| Platz freigeben | Vier Prüfeingaben freigeben | Vier eigene Kopien auf je ein Byte verkleinert | BESTANDEN | USB-Kontrolle 03:27:39 UTC |

## 31.12.2026 03:30 bis 03:34 UTC · Codex · fam-du8rp · Bonvarianten

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- [Prüfpaket 01a2ca26-624b-75be-b66b-774663a3d920](https://expo.dev/accounts/goldjunge91/projects/fam/updates/298112fa-8e23-48b4-b405-761feec9178e). Start durch CoreDevice und Expo bestätigt.
- 16 lokale Bilder aus testbilder und zwei zusätzliche PNG von Kaufland und ALDI. Acht Einkäufe. Gleiche 18 Dateiprüfsummen wie um 02:08 UTC.
- Die Größenabfrage nutzt jetzt den lokalen Bilddecoder. Die Prüfung umfasst auch den separaten Bildcache.
- Vorabgleich um 03:31:16 UTC ohne Restdateien der letzten beiden Läufe. Der Bildlauf startete um 03:31:44 UTC.
- Lokaler Bericht run169check/k2report.json. Die App erhielt keine Referenztexte. Der Vergleich erfolgte anschließend auf dem Mac.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Frühere Kopien prüfen | Testkopien aus beiden letzten Läufen entfernen | 550 Cache-Dateien und vier Reste der Übertragung entfernt | BESTANDEN | Zuordnung nach Zeitfenster, Dateiname und Größe. Ältere Dateien ausgenommen |
| 18 Bilder einlesen und bereinigen | 18 Ergebnisse, keine Testreste | 18 Ergebnisse, keine neuen JPG oder PNG im Bildcache. Keine USB-Dateien und Arbeitskopien. | BESTANDEN | USB-Kontrolle 03:34:28 UTC |
| Alle Preise, Summen und Händler vergleichen | 218 Preise, 18 Summen und 18 Händler | Vollständige Übereinstimmung | BESTANDEN | Auch Mengen und Stückpreise stimmen zwischen den Varianten überein |

## 31.12.2026 03:37 bis 03:40 UTC · Codex · fam-du8rp · Bonvarianten

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- [Prüfpaket 01a2ca2c-b92e-7db1-a516-f1c6a093f3c0](https://expo.dev/accounts/goldjunge91/projects/fam/updates/a3ece084-ea13-46ba-a35c-a132497b49e6). CoreDevice und Expo bestätigten den Start.
- Dieselben 18 Bilder aus acht Einkäufen. Alle Prüfsummen stimmen mit dem früheren Lauf aus [fam-mhnyw](fam-mhnyw.md) überein.
- Lokaler Bericht run169fresh/k2report.json. Die Prüfung wertet Nachbarzeilen nach dem Namensvergleich aus.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bilder einlesen und bereinigen | 18 Ergebnisse und keine neuen Kopien | Alle Ergebnisse vorhanden. Keine neuen Cache-Bilder, USB-Dateien oder Arbeitskopien. | BESTANDEN | USB-Kontrolle 03:40:38 UTC |
| Artikel und Positionen prüfen | 218 sortierte Preise | 218 Treffer | BESTANDEN | 4218 JPEG 13, 4220 JPEG 5 und 4231 V2 HEIC 17 Positionen |
| Mengen und Stückpreise der Varianten mit den PNG vergleichen | Identische Werte | Alle neun Varianten stimmen überein | BESTANDEN | Bildweise Aufstellung in [fam-g23fg](fam-g23fg.md) |
| Händler und Endbeträge prüfen | Je 18 Treffer | Alle stimmen | BESTANDEN | Lidl und zwei EDEKA-Zuordnungen aus Layoutmerkmalen bleiben Vorschläge |
| Datum und Pfand prüfen | Drei belegte Daten, sonst Prüffeld. Lidl mit 0,50 EUR Pfand. | Alle drei Daten stimmen. 15 Felder offen zur Prüfung. Lidl 11,83 EUR einschließlich Pfand. | BESTANDEN | Keine Speicherung |

## 31.12.2026 03:41 UTC · Codex · fam-du8rp · Bonvarianten

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), preview-testflight, f36a657e mit lokalen Änderungen.
- [Reguläres iOS-Update 01a2ca30-16bd-7b17-af3b-cc10ab491b3d](https://expo.dev/accounts/goldjunge91/projects/fam/updates/c5a624f7-2c8c-44c9-9e02-dd36863054bb).
- Bestehende Demositzung. CoreDevice und Expo-Startzähler, keine Käufe oder Kontovorgänge. Keine Datenbankänderungen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Reguläre Vorschau laden und starten | Update ohne Prüfeinstieg | Ein erfolgreicher Start, kein Fehlstart | BESTANDEN | 03:41:40 UTC. Der erste Start diente dem Download. |
| App-Paket über USB mit lokalem Export vergleichen | Identische Bytes | Gleichheit bestätigt | BESTANDEN | Die Bildserie lief vorher. Nur Testmodul und Startaufruf unterscheiden die Quellstände. |

Alle 354 Tests zur Bonverarbeitung bestanden. TypeScript, Biome und die Git-Differenzprüfung bestanden.
Die Gegenproben ohne Korrekturen scheiterten bei elf Prüfungen zur Erkennung, zwei zum Bildzugriff und einer zur Reihenfolge.
