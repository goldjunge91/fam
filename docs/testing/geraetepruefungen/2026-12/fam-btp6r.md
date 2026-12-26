# Watch nach Installationswechsel · fam-btp6r

Der Sender hält den letzten Stand vor. Er sendet ihn erneut, sobald die aktive Sitzung die gekoppelte Watch-App erkennt.

## 2026-12-26 05:14 bis 05:17 UTC · Codex · fam-btp6r · Automatischer Versand

- [Vorbefund vom 25.12.](fam-wh1bu.md) um 06:34 und 06:44 UTC. iPhone 12 mini und Watch Series 11 im Simulator.
- iOS 26.2 und watchOS 26.5, Scrappy 1.0 (1), development-local, `8f348e26`. Die Installationserkennung scheiterte zweimal.
- [Späterer Lauf](fam-vwy0m.md) um 07:21 bis 07:29 UTC. Der Austausch gelang nach einer erneuten Installation.
- Aktueller Arbeitsbaum mit lokaler Swift-Änderung. Keine neue App, kein Backend, kein Konto und kein Update.
- [Prüfskript](../../../../scripts/qa/watch-reconnect.py) mit dem iOS-Simulator-SDK 27.3 und simulierten Systemmeldungen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Swift-Sender gegen WatchConnectivity prüfen | Schnittstelle gültig | Typprüfung bestanden. | BESTANDEN | Kein App-Build. |
| Zwei Änderungen bei fehlender Installation senden. Installation erkennen lassen | Nur neueste Liste senden | Nach der Erkennung kam ausschließlich der letzte Stand an. | BESTANDEN | Echte Sendelogik und Warteschlange, simulierte Sitzung. |
| Entkoppeln, deaktivieren, aktivieren und fremde Sitzung melden | Keine unzulässigen Übertragungen | Erst die eigene aktive Verbindung löste den Versand aus. | BESTANDEN | Insgesamt sechs Prüfungen. |
| Früheren Sender aus Git isoliert prüfen | Test erkennt die fehlende Aktualisierung | Der Versand nach dem Installationswechsel fehlte. | BESTANDEN | [Gegenprobe](../../../../scripts/qa/household-regression.py) ohne Änderung des Arbeitsbaums. |

Der Lauf bestätigt die Reaktion auf die Meldung. Ob das betroffene Simulatorpaar diese Meldung liefert, bleibt offen.

## 2026-12-26 05:40 und 05:56 UTC · Codex · fam-btp6r · Installierter Sender

- Geräteauskunft mit Simulatorverwaltung und Symbolprüfung der installierten App. Kein Backendzugriff.
- iPhone 12 mini, iOS 26.2, Scrappy 1.0 (1), development-local. Nativer Commit und Update unbekannt.
- Gekoppelte Apple Watch Series 11 (46 mm), watchOS 26.5, ausgeschaltet. Installierte Watch-Version ungeprüft.
- Arbeitsbaum `8f348e26` mit lokaler Änderung am Swift-Sender vom 26.12. um 05:12:33 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gerätepaar, Paket und eingebettete Bibliothek ermitteln | Korrigierter Sender installiert | Die Bibliothek `fam.debug.dylib` stammt vom 25.12. um 04:46:57 UTC. | BLOCKIERT | Die Symbolprüfung fand die Aktivierung, aber keine eigene Methode für den geänderten Installationsstatus. Der Methodenname allein kommt auch im Systemprotokoll vor. |
| Installation erneut erkennen lassen | Letzter Stand ohne weitere Eingabe | Das vorhandene Paket erlaubt keine Prüfung der Korrektur. | BLOCKIERT | Kein Build, keine Neuinstallation. Die sechs simulierten Fälle bleiben getrennt. |

## 2026-12-26 06:00 UTC bis 06:02 UTC · Codex · fam-btp6r · Wiederholbare Paketprüfung

- Gleiches Simulatorpaar wie um 05:56 UTC. iOS 26.2, watchOS 26.5, Scrappy 1.0 (1), development-local.
- Arbeitsbaum `8f348e26`, lokaler Swift-Stand vom 26.12. Nativer Commit und Update unbekannt. Kein Backendzugriff.
- [Paketprüfung](../../../../scripts/qa/simulator.py) über Simulatorverwaltung und Swift-Symbole. Keine Installation oder Änderung der Kopplung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 06:00 UTC installierte Bibliothek und lokale Pakete prüfen | Passender Sender verfügbar | Das jüngste der drei lokalen Simulatorpakete stammt vom 25.12. | BLOCKIERT | Geprüft unter `build`, `ios/build`, `.agents/evidence` und `.tmp`. |
| Eigene Methoden von Systemverweisen trennen | Methode der privaten Swift-Klasse erkennbar | Der erste Filter übersah private Klassennamen. | FEHLGESCHLAGEN | Fehler im Prüfskript. Keine Aussage zur Übertragung. |
| 06:01:49 UTC Prüfung mit korrigiertem Filter wiederholen | Bekannten alten Sender erkennen | Aktivierung vorhanden. Eigene Methode für den Installationswechsel fehlt. | BESTANDEN | Lokaler Bericht `.tmp/household-qa/20261226T060149Z-toef17h7/watch-pair.json`. 13 Skripttests bestanden. Gegenprobe scheiterte wie erwartet. |
| 06:02:40 UTC gekoppeltes Paar und Paket abgleichen | Korrigierter Sender verfügbar | Weiterhin Bibliothek vom 25.12. um 04:46:57 UTC. | BLOCKIERT | Keine Änderung des Paars oder der Installation. |

## 2026-12-26 08:28 bis 08:36 UTC · Codex · fam-btp6r · Installationswechsel am Simulatorpaar

- Device Hub mit iPhone 12 mini unter iOS 26.2 und Apple Watch Series 11 (46 mm) unter watchOS 26.5.
- [GitHub-Lauf 51912332476](https://github.com/goldjunge91/fam/actions/runs/51912332476), Artefakt `17899368318`, Commit `dae8d4ca`.
- Beide Simulator-Apps tragen Version 1.0 und Build 1. Entwicklungsprofil mit lokalem Metro vom selben Commit. Kein zusätzliches Update.
- Die Probe nutzte den echten Swift-Sender und den lokalen Watch-Speicher. Beide Testlisten hatten keine Haushaltszuordnung.
- Der Backend-Abgleich blieb unverändert. Kein Schreibzugriff auf Einkaufsartikel. Das Watch-Testgerät enthielt vorher eine leere Liste.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 08:28 bis 08:30 UTC Simulatorpaket installieren und Sender prüfen | Eigene Methode für den Installationswechsel | Die Prüfung fand die Methode. Beide Debug-Bibliotheken stimmen bytegenau mit dem GitHub-Paket überein. | BESTANDEN | Vergleich vor der Probe um 08:33:41 UTC. |
| Nur die Watch-App entfernen. Liste A und danach B über den App-Sender bereitstellen | Beide Aufrufe bei fehlender Installation | Um 08:33:49 UTC bestätigte die Simulatorverwaltung die fehlende App. Auch fünf Sekunden nach den Aufrufen fehlte sie. | BESTANDEN | Verschiedene Artikelkennungen mit derselben eindeutigen Laufnummer. |
| Watch-App erneut installieren und öffnen. Keine weitere Liste senden | Nur B trifft ein | Start um 08:34:00 UTC. Um 08:34:01 UTC enthielt der Watch-Speicher ausschließlich die aktuelle Kennung von B. | BESTANDEN | Die iPhone-Sitzung blieb geöffnet. Kein erneuter Versand durch die Teststeuerung. |
| „Ohne Markt“ öffnen und zum Artikel scrollen | B mit zwei Stück und aktiver Verbindung | Anzeige „QA 161 B“, „2 Stück“ und „iPhone verbunden“. | BESTANDEN | Ein erster Aufruf scheiterte vor der Eingabe am Hilfsskript. Sichtprüfung erfolgreich. Die Texterkennung las „161B“ ohne Leerzeichen. |
| Ursprüngliche Liste erneut übertragen | Keine Testartikel mehr | Um 08:35:25 UTC bestätigte der Speicher die ursprüngliche Haushaltszuordnung und null Artikel. | BESTANDEN | Keine Änderung an der Kopplung. |

Lokaler Beleg `.tmp/household-qa/20261226T083617Z-3hxyqgw7/fam-btp6r.device.json`.
Die Prüfung bestätigt das Simulatorpaar. Eine physische Apple Watch gehörte nicht zu diesem Lauf.

## 2026-12-26 08:37:45 bis 08:38:55 UTC · Codex · fam-btp6r · Automatische Wiederholung

- Dasselbe Simulatorpaar und GitHub-Paket wie um 08:28 UTC. Scrappy 1.0 (1), Entwicklung, `dae8d4ca`.
- iPhone 12 mini unter iOS 26.2 und Watch Series 11 unter watchOS 26.5. Lokale Änderungen am Prüfskript.
- [Wiederholbarer Test](../../../../scripts/qa/README.md) mit bestehendem Testmitglied. Keine Änderung der gehosteten Einkaufsliste.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Testmitglied prüfen. Watch-App entfernen. Beide Listen senden. Watch-App neu installieren | Nur B ohne weitere Eingabe | Um 08:38:38 UTC beide Aufrufe ohne installierte App. Um 08:38:46 UTC ausschließlich B im Watch-Speicher. | BESTANDEN | Kein Neustart der iPhone-App. Neue eindeutige Testkennungen. |
| Leere Liste erneut übertragen | Ausgangszustand wiederhergestellt | Um 08:38:55 UTC leere Liste im ursprünglichen Haushalt bestätigt. | BESTANDEN | Lokaler Beleg `.tmp/household-qa/20261226T083745Z-tgo4e423/fam-btp6r.device.json`. |
