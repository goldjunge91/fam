# Artikelnamen · fam-g23fg

Vorbefund vom 31.12.2026 auf Build 169 siehe [Lidl und Querformat](fam-mhnyw.md).

## 31.12.2026 03:01 bis 03:08 UTC · Codex · fam-g23fg · Artikelnamen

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
| Lidl zeichengetreu abgleichen | 5 Namen | 2 Treffer | FEHLGESCHLAGEN | Positionen 1, 2 und 4 markiert. Erste Position zeigt zweiten Namen. |
| Acht PNG abgleichen | 98 Namen | 89 Treffer | FEHLGESCHLAGEN | Neun Abweichungen markiert |
| Übrige Bilder abgleichen | 115 Namen | 88 Treffer | FEHLGESCHLAGEN | Zusätzliche und fehlende Positionen erschweren den Vergleich. |

## 31.12.2026 03:17 bis 03:21 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- [Prüfupdate 01a2ca19-98b8-7aa7-a01f-916df9fae3ab](https://expo.dev/accounts/goldjunge91/projects/fam/updates/a378c73b-7883-4293-a5d1-d969a807c92d).
- Bericht lokal unter run169again/k2report.json. Um 03:21:28 UTC bestätigte die USB-Kontrolle die Bereinigung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alle 18 Bilder mit Prüfsummen einlesen | 18 vollständige Ergebnisse | 18 Ergebnisse | BESTANDEN | Siehe lokaler Bericht |
| Lidl prüfen | 5 Namen | 4 Treffer | FEHLGESCHLAGEN | Position 2 enthält zusätzliche Zeichen |
| Acht PNG prüfen | 89 bisherige Treffer erhalten | 89 von 98 exakt | BESTANDEN | Neun Abweichungen markiert |
| Alle Namensabweichungen markieren | Jede Abweichung sichtbar im Modell | 183 von 218 exakt, 34 von 35 Abweichungen markiert | FEHLGESCHLAGEN | Einheitenzeichen beim zweiten JPEG ohne Hinweis |

## 31.12.2026 03:23 bis 03:27 UTC · Codex · fam-g23fg · Artikelnamen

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

## 31.12.2026 03:30 bis 03:34 UTC · Codex · fam-g23fg · Artikelnamen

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
| Lidl prüfen | Fünf exakte Namen | Fünf Treffer | BESTANDEN | Gegen die unabhängige Abschrift |
| Namen aller Varianten prüfen | Alle Abweichungen markiert | 184 von 218 Namen exakt. 33 von 34 Abweichungen markiert. | FEHLGESCHLAGEN | Bei 4219 JPEG fehlt der Hinweis an Position 15. Die Nachbarzeile ändert sich erst im Namensvergleich. |

## 31.12.2026 03:37 bis 03:40 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- [Prüfpaket 01a2ca2c-b92e-7db1-a516-f1c6a093f3c0](https://expo.dev/accounts/goldjunge91/projects/fam/updates/a3ece084-ea13-46ba-a35c-a132497b49e6). CoreDevice und Expo bestätigten den Start.
- Dieselben 18 Bilder aus acht Einkäufen. Alle Prüfsummen stimmen mit dem früheren Lauf aus [fam-mhnyw](fam-mhnyw.md) überein.
- Lokaler Bericht run169fresh/k2report.json. Die Prüfung wertet Nachbarzeilen nach dem Namensvergleich aus.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bilder einlesen und bereinigen | 18 Ergebnisse und keine neuen Kopien | Alle Ergebnisse vorhanden. Keine neuen Cache-Bilder, USB-Dateien oder Arbeitskopien. | BESTANDEN | USB-Kontrolle 03:40:38 UTC |
| Lidl gegen Abschrift prüfen | 5 exakte Namen | 5 Treffer | BESTANDEN | Beide überlappenden Zeilen und Position 4 stimmen jetzt |
| Acht PNG mit dem früheren Stand vergleichen | 89 exakte Treffer erhalten | Dieselben 89 von 98 | BESTANDEN | Kein früherer Treffer verloren |
| Namensabweichungen markieren | Jede Abweichung im Prüfmodell erkennbar | 34 von 34 markiert | BESTANDEN | Auch Position 15 bei 4219 JPEG |
| Alle Namen zeichengetreu vergleichen | 218 identisch | 184 identisch | FEHLGESCHLAGEN | 34 Abweichungen zählen als Fehler. Keine Korrektur aus Referenzdaten. |

Die App markierte insgesamt 163 Zeilen. Der Hinweis gilt für die gesamte Zeile und kann auch andere Felder betreffen.
Die Tabelle nennt pro Bild alle abweichenden Positionen. Jede genannte Position trägt einen Prüfhinweis.

| Bild | Händler | Positionen | Exakte Namen | Abweichende Positionen |
|---|---|---|---|---|
| 4365 HEIC | LIDL | 5 | 5 | keine |
| 4218 PNG | EDEKA | 13 | 13 | keine |
| 4219 PNG | EDEKA | 19 | 17 | 14, 15 |
| 4220 PNG | ROSSMANN | 5 | 4 | 2 |
| 4231 PNG | EDEKA | 17 | 17 | keine |
| 4232 Zoom 1 PNG | EDEKA | 5 | 4 | 2 |
| 4232 Zoom 2 PNG | EDEKA | 5 | 4 | 2 |
| 4361 PNG | KAUFLAND | 17 | 14 | 10, 13, 17 |
| 4363 PNG | ALDI | 17 | 16 | 16 |
| 4218 JPEG | EDEKA | 13 | 13 | keine |
| 4219 JPEG | EDEKA | 19 | 14 | 7, 13, 14, 15, 17 |
| 4220 JPEG | ROSSMANN | 5 | 3 | 2, 3 |
| 4231 V2 HEIC | EDEKA | 17 | 13 | 2, 10, 11, 16 |
| 4231 V2 1 HEIC | EDEKA | 17 | 13 | 2, 6, 11, 16 |
| 4231 V2 1 JPG | EDEKA | 17 | 13 | 2, 3, 11, 16 |
| 4231 V2 2 JPG | EDEKA | 17 | 13 | 2, 6, 11, 16 |
| 4232 Zoom 1 JPG | EDEKA | 5 | 4 | 2 |
| 4232 Zoom 2 JPG | EDEKA | 5 | 4 | 2 |


## 31.12.2026 03:41 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), preview-testflight, f36a657e mit lokalen Änderungen.
- [Reguläres iOS-Update 01a2ca30-16bd-7b17-af3b-cc10ab491b3d](https://expo.dev/accounts/goldjunge91/projects/fam/updates/c5a624f7-2c8c-44c9-9e02-dd36863054bb).
- Bestehende Demositzung. CoreDevice und Expo-Startzähler, keine Käufe oder Kontovorgänge. Keine Datenbankänderungen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Reguläre Vorschau laden und starten | Update ohne Prüfeinstieg | Ein erfolgreicher Start, kein Fehlstart | BESTANDEN | 03:41:40 UTC. Der erste Start diente dem Download. |
| App-Paket über USB mit lokalem Export vergleichen | Identische Bytes | Gleichheit bestätigt | BESTANDEN | Die Bildserie lief vorher. Nur Testmodul und Startaufruf unterscheiden die Quellstände. |

Alle 354 Tests zur Bonverarbeitung bestanden. TypeScript, Biome und die Git-Differenzprüfung bestanden.
Die Gegenproben ohne Korrekturen scheiterten bei elf Prüfungen zur Erkennung, zwei zum Bildzugriff und einer zur Reihenfolge.

## 31.12.2026 03:58 bis 04:02 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- Lokale Bilder per USB, Galerieimport und Prüfmodell. Bestehende Demositzung ohne Konto- oder Backendzugriff im Test. Keine Speicherung.
- Vorbefund um 03:40 UTC mit 184 von 218 Namen. Die Zuordnung vergleicht jeden Namen zeichengetreu mit der Referenz derselben Position.
- [Diagnosepaket](https://expo.dev/accounts/goldjunge91/projects/fam/updates/d755aa2b-edda-4a20-b869-83967811b999), iOS `01a2ca3f-a06d-741e-9304-a13e518cb4c2`. Ein Syntaxfehler im lokalen Prüfexport erforderte vorab einen zweiten Export.
| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 18 vollständige Bilder mit Google ML Kit bis zum Prüfmodell verarbeiten | 218 identische Namen | 184 Treffer. Alle 34 Abweichungen markiert. | FEHLGESCHLAGEN | Lokaler Bericht run169audit. Zusätzliche Lesungen mit ML Kit und Apple Vision beeinflussten die Auswahl nicht. Keine Sichtprüfung der Oberfläche. |
| Händler, Datum, Preise und Gesamtsumme vergleichen | Je 18 Übereinstimmungen | Je 18 Treffer | BESTANDEN | USB-Prüfordner danach leer. |

## 31.12.2026 04:06 bis 04:11 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- Lokale Bilder per USB, Galerieimport und Prüfmodell. Bestehende Demositzung ohne Konto- oder Backendzugriff im Test. Keine Speicherung.
- Vorbefund um 03:40 UTC mit 184 von 218 Namen. Die Zuordnung vergleicht jeden Namen zeichengetreu mit der Referenz derselben Position.
- [Zweiter Diagnoselauf](https://expo.dev/accounts/goldjunge91/projects/fam/updates/195344a6-d17e-497f-90ea-43a144f76e86), iOS `01a2ca47-41f1-72e3-bb17-c257d49cea57`. Der erste lokale Export scheiterte am Prüfeinstieg. Der zweite gelang nach der Korrektur.
| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 18 vollständige Bilder erneut mit Google ML Kit bis zum Prüfmodell verarbeiten | 218 identische Namen | 184 Treffer. Alle 34 Abweichungen markiert. | FEHLGESCHLAGEN | Lokaler Bericht run169extra. Kontrast und geänderte Seitenverhältnisse liefern zusätzliche Lesungen. Die Auswahl blieb hier unverändert. Keine Sichtprüfung der Oberfläche. |
| Händler, Datum, Preise und Gesamtsumme vergleichen | Je 18 Übereinstimmungen | Je 18 Treffer | BESTANDEN | USB-Prüfordner danach leer. |

## 31.12.2026 04:16 bis 04:21 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- Lokale Bilder per USB, Galerieimport und Prüfmodell. Bestehende Demositzung ohne Konto- oder Backendzugriff im Test. Keine Speicherung.
- Vorbefund um 03:40 UTC mit 184 von 218 Namen. Die Zuordnung vergleicht jeden Namen zeichengetreu mit der Referenz derselben Position.
- [Erster Korrekturlauf](https://expo.dev/accounts/goldjunge91/projects/fam/updates/f6df01d1-fe94-4cc0-b0db-8ebda7c78ef3), iOS `01a2ca50-8a07-7442-982b-40b43602d8eb`. Google ML Kit und Apple Vision. Zusätzliche Einzelzeilen versuchsweise separat gelesen.
| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 18 vollständige Bilder erneut bis zum Prüfmodell verarbeiten | 218 identische Namen | 200 Treffer. Alle 18 Abweichungen markiert. | FEHLGESCHLAGEN | Lokaler Bericht run169batch. 16 zusätzliche Treffer ohne Verluste. Zwölf Abweichungen betreffen Leerzeichen. Keine Sichtprüfung der Oberfläche. |
| Händler, Datum, Preise, Mengen und Summen vergleichen | Werte bleiben gleich | 18 Übereinstimmungen | BESTANDEN | USB-Prüfordner danach leer. |

## 31.12.2026 04:27 bis 04:31 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- Lokale Bilder per USB, Galerieimport und Prüfmodell. Bestehende Demositzung ohne Konto- oder Backendzugriff im Test. Keine Speicherung.
- Vorbefund um 03:40 UTC mit 184 von 218 Namen. Die Zuordnung vergleicht jeden Namen zeichengetreu mit der Referenz derselben Position.
- [Zweiter Korrekturlauf](https://expo.dev/accounts/goldjunge91/projects/fam/updates/6ff4aba7-3ac5-467c-a0a1-d117b26e6de5), iOS `01a2ca5a-5995-7f8d-bd6d-61323dc71ee1`. Google ML Kit und Apple Vision. Der erste lokale Export startete vor Abschluss der Vorbereitung. Die Wiederholung gelang.
| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alle 18 vollständigen Bilder bis zum Prüfmodell verarbeiten | 218 identische Namen | 204 Treffer. Alle 14 Abweichungen markiert. | FEHLGESCHLAGEN | 20 zusätzliche Treffer gegenüber 03:40 ohne Verluste. Zwölf Abweichungen betreffen Leerzeichen. Keine Sichtprüfung der Oberfläche. |
| Händler, Datum, Preise, Mengen und Summen vergleichen | Werte bleiben gegenüber 03:40 gleich | 18 Übereinstimmungen | BESTANDEN | Vergleich der unveränderten Eingaben und Ergebnisse auf dem Mac. |
| USB-Prüfdateien entfernen | Keine Übertragungsreste oder Arbeitskopien | 05:54 UTC keine Dateien dieses Laufs mehr | BESTANDEN | Nach der Unterbrechung standen noch zwei Steuer- und Ergebnisdateien im Cache. Die App entfernte beide per USB-Bestätigung. |

Die übrigen Unterschiede betreffen einen abgekürzten Namensanfang und die Verwechslung eines kleinen L mit einer Eins. Der Vergleich zählt auch Leerzeichen. Die Referenz blieb unverändert.

## 31.12.2026 05:54 bis 06:02 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- Nachtrag zum Vergleich um 04:31 UTC. Die automatische Freigabe blockierte zuerst den Export der regulären Vorschau wegen fehlenden Guthabens. Die erneute Freigabe gelang.
- [USB-Bereinigung](https://expo.dev/accounts/goldjunge91/projects/fam/updates/3af10384-d370-4e37-9016-7fa5a082790c), iOS `01a2caae-033a-7253-be95-c4e9555a9926`. [Reguläre Vorschau](https://expo.dev/accounts/goldjunge91/projects/fam/updates/e4d24993-838f-4125-8764-b96659b1062c), iOS `01a2cab0-17f0-7abd-8a49-a03dc6b3ae1b`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bildcache und USB-Prüfordner kontrollieren und bereinigen | Alte Bildkopien entfernen | 437 ältere Cachebilder entfernt. Danach null Bilder im Cache. Keine USB-Reste. | BESTANDEN | Name, Größe und Zeit verglichen. Zwei fremde leere Dateien im temporären Verzeichnis blieben erhalten. |
| Vorschau ohne Prüfeinstieg starten und Paket vergleichen | Identischer Export | Ein erfolgreicher Start, null Fehlstarts. Paket stimmt bytegenau überein. | BESTANDEN | Die App legte beim Start einen Cacheeintrag unter einem früheren Namen neu an. Kein weiterer Bonlauf. |
| Lokale Prüfausgaben entfernen | Keine zugeordneten Kopien oder temporären Vergleiche | Arbeitskopien, Bildausschnitte, Rohberichte und Exportcaches entfernt | BESTANDEN | Originalbilder und Referenzen blieben erhalten. |

## 31.12.2026 06:08 bis 06:15 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit und Apple Vision bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- [USB-Diagnose](https://expo.dev/accounts/goldjunge91/projects/fam/updates/035459a5-c0b2-4c39-8518-ab9aba1afb8d), iOS `01a2cab9-5cc2-74a9-a32c-710e9da6aee6`. Erkennung wie um 04:31 Uhr. Die Auswertung prüft beide Referenzstände.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alle fünf 4231-Varianten und beide Formate beider 4232-Zoomstufen visuell vergleichen | Abschrift folgt Aufdruck | Die Punkte belegen je eine Zeichenstelle. Keine zusätzliche Stelle vor oder nach dem Punkt. | BESTANDEN | Siehe [Bildabgleich](../../../../testbilder/README.md). Der erste HEIC-Decoder scheiterte. Die lokale Dekodierung mit ImageMagick gelang. |
| 18 vollständige Bilder erneut einlesen | 218 identische Namen | 204 nach alter und 214 nach geprüfter Abschrift | FEHLGESCHLAGEN | Die alte Auswertung übersah zwei zusätzliche Leerzeichen im PNG. Zwei Zeichenfehler bleiben ebenfalls bestehen. |
| Preise, Mengen, Händler, Datum und Summen prüfen | Übereinstimmung | 18 passende Ergebnisse | BESTANDEN | Keine Abweichung zwischen den Varianten. USB-Dateien und Arbeitskopien anschließend entfernt. |

## 31.12.2026 06:20 bis 06:25 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- USB, Galerieimport und Google ML Kit und Apple Vision bis zum Prüfmodell. Keine Sichtprüfung der Oberfläche, kein Speichern und kein Backendzugriff im Test.
- Freigegebene Demositzung ohne Kontoaktion. Vergleich mit lokalen Referenzen und unabhängiger Lidl-Abschrift. Keine Rohdaten im Bericht.
- [iOS-Prüfpaket](https://expo.dev/accounts/goldjunge91/projects/fam/updates/5ef4c007-3590-424b-8978-bab6138dabd0), iOS `01a2cac2-230b-712c-ae9f-2629e7b01eb3`. Vergleich mit dem Lauf um 06:08 UTC.
- Die App vergleicht Zeichenformen und Zeilenbreiten anhand desselben Bons. Nur der lokale Vergleich kennt die Sollnamen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 18 Originaldateien per USB einlesen und Namen in Reihenfolge vergleichen | 218 identische Namen einschließlich Leerzeichen | 218 von 218 | BESTANDEN | Prüfung aller Namen vor der Anzeige und im Prüfmodell. Die ältere Abschrift ergibt 204 von 218. |
| 4361 PNG und 4219 JPEG prüfen | Gedrucktes Kürzel und Literzeichen | `KLC.Puddingpulver` und `Herz.Apfelsaft 1l` | BESTANDEN | Zeilen 13 und 15. Beide Namen stimmen jetzt. |
| In 4231 PNG die Leerzeichen prüfen | Zeilen 11 und 16 ohne Lücke vor dem Punkt | `Bio E.Landbr.Kern.` und `Herz.Mi.Rispentom.` | BESTANDEN | Die beiden übrigen Fehler aus dem Kontrolllauf entfallen. |
| Händler, Preise, Mengen, Summen und Datum abgleichen | Keine Verschlechterung | Gleiche Werte wie beim Kontrolllauf | BESTANDEN | Drei Bilder mit Datum. Bei 15 Bildern blieb die Datumsprüfung aktiv. |

| Bildgruppe | Dateien | Passende Namen |
|---|---:|---:|
| 4218 | 2 | 26/26 |
| 4219 | 2 | 38/38 |
| 4220 | 2 | 10/10 |
| 4231 | 5 | 85/85 |
| 4232, beide Zoomstufen | 4 | 20/20 |
| 4361 und 4363 | 2 | 34/34 |
| 4365 | 1 | 5/5 |

Wie im Kontrolllauf markiert die App 163 Zeilen zur Prüfung. Der Hinweis gilt für alle Felder der jeweiligen Zeile.
Die USB-Prüfung bestätigte nach dem Neustart null Testdateien, null Bonkopien und null Bilder im Bildcache.
Zwei ältere leere Dateien im temporären Verzeichnis blieben erhalten.
Die lokale Prüfung bestand mit 367 Tests, TypeScript und Biome. Ohne die Korrekturen schlugen drei gezielte Tests fehl.

## 31.12.2026 06:25 bis 06:27 UTC · Codex · fam-g23fg · Artikelnamen

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (169), iOS-Vorschau `preview-testflight`, f36a657e mit lokalen Änderungen.
- Freigegebene Demositzung. USB-Prüfung des App-Starts und der Dateien. Keine Kontoaktion oder Prüfung des Backends.
- [Reguläre Vorschau](https://expo.dev/accounts/goldjunge91/projects/fam/updates/6bd55b3d-47e4-4cce-8e7e-131c52e83892), iOS `01a2cac6-c72a-760f-8b15-37f35bcc3fd7`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorschau starten und Paket abgleichen | Regulärer Start ohne Prüfeinstieg | Ein Start, null Fehlstarts. App-Paket stimmt bytegenau mit dem Export überein. | BESTANDEN | Identischer Erkennungscode wie beim Lauf mit 218 Treffern. Keine erneute Bilderkennung nach der Bereinigung. |
| Cache und Arbeitsordner prüfen | Keine Testbilder oder USB-Reste | Null Bonkopien und null USB-Dateien | BESTANDEN | Die App legte beim Start um 06:26:03 UTC ein neues Cachebild an. Keine passende Testbildgröße. |
| Lokale Testdaten bereinigen | Keine zugehörigen Bildausschnitte, Rohberichte oder Testcaches | Entfernung bestätigt | BESTANDEN | Einschließlich älterer Testcaches. Ursprüngliche Eingabedateien und Referenzen blieben erhalten. |
