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
