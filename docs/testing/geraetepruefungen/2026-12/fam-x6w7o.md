# Abo-Anzeige nach dem Kauf

Build 155 meldete trotz bestätigter Rechte eine fehlende Haushaltsfreigabe. Der lokale Stand prüft bei ausbleibender Bestätigung den gewählten Haushalt direkt.

## 2026-12-26 04:44 bis 04:51 UTC · Codex · fam-x6w7o · Plus und KI nach verzögertem Abgleich

- [Vorbefund vom 26.12.](fam-rvzb.2.md) um 04:36 bis 04:41 UTC. iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`.
- Auf 155 trat der Fehler nach Kauf und erneutem Versuch bei beiden Abos auf. Der App-Wechsel mit erneutem Öffnen korrigierte die Anzeige.
- Lokaler Arbeitsbaum `8f348e26` mit bestehenden Änderungen. Jest und Node 24.21.0 mit [Produktivfunktion](../../../../src/features/premium/household-entitlement-sync.ts) und React Query.
- Zwei getrennte Sitzungen auf der gehosteten Supabase. Der Lauf las die bestehenden Apple-Sandbox-Rechte mit den normalen Nutzerrechten.
- Simulator mit iPhone 12 mini, iOS 26.2. Scrappy 1.0 (1), development-local, Metro mit Arbeitsbaum. Nativer Commit unbekannt.
- Kein neuer Kauf und kein App-Update. Die abweichende Anzeige auf 155 bleibt bis zur Gerätewiederholung gesondert zu beurteilen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Diagnosedaten des Testkontos für den Kaufzeitraum aus Sentry abrufen | Ursache eingrenzen | HTTP 403. | BLOCKIERT | Die ursprüngliche Ursache des veralteten Stands auf 155 bleibt ungeklärt. |
| Lokalen Stand mit veralteten Daten, fehlendem Zugriff, Widerruf, Ablauf und Kontowechsel prüfen | Nur das bestätigte Recht im richtigen Haushalt erscheint | Alle 19 Tests bestanden. | BESTANDEN | [Tests](../../../../src/features/premium/household-entitlement-sync.test.ts). |
| Korrektur vorübergehend entfernen und dieselben Tests wiederholen | Die neuen Tests erkennen den alten Fehler | Fünf Tests scheiterten. Darunter beide Abos und der erneute Versuch. | BESTANDEN | 14 weitere Tests bestanden mit dem alten Stand. |
| Korrektur erneut einsetzen und acht betroffene Testsammlungen ausführen | Alle Prüfungen bestehen | 236 Tests bestanden. Typecheck und Biome bestanden. | BESTANDEN | Prüfungen umfassen beide Tarife, Kauf, Wiederherstellung, Assistent und Datenschutzhinweis. |
| Lokale Haushaltsdaten im Prüfprozess absichtlich als inaktiv liefern. Je Konto Plus und dann KI prüfen | Direkte Abfrage aktualisiert jeweils nur den gewählten Tarif | Um 04:50:44 UTC sahen Käufer und Mitglied jeweils zunächst Plus und danach beide Rechte im Prüfspeicher. | BESTANDEN | Echte Supabase-Abfrage mit dem Nutzerkonto. Lokale Datenbank und Standardabgleich im Prüfprozess simuliert. Kein Eingriff in die Rechte. |
| Im Simulator als zweites Mitglied Plus und KI öffnen | Beide Abos aktiv | „Plus ist aktiv“, „KI ist aktiv“ und jeweils „Gilt für alle aktuellen Haushaltsmitglieder.“ | BESTANDEN | Vorhandene Abos. Dieser Lauf belegt keinen neuen Kaufabschluss mit der Korrektur auf dem iPhone. |

## 2026-12-26 05:00 bis 05:03 UTC · Codex · fam-x6w7o · Ablauf und Sitzungswechsel

- Lokaler Arbeitsbaum und Testkonten wie oben. Jest und Node, kein neuer Kauf.
- Der Abgleich prüft auch das Ablaufdatum der lokalen Zeile und die Sitzung beim Lesen.
- Die bisherige Offline-Regel für den laufenden Zugriff bleibt unverändert.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abgelaufenes lokales Recht und neue Anmeldung des gleichen Kontos simulieren | Beide Fälle bestätigen keinen Kauf | Alle 21 Tests bestanden. | BESTANDEN | Typecheck bestanden. |
| Zusatzprüfungen entfernen | Beide neuen Tests erkennen den Fehler | Vier Tests scheiterten. Zwei davon übernahmen ungenutzte Testantworten. | FEHLGESCHLAGEN | Fehlende Trennung der simulierten Antworten. |
| Antworten vor jedem Test leeren und Rückbau erneut prüfen | Nur beide neuen Tests scheitern | Zwei erwartete Fehler, 19 Tests bestanden. | BESTANDEN | Ablauf und Sitzungswechsel ergaben jeweils fälschlich Erfolg. |
| Prüfungen erneut einsetzen. Gezielte Tests und Biome starten | Alle Prüfungen bestehen | 347 Tests in 17 Sammlungen bestanden. Biome prüfte 1.749 Dateien. | BESTANDEN | Enthält die zuvor einzeln gezählten 236 und 109 Tests. |
| Um 05:02:32 UTC den direkten Abgleich wiederholen | Beide Konten bestätigen beide Tarife | Alle vier Abfragen bestanden. | BESTANDEN | Echte Supabase, simulierter veralteter Gerätestand. Kein Kauf auf korrigierter Hardware. |

## 2026-12-26 05:13 bis 05:32 UTC · Codex · fam-x6w7o · Wiederholbare Käuferprüfung

Die beiden Apple-Käufe auf 155 sind bestätigt. Auf diesem Gerät trat anschließend der Anzeigefehler auf.

- [Originalbeleg](fam-rvzb.2.md) um 04:31:47 UTC für Plus und 04:40:12 UTC für KI. Beide Jahresprodukte in der Apple-Sandbox.
- [Prüfskripte](../../../../scripts/qa/README.md) mit lokalem Arbeitsbaum `8f348e26`, Node 24, Jest und vorhandenen Änderungen.
- Käufer als Administrator und separates Mitglied im selben Testhaushalt. RevenueCat und gehostete Supabase mit regulären Konten.
- [Dialogtests](../../../../src/features/premium/household-purchase-replay.test.tsx) mit echter Kaufansicht und PremiumProvider. Testantworten für Store, lokale Datenbank und Server.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Erster Testlauf mit den drei Testsammlungen | Prozess endet selbstständig | 37 Tests bestanden. Jest blieb nach dem Lauf aktiv. | ABGEBROCHEN | Nur den eigenen fertigen Testprozess beendet. Isolierten QueryClient eingerichtet. |
| Plus und KI direkt und mit „Erneut versuchen“ aktivieren | Anzeige wechselt ohne App-Wechsel. Kein zweiter Kauf | Alle vier Dialogtests bestanden. | BESTANDEN | Pro Fall genau ein simulierter Kauf. Nur der erneute Versuch löste eine simulierte Wiederherstellung aus. |
| Frühere Kaufabfrage aus Git in isolierter Kopie laden | Der Test entdeckt den Fehler | Alle vier Dialogtests scheiterten mit dem alten Modul. | BESTANDEN | Der Arbeitsbaum blieb unverändert. |
| Live-Abgleich um 05:15:53 UTC | Käufe und Haushaltsfreigabe getrennt bestätigen | RevenueCat bestätigte beide ursprünglichen Zeitpunkte. Beide Konten sahen beide Rechte. | BESTANDEN | Kein eigenes aktives Abo des Mitglieds. |
| Erster Gesamtlauf ab 05:17 UTC | Alle Prüfungen grün | Tests bestanden. Typisierung und Formatierung scheiterten. | FEHLGESCHLAGEN | Typ des React-Query-Symbols und Skriptformatierung korrigiert. |
| USB-Abfrage um 05:30:25 UTC | Installierten Stand feststellen | iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`. | BESTANDEN | Geladenes Update unbekannt. Die lokalen Änderungen fehlen im ursprünglichen Paket. |
| Kaufansicht auf korrigiertem Käufergerät prüfen | Geänderten App-Stand verwenden | Auf dem angeschlossenen Gerät lag nur 155 vor. | BLOCKIERT | Kein weiterer Apple-Kauf. Die bereits bestätigten Käufe behalten ihren Nachweis. |
| Lauf ab 05:30:37 UTC | Beide Systeme bestätigen denselben Stand | Lokale Tests, Typecheck und Biome grün. Live-Abgleich für Plus scheiterte. | FEHLGESCHLAGEN | Der erste Bericht unterscheidet die Einzelwerte noch nicht. |
| Um 05:32:16 UTC den Abgleich wiederholen | Beide Rechte bestätigt | RevenueCat meldete Plus um 05:31:47 UTC erneut. Beide Konten zeigten beide Rechte. | BESTANDEN | Die Verlängerung ersetzt keinen früheren Kaufbeleg. Ursache der kurzzeitigen Abweichung unklar. |

## 2026-12-26 05:32:41 bis 05:34:05 UTC · Codex · fam-x6w7o · Gesamtlauf

- Derselbe Arbeitsbaum mit korrigiertem Prüfablauf. Kein Kauf und kein neuer Geräteaufbau.
- Die [Prüfung](../../../../scripts/qa/household.py) wiederholt ausschließlich Leseabfragen bei abweichenden Rechten. Sie erhält den ersten Befund.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| `bun run qa:household all` starten | Lokale Tests und Anbieterabgleich bestehen | 120 Tests in zwölf App-Sammlungen und sechs Skripttests bestanden. Swift, Typecheck, Biome und Git-Prüfung bestanden. | BESTANDEN | Beide ursprünglichen Kaufzeitpunkte blieben im Bericht erhalten. |
| Beide Anmeldungen mit RevenueCat vergleichen | Dasselbe Recht für Käufer und Mitglied | Um 05:34:05 UTC Plus und KI für beide aktiv. Kein eigenes aktives Abo des Mitglieds. | BESTANDEN | Lokaler Bericht unter `.tmp/household-qa/20261226T053241Z-05zvxpuh/report.json`. |

## 2026-12-26 05:34:21 bis 05:35:51 UTC · Codex · fam-x6w7o · Einzelprüfungen und Käuferbericht

- Stand und Testkonten wie im Gesamtlauf. USB mit iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155).
- Profil production, `4eec5144`, geladenes Update unbekannt. Kein weiterer Kauf. Lokale Korrekturen bleiben im Arbeitsbaum.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einzelmodi `replay` und `regression` starten | Prüfungen bestehen und erkennen frühere Fehler | 37 Tests bestanden. Gegenprobe bestätigte die früheren Fehler. Beide Prozesse endeten selbstständig. | BESTANDEN | Teilmenge des Gesamtlaufs. |
| Modus `buyer` mit zusätzlichem Skripttest prüfen | Originalkäufe, laufende Abos und Geräteversion getrennt auswerten | Sieben Skripttests bestanden. Beide Käufe belegt, beide Rechte für beide Konten aktiv. Gerät weiter auf 155. | BESTANDEN | Lokaler Bericht `.tmp/household-qa/20261226T053548Z-f82jipm3/report.json`. Kein Nachweis der korrigierten Anzeige auf dem Gerät. |

## 2026-12-26 05:37:21 bis 05:39:29 UTC · Codex · fam-x6w7o · Kombinierter Ablauf

- USB am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`. Aktives Update unbekannt.
- Lokaler Arbeitsbaum `8f348e26` mit Korrekturen. Beide Testkonten, gehostete Supabase und Apple-Sandbox über RevenueCat.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| [Kombinierte Prüfung](../../../../scripts/qa/README.md) mit `bun run qa:household verify` ausführen | Kaufnachweise behalten und Anzeige getrennt bewerten | Beide ursprünglichen Käufe bestätigt. Beide Anzeigen auf 155 historisch fehlerhaft. Plus und KI für beide Konten aktiv. | BESTANDEN | USB bestätigt weiterhin 155. Kein weiterer Kauf. |
| Alten und aktuellen Code isoliert prüfen | Nur die alte Fassung zeigt die bekannten Fehler | Die Gegenprobe erkannte alle drei Fehler. 120 App-Tests und neun Skripttests bestanden. Swift, Typecheck, Biome und Git-Prüfung bestanden. | BESTANDEN | Lokaler Bericht `.tmp/household-qa/20261226T053721Z-smrubqka/report.md`. Keine Abnahme eines neuen Gerätestands. |

## 2026-12-26 05:40 bis 05:57 UTC · Codex · fam-x6w7o · Käufergerät und zweites Mitglied

- USB am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Zweites Mitglied auf dem iPhone 12 mini im Simulator mit iOS 26.2. Scrappy 1.0 (1), development-local.
- Metro mit lokalen Änderungen auf `8f348e26`. Nativer Commit und Update des Simulators unbekannt.
- Gehostete Supabase und RevenueCat, Versionen unbekannt. Bestehende Apple-Sandbox-Jahresabos des Administrators.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 05:40:39 Käufergerät und Konten prüfen | Keine doppelten Käufe | Build 155. Beide Konten hatten beide Rechte. Nur der Administrator hatte eigene Abos. | BESTANDEN | Letzte Verlängerungen 05:31:47 und 05:40:12. [Ursprüngliche Käufe](fam-rvzb.2.md) um 04:31:47 und 04:40:12. |
| 05:50 und 05:54 Mitglied vor und nach Haushaltssperre prüfen | Beide Tarife nach Wiederaufnahme aktiv | Beide Durchläufe bestätigten Plus und KI. Um 05:56:42 und 05:56:44 erneut bestätigt. | BESTANDEN | [Prüfablauf und Startprobleme](fam-17d5.md). Kein eigener Kauf des Mitglieds. |
| Käuferdialog mit lokalem Abgleich auf demselben iPhone prüfen | Bestätigung ohne App-Wechsel | Das installierte Paket enthält die lokale Korrektur nicht. | BLOCKIERT | Kein zweites Entwicklungspaket auf dem Käufergerät. Kein weiterer Kauf. |

## 2026-12-26 05:57:21 bis 05:59:32 UTC · Codex · fam-x6w7o · Gesamtprüfung mit Gerätebelegen

- [Gesamtlauf](../../../../scripts/qa/README.md) mit lokalem Arbeitsbaum `8f348e26`. Keine Änderung des installierten Pakets.
- USB, iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`. Update unbekannt.
- Gehostete Supabase und RevenueCat mit getrennten Konten und Apple-Sandbox. Dienstversionen unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Rollen und Abos neu abfragen | Mitglied erhält beide Tarife ohne eigenes Abo | Um 05:59:32 UTC beide Tarife bei beiden Konten aktiv. Beide Rollen korrekt. | BESTANDEN | Kein neuer Kauf. Die Zeitpunkte vom 26.12. blieben erhalten. |
| Gegenprobe und technische Prüfungen starten | Alte Fehler erkannt und korrigierter Stand grün | 120 App-Tests, zwölf Skripttests, sechs Swift-Fälle, Typecheck, Biome und Git-Prüfung bestanden. | BESTANDEN | Lokaler Bericht `.tmp/household-qa/20261226T055721Z-cyk1nwee/report.md`. |
| Gerätebelege dem Quellstand zuordnen | Drei passende Nachweise | [Rezeptprüfung](fam-17d5.md) bestanden. Käuferdialog und [Watch-Paar](fam-btp6r.md) fehlen. | BLOCKIERT | Rückgabewert 2. Die zehn technischen Prüfungen allein reichen nicht. |

## 2026-12-26 06:00 UTC · Codex · fam-x6w7o · Verfügbare Pakete

- USB am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Arbeitsbaum `8f348e26`. Keine Kontoaktion und kein Kauf. Bestehende Sandbox-Belege unverändert.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Installierte Apps und lokale Pakete auf einen passenden Entwicklungsclient prüfen | Korrigierter Käuferstand verfügbar | Nur Build 155 auf dem iPhone. Die lokalen Pakete betreffen den Simulator. | BLOCKIERT | [Geprüfte Ablageorte](fam-btp6r.md). |
| 06:02:40 UTC Paket und Kaufbelege erneut abgleichen | Korrigierter Käuferstand | USB bestätigte weiterhin 155. Beide Kaufzeiten blieben erhalten. | BLOCKIERT | Kein weiterer Kauf. |

## 2026-12-26 08:27 bis 08:39 UTC · Codex · fam-x6w7o · TestFlight und Paketvergleich

- iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`. Aktives Update unbekannt.
- Agent Device, App Store Connect, gehostete Supabase und RevenueCat. Zwei getrennte Testrollen und Apple-Sandbox.
- [Produktionslauf](https://github.com/goldjunge91/fam/actions/runs/51912338123) mit Commit `dae8d4ca`, Artefakt `17899328503`.
- Apple unterscheidet [App-Version](https://developer.apple.com/documentation/bundleresources/information-property-list/cfbundleshortversionstring) und [Buildnummer](https://developer.apple.com/documentation/bundleresources/information-property-list/cfbundleversion). Quellenabruf am 26.12.2026.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Versionsfelder aus allen vier Info.plist-Dateien der IPA lesen | Einheitliche Werte | Haupt-App, Siri, Widgets und Watch tragen jeweils Version 1.0 und Build 161. | BESTANDEN | Die beiden Archivwarnungen belegen keine Abweichung im fertigen Paket. Das Simulatorpaket trägt 1.0 (1). |
| 08:28:21 UTC Apple-Status prüfen | Interner Test verfügbar | 1.0 (161) gültig und intern im Test. Version 1.0 mit Build 155 weiterhin in der Prüfwarteschlange. | BESTANDEN | Keine Änderung der Einreichung. |
| 08:28:41 UTC beide Rollen prüfen | Beide Rechte geteilt | Beide Konten hatten Plus und KI. Nur das Käuferkonto hatte eigene Abos. | BESTANDEN | Letzte Sandbox-Verlängerungen um 07:31:47 und 07:40:12 UTC. |
| TestFlight öffnen und Update vorbereiten | Käufergerät mit 161 | Erste USB-Abfrage ohne Treffer. Netzwerkverbindung und später USB bestätigten 155. XCTest verlangte die Freigabe am Gerät. | BLOCKIERT | Nach der Bestätigung ließ sich TestFlight steuern. |
| Anmeldung starten | Zugriff auf den internen Test | Apple verlangte eine Bestätigung per E-Mail. Um 08:38 UTC neuen Code angefordert. | BLOCKIERT | Kein gespeichertes Passwort ausgewählt. Keine Kaufaktion auf 155. |

## 2026-12-26 08:41 bis 08:44 UTC · Codex · fam-x6w7o · Kontozuordnung und Gesamtprüfung

- USB am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- App Store Connect, RevenueCat und gehostete Supabase mit bestehenden Sandbox-Abos. Dienstversionen unbekannt.
- Arbeitsbaum `dae8d4ca` mit lokalen Änderungen am Prüfskript. Keine Änderungen an Apple-Konten oder Testgruppen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Empfänger des E-Mail-Codes mit den internen Testern vergleichen | Übereinstimmung | Die angezeigte Adresse entsprach keinem der beiden Einträge. | BLOCKIERT | Apple meldete für beide Tester `INSTALLED`. Dies belegt keine Installation von 161. |
| 08:41:51 bis 08:44:05 UTC Gesamtprüfung starten | Drei Gerätebelege | Rezept und Watch bestanden. Käufergerät weiterhin auf 155. Beide Tarife für beide Konten aktiv. | BLOCKIERT | 120 App-Tests, 13 Skripttests, sechs Swift-Fälle, Typecheck und Biome bestanden. Kein erneuter Kauf. |

Lokaler Bericht `.tmp/household-qa/20261226T084151Z-q50ardd7/report.md`. Rückgabewert 2 kennzeichnet die ausstehende Geräteabnahme.

## 2026-12-26 09:01:53 bis 09:05:03 UTC · Codex · fam-x6w7o · Beide Tarife wiederherstellen

Der Nutzer meldete TestFlight an und aktualisierte Scrappy. Die Einladungsadressen allein belegen das angemeldete Apple-Konto nicht.

- USB und XCTest am iPhone 11 Pro Max, iOS 27.0.1. Käuferkonto anhand des angemeldeten Profils geprüft.
- Scrappy 1.0, Build 161, TestFlight, production, `dae8d4ca`. Nachgeladenes Update unbekannt.
- Device Hub, iPhone 12 mini, iOS 26.2, Scrappy 1.0, Build 1, Simulator mit Metro auf `dae8d4ca`.
- Lokale Änderungen an Prüfskripten und Dokumentation. Gehostete Supabase und RevenueCat mit Apple-Sandbox. Dienstversionen unbekannt.
- Die [beiden Jahreskäufe auf 155](fam-rvzb.2.md) bleiben erhalten. Beide Rechte waren vor der Wiederherstellung aktiv.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 09:02:22 Käuferprofil und Plus öffnen. Käufe wiederherstellen. | Freigabe ohne App-Wechsel | 09:02:44 „Scrappy Plus ist jetzt für deinen Haushalt aktiv!“ und „✓ Plus aktiv“. | BESTANDEN | „Fertig“ brachte die Startseite zurück. |
| 09:03:08 Käuferprofil erneut prüfen. KI öffnen und Käufe wiederherstellen. | Freigabe ohne App-Wechsel | 09:03:30 „Scrappy AI ist jetzt für deinen Haushalt aktiv!“ und „✓ KI aktiv“. | BESTANDEN | Keine Meldung über fehlende Freigabe. Kein zweiter Versuch nötig. |
| 09:03:45 bis 09:04:02 Beide Konten und Tarife abgleichen | Rechte stimmen überein | Plus und KI für beide aktiv. Das Mitglied hatte keine eigenen Käufe. | BESTANDEN | Live-Abgleich vor und nach den Dialogen. |
| 09:04:09 Mitglied im Simulator prüfen | Beide Tarife aktiv | 09:04:57 Profil bestätigt. 09:04:59 Plus und 09:05:01 KI aktiv. | BESTANDEN | `bun run qa:household simulator` |
| Kauf aus inaktivem Zustand prüfen | Neuer Abschluss im selben Dialog | Beide Rechte bereits aktiv. Kein neuer Kauf. | BLOCKIERT | Die Wiederherstellung prüft den gemeinsamen Abgleich. Sie belegt keinen neuen Kauf auf 161. |

Lokale Berichte unter `.tmp/household-qa/` in `20261226T090153Z-t1weleqp`, `20261226T090345Z-7nsb4656` und `20261226T090408Z-bzcinu5a`.

## 2026-12-26 12:20:54 bis 12:21:22 UTC · Codex · fam-x6w7o · Wiederholung per Skript

Das [Prüfskript](../../../../scripts/qa/buyer_restore.py) wiederholte beide Dialoge vom Vormittag. Beide Rechte blieben aktiv.

- XCTest, iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0, Build 161, TestFlight production, `dae8d4ca`.
- Lokale Änderungen an Prüfskripten und Dokumentation. Aktives App-Update unbekannt.
- Käufer und Mitglied im selben Testhaushalt. Gehostete Supabase und RevenueCat mit Apple-Sandbox. Dienstversionen unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Aktive Rechte und Käuferprofil prüfen. Plus wiederherstellen. | Freigabe im selben Dialog | 12:21:06 Erfolgsmeldung und „✓ Plus aktiv“ | BESTANDEN | Kein App-Wechsel. |
| Profil prüfen. Zu KI wechseln und wiederherstellen. | Freigabe im selben Dialog | 12:21:19 Erfolgsmeldung und „✓ KI aktiv“ | BESTANDEN | Kein Kauf gestartet. |
| Beide Konten erneut prüfen | Beide Tarife im Haushalt aktiv | 12:21:22 beide aktiv. Mitglied ohne eigenen Kauf. | BESTANDEN | Serverabgleich. Letzte Sichtprüfung beim Mitglied um 09:05 UTC. |

Lokaler Beleg `.tmp/household-qa/20261226T122054Z-lyp1l4ag/fam-x6w7o.device.json`.

## 2026-12-26 12:22:07 bis 12:24:32 UTC · Codex · fam-x6w7o · Gesamtprüfung

Alle zehn technischen Prüfungen bestanden. Zwei der drei Gerätefälle sind vollständig belegt.

- `bun run qa:household verify`, USB-Abfrage am selben iPhone mit 1.0 (161). Teststand wie um 12:20 UTC.
- Gehostete Supabase und RevenueCat mit beiden Testkonten. Bestehende Gerätebelege für Watch und Rezept geprüft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alte Module aus `8f348e26` prüfen. Aktuellen Stand prüfen. | Alte Fehler erkennbar. Korrekturen bestehen. | Vier Kaufvarianten, zwei Bildarten und Watch-Versand erkannt. 120 App-Tests, 16 Skripttests und sechs Watch-Fälle grün. | BESTANDEN | Typecheck, Biome und Git-Prüfung bestanden. |
| Test der Berichtsauswertung gegen die frühere Fassung ausführen | Fehlender Nachweis zur Wiederherstellung fällt auf | 16 grün. Alte Fassung ohne `restore_passed` scheitert. Erneut 16 grün. | BESTANDEN | Die Kaufkriterien bleiben unverändert. |
| Belege mit Quellstand und Rechten abgleichen | Alle drei Gerätefälle vollständig | [Rezept](fam-17d5.md) und [Watch](fam-btp6r.md) bestanden. Beide Konten aktiv. Beide Wiederherstellungen bestätigt. | BLOCKIERT | Rückgabewert 2. Die unmittelbare Käuferanzeige nach einem neuen Abschluss fehlt für 161. |

Lokaler Bericht `.tmp/household-qa/20261226T122207Z-dp9vqbzt/report.md`.

## 2026-12-26 12:25:43 bis 12:27:40 UTC · Codex · fam-x6w7o · Kaufbereitschaft

Beide Konten meldeten weiterhin Plus und KI aktiv. Die Endzeiten für Plus unterschieden sich.

- USB am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0, Build 161, TestFlight production, `dae8d4ca`, App-Update unbekannt.
- [Prüfung vor dem Kauf](../../../../scripts/qa/buyer_checkout.py) mit lokalen Änderungen am Prüfablauf. Keine Eingabe am Gerät.
- Gehostete Supabase und RevenueCat mit Apple-Sandbox. Testkäufer und Testmitglied, Dienstversionen unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Aktive Monats- und Jahrestarife vergleichen | Kein weiterer Kauf bei aktiver Freigabe | Plus bei RevenueCat bis 19:42:55 UTC. Haushalt bis 12:31:47 UTC. KI auf beiden Seiten bis 27.12. 01:51:03 UTC. | BESTANDEN | Momentaufnahme. Automatische Verlängerungen möglich. |
| 12:27:08 und 12:27:40 Kaufbereitschaft abfragen | Aktive Abos sperren den Ablauf | Beide Male Rückgabewert 2. Kein Kaufdialog. | BLOCKIERT | Kein Nachweis eines neuen Kaufs. |
| Kontrollierte Antworten für falschen Preis, falsches Konto, aktives Abo und alten Kauf prüfen | Kein unbelegter Erfolg | Alle 20 Skripttests bestanden. Die frühere Prüfung erkannte ein Kaufangebot mit Preistext beim Wiederherstellen nicht. | BESTANDEN | Gegenprobe mit alter Prüfung fehlgeschlagen. Nach Korrektur wieder 20 grün. |

Lokale Berichte `checkout-status.json` unter `.tmp/household-qa/` in `20261226T122707Z-o6h8w5m2` und `20261226T122738Z-_8kkl0_m`.

## 2026-12-26 12:28:16 bis 12:32:36 UTC · Codex · fam-x6w7o · Plus vor und nach dem angezeigten Ablauf

Der Haushalt zeigte nach 12:31:47 UTC eine neue Endzeit für Plus. Beide Geräte zeigten die Freigabe weiterhin an.

- Käufer per USB und XCTest am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0, Build 161, TestFlight production.
- Mitglied im Device Hub, iPhone 12 mini, iOS 26.2. Scrappy 1.0, Build 1, Simulator mit Metro.
- Beide auf `dae8d4ca` mit lokalen Änderungen am Prüfablauf und der Dokumentation. Nachgeladenes Update unbekannt.
- Gehostete Supabase und RevenueCat mit Apple-Sandbox. Dienstversionen unbekannt. Kein Kauf und keine Wiederherstellung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 12:28:16 bis 12:30:26 Gesamtprüfung nach Erweiterung der Skripte | Alle Gerätebelege vollständig | Zehn technische Prüfungen bestanden. 120 App-Tests, 20 Skripttests, sechs Watch-Fälle. Käuferdialog nach Neukauf weiterhin offen. | BLOCKIERT | `verify` lieferte 2. Die Kaufzeiten auf 155 blieben unverändert. |
| Käuferprofil verifizieren und Plus öffnen. Ansicht geöffnet lassen. | Aktive Freigabe bleibt sichtbar | 12:30:45 und 12:31:58 „Plus ist aktiv“ und „✓ Plus aktiv“. | BESTANDEN | Kein App-Wechsel. Keine Aussage über die Sekunden zwischen den beiden Abfragen. |
| 12:31:17 Simulatorprüfung starten | Das Mitglied sieht beide Tarife ohne eigenen Kauf | 12:31:53 Profil bestätigt. 12:31:55 Plus und 12:31:57 KI aktiv. | BESTANDEN | `bun run qa:household simulator` |
| 12:32:09 Käufer auf KI umschalten | Bestehendes Recht sichtbar | 12:32:13 „KI ist aktiv“ und „✓ KI aktiv“. Um 12:32:16 zurück zur Startseite. | BESTANDEN | Kein Kaufdialog. |
| Plus bei beiden Konten mit RevenueCat vergleichen | Kein erneuter Kauf bei aktiver Freigabe | 12:31:39 Haushalt bis 12:31:47. Um 12:31:57 und 12:32:36 bis 13:31:47. RevenueCat jeweils bis 19:42:55. | BESTANDEN | Unterschiedliche Laufzeiten. Kein belegter Rechteverlust. Die Verlängerung ersetzt keinen Neukauf. |

Lokale Berichte unter `.tmp/household-qa/` in `20261226T122816Z-81dg7djt`, `20261226T123117Z-7w2kjw6w` und `20261226T122759Z-wyps4iax`.

## 2026-12-26 12:33:11 UTC · Codex · fam-x6w7o · Abgleich der Gerätebelege

Die drei Belege passen weiterhin zu den geprüften Dateien in `dae8d4ca`. Die aktiven Tarife verhindern den Kauf aus inaktivem Zustand.

- Lesender Abgleich mit gehosteter Supabase und RevenueCat, Apple-Sandbox, Testkäufer und Mitglied. Dienstversionen unbekannt.
- Geräte und Teststände wie im vorherigen Lauf. Keine Geräteaktion. Kein Eingriff in die Abos.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfdateien mit Quellstand und Verzeichnis abgleichen | Alle Belege zugeordnet | Rezept und Watch vollständig. Für das iPhone mit 1.0 (161) sind beide Wiederherstellungen bestätigt. | BESTANDEN | Die beiden Kaufzeiten des Builds 155 bleiben erhalten. |
| Kaufbereitschaft nach der Verlängerung erneut lesen | Inaktiver Ausgangszustand für beide Tarife | Beide weiterhin aktiv. Plus im Haushalt bis 13:31:47 UTC. KI bis 27.12. 01:51:03 UTC. | BLOCKIERT | Kein neuer Abschluss. Lokaler Bericht `.tmp/household-qa/20261226T123310Z-hvtxtge8/checkout-status.json`. |

## 2026-12-26 12:50:31 bis 12:56 UTC · Codex · fam-x6w7o · Verlängerungen prüfen

Das KI-Monatsabo war bereits gekündigt. Beide Jahresabos zeigten noch aktive Verlängerungen.

- USB und XCTest, iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0, Build 161, TestFlight production, `dae8d4ca`.
- Käufer im Testhaushalt, gehostete Supabase und RevenueCat mit Apple-Sandbox. Dienstversionen und nachgeladenes Update unbekannt.
- Lokale Prüfskripte. Auftrag zur Kündigung der Scrappy-Testabos. Keine Änderung der Kaufhistorie.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Käuferprofil und „Abo verwalten“ öffnen. Mit RevenueCat vergleichen. | Aktive Testabos identifizieren | Plus jährlich und KI jährlich aktiv. KI monatlich gekündigt, nutzbar bis 27.12. 01:51:03 UTC. Plus monatlich abgelaufen. | BESTANDEN | Die beiden aktiven Jahresprodukte stammen aus der Apple-Sandbox. |
| Plus jährlich und „Abonnement verwalten“ öffnen | Abonnement direkt kündigen | Auswahl verlangte einen Grund. Keine Antwort passte zum Testzweck. | ABGEBROCHEN | Keine falsche Angabe versendet. |
| In iOS „Entwicklungsteam“, „Sandbox-Apple Account“ und „Verwalten“ öffnen | Aboliste anzeigen | Apple verlangte Face ID. Das Gerät erkannte kein Gesicht. | BLOCKIERT | Bildschirmansicht geprüft. Keine Kündigung in diesem Schritt. |

## 2026-12-26 12:59:51 bis 13:04:35 UTC · Codex · fam-x6w7o · Beide Testkäufe vom 26.12. kündigen

Apple bestätigte beide Kündigungen aus der Kaufprobe vom 26.12. RevenueCat führt zusätzlich zwei ältere Testabos mit eigener Laufzeit.

- Nach Face ID über USB und XCTest am iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0, Build 161, TestFlight production.
- `dae8d4ca` mit lokalen Änderungen am Prüfablauf und der Dokumentation. Aktives App-Update unbekannt.
- Apple-Sandbox und RevenueCat für den Käufer. Gehostete Supabase, Dienstversionen unbekannt. Keine Rückerstattung. Kaufhistorie erhalten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| In Apples Sandbox „Abos“ öffnen. Scrappy Plus jährlich wählen. Zweimal „Abo kündigen“ drücken. | Automatische Verlängerung aus | 13:00:51 Kündigung bestätigt. Apple zeigte „Du hast dein Abo gekündigt“. | BESTANDEN | Kauf um 04:31:47 UTC auf 155. Freigabe bis 13:31:47 UTC. |
| Scrappy AI jährlich im selben Konto wählen und Kündigung bestätigen | Automatische Verlängerung aus | 13:01:38 Kündigung bestätigt. 13:02:00 beide Abos mit Ablaufdatum statt Fortsetzung. | BESTANDEN | Kauf um 04:40:12 UTC auf 155. Freigabe bis 13:40:12 UTC. |
| RevenueCat-Ereignisse und einzelne Abos mit den Kaufzeiten vergleichen | Beide Jahreskäufe eindeutig zugeordnet | 13:01:47 UTC zweimal `PURCHASES_CANCELLATION`, `UNSUBSCRIBE`, `SANDBOX`. Beide `will_not_renew`. | BESTANDEN | Der Abruf nach Produktname allein unterscheidet mehrere Verträge desselben Produkts nicht. |
| Weitere aktive Sandbox-Abos beim Käufer prüfen | Alle Verlängerungen aus | KI monatlich vom 15.12. gekündigt, aktiv bis 27.12. 01:51:03 UTC. Plus jährlich vom 22.12. noch `will_renew`, nächste Grenze 19:42:55 UTC. | BLOCKIERT | Der Wiederherstellung am Vormittag entsprach ein Transfer um 09:02:38 UTC. Keine neue Zahlung. |
| Zweites Plus-Abo aus Scrappy über „Abonnement verwalten“ öffnen | Apple zeigt das noch verlängernde Abo | Apple zeigte „[Sandbox]“, Plus jährlich und „Wird fortgesetzt“. Danach erschien die Passwortabfrage. | BLOCKIERT | Im Testdialog wählte Codex „Versehentlich gekauft“ als simulierte Antwort für den doppelten Eintrag. Der tatsächliche Kaufgrund ist unbekannt. |

## 2026-12-26 13:24:14 bis 13:26:13 UTC · Codex · fam-x6w7o · Letzte Verlängerung ausschalten

Apple bestätigte auch die Kündigung des älteren Plus-Jahresabos. RevenueCat meldete für alle vier noch laufenden Sandbox-Abos `will_not_renew`.

- Nach Anmeldung durch den Nutzer über USB, Apple-Systemdialog und XCTest am iPhone 11 Pro Max, iOS 27.0.1.
- Käufer auf Scrappy 1.0, Build 161, TestFlight production. Mitglied auf iPhone 12 mini, iOS 26.2, Simulator 1.0, Build 1, Metro.
- Quellstand `dae8d4ca`, lokale Prüfskripte und Dokumentation. Aktives App-Update unbekannt. Gehostete Supabase und RevenueCat, Dienstversionen unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Offenen Apple-Dialog für Scrappy Plus jährlich prüfen und Kündigung bestätigen | Verlängerung des Abos vom 22.12. stoppen | Apple zeigte „[Sandbox]“, 44,99 € jährlich und „Wird fortgesetzt“. Nach Bestätigung um 13:24:32 erschien „Du hast dein Abo gekündigt“. | BESTANDEN | Kein neuer Kauf. Keine Erstattung. |
| Einzelne Verträge des Käufers bei RevenueCat prüfen | Kein aktiver Vertrag verlängert sich | 13:24:49 UTC `PURCHASES_CANCELLATION`, `UNSUBSCRIBE` für das zweite Plus-Jahresabo. Alle vier Verträge ohne weitere Verlängerung. | BESTANDEN | Plus bis 13:31:47 und 19:42:55 UTC. KI bis 13:40:12 und 27.12. 01:51:03 UTC. |
| 13:24:56 bis 13:25:24 Abo-Verwaltung und Käuferansicht prüfen | Kündigung und verbleibende Rechte sichtbar | Die Verwaltung zeigte alle drei Produktnamen als gekündigt. Beide Tarifansichten zeigten weiterhin „aktiv“. | BESTANDEN | Die beiden Plus-Jahresverträge erscheinen unter einem Produktnamen. |
| 13:25:14 bis 13:26:13 Mitglied mit `bun run qa:household simulator` prüfen | Beide Rechte bis zum Ablauf nutzbar | Testmitglied bestätigt. 13:26:09 Plus aktiv. 13:26:11 KI aktiv. | BESTANDEN | Kein eigener Kauf des Mitglieds. |
| 13:25:25 Laufzeiten und Kaufbereitschaft vergleichen | Keine erneute Buchung während aktiver Rechte | Der Haushalt zeigte die früheren Endzeiten beider Produkte. Die Kaufprüfung stoppte mit Rückgabewert 2. | BLOCKIERT | Der Neukauf setzt abgelaufene Rechte voraus. |

Lokale Berichte unter `.tmp/household-qa/` in `20261226T132514Z-wgy6qf0p` und `20261226T132524Z-xgseuobe`.

Um 13:32 UTC verloren beide Konten Plus trotz des zweiten gültigen Vertrags. Siehe [Prüfung überlappender Abos](fam-47a7r.md).
Nach dem Abgleich um 13:38 UTC war Plus wieder aktiv. Webhook 48 erhielt das KI-Recht beim Ablauf des kürzeren Vertrags.
Der erneute Kauf aus inaktivem Zustand bleibt separat offen.

## 2026-12-26 22:19 bis 22:23 UTC · Codex · fam-x6w7o · Getrennte Kaufbereitschaft

Plus kann einen neuen Testkauf starten. Das KI-Monatsabo gilt noch bis zum 27.12. um 01:51:03 UTC.

- USB und XCTest, iPhone 11 Pro Max, iOS 27.0.1. TestFlight production 1.0 (162), `cb0a6ee1`, geladenes Update unbekannt.
- Lokale Änderungen nur an Prüfskripten und Dokumenten. Gehostete Supabase, Webhook 48, RevenueCat und Apple-Sandbox. Testkäufer und Testmitglied.
- Vorlauf [21:30 UTC](fam-ym4fc.md). Die Wiederherstellung auf 161 belegt keinen Neukauf.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| USB und beide Rollen prüfen | 162, Plus abgelaufen, KI aktiv | Um 22:19:43 stimmen beide Rollen überein. | BESTANDEN | Kein eigener Kauf des Mitglieds. |
| Bereitschaft je Tarif abfragen | Nur Plus kaufbar | 22:21:10 Plus frei. 22:21:12 KI gesperrt. | BESTANDEN | `buyer_checkout.py --tier plus` und `--tier ai` ohne Kauf. |
| Testskripte mit und ohne Korrektur prüfen | Fehler im Altstand erkennbar | 25 Tests grün. Mit den alten Modulen scheitern sieben Prüfungen. Danach 25 grün. | BESTANDEN | `scripts/qa/test_household.py`. Keine Gerätekäufe im Skripttest. |
| 22:21:18 App öffnen | Startseite | Erster Start des XCTest-Dienstes endete mit Zeitüberschreitung. | BLOCKIERT | Kein Kauf gestartet. |

## 2026-12-26 22:23 bis 22:30 UTC · Codex · fam-x6w7o · Erster Plus-Versuch auf 162

Apple zeigte ausschließlich das Plus-Jahresangebot. RevenueCat meldete nach dem Schließen des Dialogs keinen neuen Kauf.

- iPhone und Server wie um 22:19 UTC. TestFlight 1.0 (162), `cb0a6ee1`. Aktives Update unbekannt.
- Zweites Mitglied im iPhone 12 mini, iOS 26.2, Entwicklungsclient 1.0 (1), lokales Metro. Kein eigener Kauf.
- Lokale Prüfskripte. Keine lokalen App-Änderungen. Testdienst über USB nach Bestätigung am Gerät aktiv.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| XCTest um 22:23 und 22:24 erneut starten | App steuerbar | Beide Versuche liefen ins Zeitlimit. Nach Bestätigung erschien um 22:27:04 die Startseite. | BESTANDEN | Vorherige Zeitlimits betrafen den Testdienst. |
| Lokale Prüfungen starten | Betroffene Tests und Typen gültig | 120 App-Tests, 25 Skripttests, sechs Watch-Zustände, Typecheck, Biome und Diff bestanden. | BESTANDEN | `bun run qa:household local` um 22:24:14. |
| Käuferprofil prüfen und nur Plus öffnen | Apple zeigt das richtige Testangebot | Ab 22:27:17 Plus jährlich, 44,99 €, „Nur zu Testzwecken“, Seitentaste erforderlich. | BESTANDEN | Keine KI-Bestellung. |
| Direkt auf die Freigabe warten | Erfolg und aktive Anzeige im selben Dialog | Um 22:29:31 erschien wieder das Angebot. Bis 22:30:21 kein neuer Kauf. | BLOCKIERT | Keine belegte Bestätigung. Letzter Kauf vom 25.12. Keine Aussage über die Anzeige nach Kauf. |
| Mitglied im Simulator auf Plus prüfen | Freigabe nach Kauf | Testkonto um 22:28:21 bestätigt. Bis 22:29:24 keine Aktivierung. | BLOCKIERT | Entspricht den fehlenden Rechten. Lokal `.tmp/household-qa/20261226T222704Z-zjq5c98o/`. |

## 2026-12-26 22:35:18 bis 22:36:06 UTC · Codex · fam-x6w7o · Einzelprüfung KI beim Mitglied

Das Testmitglied sieht die aktive KI-Freigabe. Der Plus-Status blockiert die KI-Prüfung nicht mehr.

- iPhone 12 mini im Simulator, iOS 26.2, Scrappy 1.0 (1), Entwicklungsclient, Metro mit `cb0a6ee1`.
- Nativer Commit und geladenes Update unbekannt. Lokale Prüfskripte. Gehostete Supabase und laufende Apple-Sandbox-Freigabe des Käufers.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Wiederaufnahme nur `simulator.py plans ai` starten | Mitglied und aktive KI sichtbar | 22:36:03 Mitglied bestätigt. 22:36:05 „KI ist aktiv“ mit Haushaltsfreigabe. | BESTANDEN | Laufendes Monatsabo. Kein neuer Kauf und kein Nachweis des Käuferdialogs. |

## 2026-12-26 22:37 bis 22:45 UTC · Codex · fam-x6w7o · Plus nach Rückmeldung

Der Tester meldete die Bestätigung und das Schließen des Apple-Dialogs. Der Abgleich ergab noch keinen neuen Plus-Beleg.

- iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (162), `cb0a6ee1`, Update unbekannt.
- Käufer des Testhaushalts. Apple-Sandbox, RevenueCat und gehostete Supabase. Nur lokale Prüfskripte geändert.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Kaufstatus um 22:37 und 22:44:59 erneut lesen | Neuer Jahreskauf und Freigabe auf beiden Konten | Letzter Kauf am 25.12. um 19:42:55. Plus auf beiden Konten inaktiv. | BLOCKIERT | `household-live.mjs checkout plus` und RevenueCat. Letztes Plus-Ereignis war der Ablauf um 20:48:23. |
| In den iOS-Einstellungen die Sandbox-Abos aufrufen | Status direkt bei Apple lesen | Face ID meldete „Gesicht nicht erkannt“. | BLOCKIERT | Bis 22:44:49 keine Abo-Liste sichtbar. Kein weiterer Kauf. |

## 2026-12-26 22:45 bis 22:49:10 UTC · Codex · fam-x6w7o · Getrennte Auswertung für 162

Alle zehn technischen Prüfungen bestanden. Der Bericht verlangt für jeden Tarif einen eigenen neuen Kaufbeleg.

- USB, iPhone 11 Pro Max, iOS 27.0.1, TestFlight 1.0 (162), `cb0a6ee1`. Geladenes Update unbekannt.
- Lokale Prüfskripte. Käufer und Mitglied in der gehosteten Supabase. Apple-Sandbox und RevenueCat. Dienstversionen unbekannt.
- Lokal unter `.tmp/household-qa/20261226T224647Z-2j1zd9gu/report.md`. Keine neue Bestellung.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Aboverwaltung per XCTest lesen | Liste der Abos | XCTest lieferte einen Sitzungsfehler. Der Bildschirm zeigte weiterhin den Face-ID-Hinweis. | BLOCKIERT | Kein Nachweis aus der Liste. |
| Zwei getrennte Kaufbelege und eine erfolglose Wiederholung simulieren | Bericht übernimmt nur den letzten gültigen Stand jedes Tarifs | Neuer Bericht bestand. Alte Auswertung scheiterte am fehlenden Käuferstatus. Nach Wiedereinbau 25 Tests bestanden. | BESTANDEN | `test_independent_receipts_and_failed_retry`. Keine Gerätebelege aus Testdaten. |
| Um 22:46:47 `bun run qa:household verify` starten | Technik und Geräte getrennt auswerten | 120 App-Tests, 25 Skripttests, sechs Watch-Zustände, Gegenproben, Typen, Biome, Diff, USB und Live-Abgleich bestanden. | BESTANDEN | Die Rezeptprüfung beschreibt nur den App-Zugriff. Siehe [direkte Bildabrufe](fam-17d5.md). |
| Abos um 22:49:10 vergleichen | Neuer Kauf und Käuferanzeige je Tarif | Plus inaktiv. KI auf beiden Konten aktiv bis 27.12. 01:51:03 UTC. Kein neuer Jahreskauf im Bericht. | BLOCKIERT | Gesamtstatus 2. Die Wiederherstellungen stammen von 161. |

## 2026-12-26 22:53:35 bis 22:53:40 UTC · Codex · fam-x6w7o · Einzelaufrufe ohne Bestellung

Die KI-Laufzeit sperrte nur KI. Für Plus blieb die Kaufprüfung verfügbar.

- Teststand und Rollen wie um 22:49 UTC. Node und Python mit getrennten Aufrufen von `buyer_checkout.py --tier`.
- Apple-Sandbox, RevenueCat und gehostete Supabase. Das iPhone zeigte weiterhin den Face-ID-Hinweis. Kein weiterer Kaufdialog.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nur KI abfragen | Aktives Abo sperrt Bestellung | Laufzeit bis 27.12. 01:51:03 UTC stimmt im Haushalt und bei RevenueCat überein. | BESTANDEN | Lokal `.tmp/household-qa/20261226T225335Z-mxk19byz/checkout-status.json`. |
| Nur Plus abfragen | Laufende KI sperrt Plus nicht | RevenueCat und Haushalt melden keine aktive Laufzeit für Plus. | BESTANDEN | Lokal `.tmp/household-qa/20261226T225337Z-reqyneqb/checkout-status.json`. Apples Abo-Liste fehlt noch. |

## 2026-12-26 23:15:53 bis 23:16:50 UTC · Codex · fam-x6w7o · Apple-Liste nach Face ID

Apple zeigte beide Scrappy-Einträge der geöffneten Sandbox als inaktiv. Im Testhaushalt bestand die ältere KI-Freigabe weiter.

- Einstellungen und Scrappy per XCTest auf iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (162), `cb0a6ee1`, Update unbekannt.
- Lokale Prüfskripte. Käufer und Mitglied in der gehosteten Supabase, RevenueCat und Apple-Sandbox. Dienstversionen unbekannt.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Konten um 23:15:55 abgleichen | Plus nur bei inaktivem Ausgangszustand erneut prüfen | Plus beidseitig inaktiv. Kein eigener Vertrag des Mitglieds. KI bis 27.12. 01:51:03 UTC aktiv. | BESTANDEN | `household-live.mjs live`. |
| Nach Face ID die Sandbox-Abos öffnen | Plus-Status bei Apple lesen | Erster Tipp verschob die Liste. Um 23:16:36 zeigte Apple beide Scrappy-Abos als am 26. Dezember abgelaufen. | BESTANDEN | Gilt für das geöffnete Apple-Testkonto. Der ältere KI-Vertrag bei RevenueCat bleibt maßgeblich für den Haushalt. |

## 2026-12-26 23:16:53 bis 2026-12-27 00:41:58 UTC · Codex · fam-x6w7o · Plus und KI getrennt

Scrappy bestätigte die Plus-Freigabe direkt nach Apples Erfolgsmeldung. Beide Geräte zeigten beide Rechte getrennt an.

- iPhone 11 Pro Max, iOS 27.0.1, USB und XCTest, TestFlight 1.0 (162), `cb0a6ee1`, Update unbekannt.
- Zweites Mitglied im iPhone 12 mini, iOS 26.2, Entwicklungsclient 1.0 (1). Metro mit `cb0a6ee1`, nativer Commit und Update unbekannt.
- Lokale Prüfskripte. Apple-Sandbox für den Testkäufer, RevenueCat und gehostete Supabase. Keine Änderung der Rechte von Hand.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nur Plus öffnen und auf Apple warten | Erfolg und Status im selben Bildschirm | Apple zeigte 44,99 € jährlich und „Nur zu Testzwecken“. Das Skript erreichte sein Zeitlimit. | BLOCKIERT | Lokal `.tmp/household-qa/20261226T231653Z-686mmuey/`. Bis 00:36:59 fehlte der Beleg. |
| Zur Startseite navigieren und Apple prüfen | Neuer Sandbox-Beleg | Plus jährlich um 00:37:04. Apple zeigte „Dein Kauf war erfolgreich.“ | BESTANDEN | RevenueCat meldete um 00:37:13 `PURCHASES_RENEWAL` in der Sandbox. Kein weiterer Kaufstart. |
| Apple mit OK schließen und App-Dialog lesen | Sofortige Freigabe ohne App-Wechsel | Um 00:37:46 „Scrappy Plus ist jetzt für deinen Haushalt aktiv!“ und „Fertig“. Beide Konten um 00:37:45 aktiv. | BESTANDEN | Die Startseite lag unter der Meldung. Das Häkchen war erst in der Tarifansicht sichtbar. Kein automatischer Beleg für Gleichzeitigkeit. |
| Mitglied getrennt mit `plans plus` und `plans ai` prüfen | Beide Rechte ohne eigenen Kauf | Um 00:38:43 Plus aktiv. Um 00:40:31 KI aktiv. | BESTANDEN | Beide Läufe bestätigten das zweite Testprofil. |
| Einstellungen und anschließend die Aboverwaltung in Scrappy öffnen | Laufenden Plus-Vertrag identifizieren | XCTest zunächst mit Sitzungsfehler. Passwortdialog geschlossen. Apples bisherige Liste zeigte die abgelaufenen Einträge. Scrappy zeigte Plus jährlich mit Verlängerung. | BESTANDEN | Für die Testabfrage wählte Codex „Versehentlich gekauft“ als simulierten Grund. |
| Im Apple-Dialog mit „[Sandbox]“ nur Plus jährlich kündigen | Keine automatische Verlängerung | Erster Tipp ohne Wirkung. Um 00:41:13 „Du hast dein Abo gekündigt“. Um 00:41:22 bestätigte RevenueCat die Kündigung. | BESTANDEN | Beide Verträge `will_not_renew`. Apple zeigte den 27.12. für Plus. RevenueCat meldete den 28.12. um 00:37:04 UTC. |
| Beide Konten und anschließend die Tabs am iPhone einzeln prüfen | Plus und KI aktiv | Beide Konten um 00:41:33 aktiv. Um 00:41:53 „✓ Plus aktiv“, um 00:41:58 „✓ KI aktiv“. | BESTANDEN | KI monatlich bis 01:51:03 UTC. Kein neuer KI-Kauf. |

## 2026-12-27 00:42:08 bis 00:42:41 UTC · Codex · fam-x6w7o · Wiederherstellung auf 162

Beide Wiederherstellungen zeigten die richtige Freigabe ohne App-Wechsel. Beide Sandbox-Verträge blieben gekündigt.

- Käufergerät, Teststand und Dienste wie im Lauf um 00:41 UTC. `buyer_restore.py` mit bestätigtem Testprofil.
- Beleg nur lokal unter `.tmp/household-qa/20261227T004212Z-i3yzztpy/fam-x6w7o.device.json`.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Plus wiederherstellen | Erfolg, Häkchen und „Fertig“ gemeinsam sichtbar | Um 00:42:23 alle drei Merkmale für Plus sichtbar. | BESTANDEN | Kein App-Wechsel. |
| KI separat wiederherstellen | Erfolg, Häkchen und „Fertig“ gemeinsam sichtbar | Um 00:42:37 alle drei Merkmale für KI sichtbar. | BESTANDEN | Bestehendes Monatsabo. Kein neuer KI-Jahreskauf. |
| Beide Konten und Verlängerungen erneut abfragen | Beide Rechte geteilt, beide Verlängerungen aus | 00:42:40 beide Rechte bestätigt. RevenueCat weiterhin zweimal `will_not_renew`. | BESTANDEN | Kein weiteres Abo gestartet. |

## 2026-12-27 00:43:44 bis 00:46:12 UTC · Codex · fam-x6w7o · Abschluss der Anzeigeprüfung

Käufer und Mitglied sahen die tatsächlich bestätigten Rechte. Die automatische Kaufprüfung hat keine vollständigen Aufzeichnungen beider Neukäufe auf 162.

- `bun run qa:household verify`, USB am iPhone 11 Pro Max, iOS 27.0.1. TestFlight 1.0 (162), `cb0a6ee1`, Update unbekannt.
- Lokale Prüfskripte. Gehostete Supabase, Apple-Sandbox und RevenueCat für die beiden Testrollen. Kein Kauf.
- Lokaler Bericht `.tmp/household-qa/20261227T004344Z-iiuvgada/report.md`. Die vorigen beiden Läufe enthalten die Gerätebeobachtungen.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Prüfausgabe mit neuer, alter und erneut neuer Fassung prüfen | Fehlende Aufzeichnung von fehlender Buchung unterscheiden | Zuerst 25 Tests bestanden. Gegenprobe mit alter Formulierung erkannte beide Fehler. Danach 25 bestanden. | BESTANDEN | Prüfbedingungen unverändert. |
| Direkte Freigabe und „Erneut versuchen“ für jeden Tarif prüfen | Kein Zugriff ohne Freigabe. Erneute Prüfung ohne zweiten Kauf. | Alle vier Fälle bestanden. Gegenprobe erkannte die alte Logik. | BESTANDEN | Kontrollierte Store-Antworten in [household-purchase-replay](../../../../src/features/premium/household-purchase-replay.test.tsx). |
| Zehn technische Prüfungen und beide Konten abgleichen | Alle Prüfungen grün | 120 App-Tests, 25 Skripttests, sechs Watch-Zustände, Gegenproben, Typen, Biome, Diff, USB, Belege und Live-Abgleich bestanden. | BESTANDEN | Um 00:46:12 beide Rollen aktiv. Mitglied ohne eigenen Kauf. |
| Automatische Aufzeichnungen der Neukäufe einlesen | Zwei vollständige Kaufaufzeichnungen | Plus-Zeitlimit vor Bestätigung. Für KI bestehendes Monatsabo genutzt. | BLOCKIERT | Status 2. Kein Anlass für einen weiteren Kauf. Die Anzeigeprüfung berücksichtigt die separaten Geräteläufe. |
