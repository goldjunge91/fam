# Apple Watch für Scrappy 1.0 · fam-rvzb.2.2

Die Aufnahmen zeigen die Einkaufsliste mit Beispieldaten. Die Prüfung umfasst keinen Abgleich mit einem iPhone.

## 2026-12-23 18:29:47 bis 18:31:17 UTC · Codex · fam-rvzb.2.2 · Start und Marktauswahl

- Codex nutzte `simctl` mit einem separaten Simulator für die Apple Watch Series 11 (46 mm), watchOS 26.5.
- [GitHub-Lauf 51335817320](https://github.com/goldjunge91/fam/actions/runs/51335817320), Profil `development-local`, Version 1.0 (1), Commit `ab69e1e0`.
- Die native Watch-App lief ohne lokale Codeänderungen und ohne drahtloses Update.
- Der Vergleich mit `4eec5144` (Produktion 155) ergab keine Änderungen unter `targets/watch` und `modules/fam-watch-connectivity`.
- Kein Konto, kein gekoppeltes iPhone, kein Backend. Codex verwendete lokale Beispieldaten ohne Haushaltskennung.
- Am 05.10.2026 bestätigte Marco [Einkauf und Abhaken](../2026-10/fam-6i69.md) sowie [Synchronisierung](../2026-10/fam-rcms.md). Die damalige Buildnummer fehlt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Simulator starten und Watch-App installieren | App startet | Simulator bereit um 18:30:32 UTC. Die App öffnete sich. | BESTANDEN | Separates Gerät. Build 155 selbst lief hier nicht. |
| Um 18:30:45 UTC die Uhrzeit für Aufnahmen setzen | 10:09 anzeigen | watchOS unterstützt den Befehl für die Statusleiste nicht. | BLOCKIERT | Werkzeugfehler 45. Bilder zeigen die Simulatorzeit. |
| Um 18:30:50 UTC die Liste als Startargument übergeben | Märkte anzeigen | Die App zeigte den Ladehinweis und bat um das Öffnen der iPhone-App. | FEHLGESCHLAGEN | Das Startargument erreichte den gemeinsamen Speicher nicht. Fehler im Testaufbau. |
| Um 18:31:17 UTC die Liste im gemeinsamen Speicher hinterlegen und neu starten | Märkte und offene Artikel anzeigen | Wochenmarkt 6, Bäckerei 2, Drogerie 3. Das dritte Feld lag teilweise außerhalb des Bildes. | BESTANDEN | Originalaufnahme lokal unter `.tmp/nh70-remote-1138/watch46-appstore/de-markets.png`. |

## 2026-12-23 18:35 UTC · Codex · fam-rvzb.2.2 · Marktauswahl DE und EN

- Apple Watch Series 11 (46 mm), watchOS 26.5, separater Simulator. Gleicher GitHub-Build 1.0 (1) wie um 18:31 UTC.
- Profil `development-local`, `ab69e1e0`, unveränderte native App ohne Update. Keine Anmeldung oder Serververbindung.
- Codex hinterlegte pro Sprache zwei Beispielmärkte ohne Haushaltskennung im gemeinsamen Speicher. Danach startete Codex die App mit der jeweiligen Sprache.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sprache Deutsch wählen und Marktauswahl aufnehmen | Zwei vollständige Einträge | Frischemarkt 6, Bäckerei 2 | BESTANDEN | Marktauswahl DE (lokal `screenshots/app-store/raw/de/apple-watch-series-11-46mm/03-stores.png`) |
| Sprache Englisch wählen und Marktauswahl aufnehmen | Beide Märkte vollständig zeigen | Green Market 6, Bakery 2. Die Bedienelemente blieben deutsch. | BESTANDEN | Marktauswahl EN (lokal `screenshots/app-store/raw/en/apple-watch-series-11-46mm/03-stores.png`). Der Code enthält feste deutsche Texte. |
| Separates Gerät im Device Hub auswählen | Markt antippen | Device Hub zeigte nur das Standardgerät. | BLOCKIERT | Kein Eingriff in bestehende Geräte. Keine Aussage über die Bedienbarkeit der App. |

## 2026-12-23 18:36 bis 18:38 UTC · Codex · fam-rvzb.2.2 · Liste und Fortschritt

- Apple Watch Series 11 (46 mm), watchOS 26.5, gleicher isolierter Simulator wie um 18:35 UTC.
- Codex kompilierte eine lokale Testkopie aus Commit `4eec5144` mit dem watchOS-Simulator-SDK 27.3.
- Versionsfelder 1.0 (1), separates Testpaket ohne EAS-Profil oder drahtloses Update. Kein Lauf des Produktionsbuilds 155.
- Die Testkopie setzt Markt und Scrollposition beim Start. Sie nutzt die unveränderten Zeilen, Texte und Datenmodelle der Watch-App.
- Der Test nutzte die lokalen Beispieldaten von 18:35 UTC ohne Konto, Haushaltskennung, iPhone oder Backend.
- Die Aufnahmen zeigen vorbereitete Zustände. Codex prüfte weder Tastenaktionen noch Datentransfer oder Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Markt voreinstellen und Liste öffnen | Zwei von acht Artikeln erledigt | Die Uhr zeigte „6 offen“, „2/8“ und „Letzter lokaler Stand“. | BESTANDEN | Fortschritt DE (lokal `screenshots/app-store/raw/de/apple-watch-series-11-46mm/02-progress.png`) und EN (lokal `screenshots/app-store/raw/en/apple-watch-series-11-46mm/02-progress.png`) |
| Erste Scrollposition über den Listenanker festlegen | Artikel anzeigen | Die Liste blieb oben. Die Aufnahme war identisch mit der Fortschrittsansicht. | FEHLGESCHLAGEN | Positionierung der Testkopie. Kein Fehlernachweis für die veröffentlichte Ansicht. |
| Ab 18:37 UTC eine konkrete Zeile mit SwiftUI ansteuern | Kategorie, Menge und Häkchen zeigen | Bei Start an der zweiten Zeile fehlte die Kategorie im sichtbaren Bereich. Die erste Zeile zeigte alle drei Merkmale. | BESTANDEN | Liste DE (lokal `screenshots/app-store/raw/de/apple-watch-series-11-46mm/01-list.png`) und EN (lokal `screenshots/app-store/raw/en/apple-watch-series-11-46mm/01-list.png`) |
| Testkopie ohne Vorauswahl öffnen | Marktauswahl wie im GitHub-Build | Frischemarkt 6, Bäckerei 2 | BESTANDEN | Für das dritte Store-Bild nutzte Codex den GitHub-Build von 18:35 UTC. |

Codex prüfte alle sechs PNG-Dateien auf 416 × 496 Pixel, sRGB und fehlende Transparenz.
Der Vergleich bestätigte identische RGB-Werte vor und nach dem Entfernen des ungenutzten Alphakanals.
Die [Beschreibungen](../../../app-store/APP_STORE_METADATA_DRAFT.md) ergänzen die zuvor gespeicherten Texte ausschließlich um die Watch-Funktionen.
