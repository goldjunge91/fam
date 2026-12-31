# Zwei Offline-Installationen und Nachkauf · fam-3ukk

Codex hat den historischen Nachweis am 23.12.2026 unter `fam-lt99` erfasst. Es gab keinen neuen Test.
Quelle ist die Bead-Akte `bd show fam-3ukk` einschließlich Notizen und Abschlussgrund.
Das Datum der Akte ersetzt keine unbekannte Prüfzeit. Weitere Verweise auf denselben Ablauf zählen nicht als neue Läufe.

## Aktenstand 2026-12-19 · UTC-Prüfzeit unbekannt · fam-3ukk · Zwei Offline-Installationen und Nachkauf

- 19.12.2026, iOS 26.2, iPhone 16e und 17 im Simulator, reguläre App, zwei lokale Konten.
- Ohne ausdrückliche Angabe bleiben Prüfdatum, Prüfer, Methode, Gerät, Betriebssystem, App-Version, Build, Profil und Commit unbekannt.
- Das gilt auch für Updates, lokale Änderungen, Testrolle und Backend.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Mehl in beiden Installationen offline kaufen und zuerst 16e verbinden | Nur ein Zugang | Server enthielt einen Kauf, eine Vorratszeile und einen Zugang für zwei Packungen. | BESTANDEN | fam-3ukk · H5 und E3a. Zeitversetzte Bedienung bei gleichzeitig offenen Aktionen. VoiceOver separat offen |
| iPhone 17 verbinden und neu starten | Konflikt löst sich auf | Einmal HTTP 409. Nach Abgleich bestätigter Einkauf mit Hinweis und ohne Fehler. | BESTANDEN | fam-3ukk · H5 und E3a. Zeitversetzte Bedienung bei gleichzeitig offenen Aktionen. VoiceOver separat offen |
| Reis übernehmen und Mengen abgleichen | Mengen stimmen überein | 500 g Reis übernommen. 500 g Haferflocken und 1500 g Penne blieben identisch. | BESTANDEN | fam-3ukk · H5 und E3a. Zeitversetzte Bedienung bei gleichzeitig offenen Aktionen. VoiceOver separat offen |

## 2026-12-28 19:18–19:28 UTC · Luna-iPhone · fam-3ukk · Physische iPhone-Nachprüfung

- Agent Device mit vorhandenem signiertem XCTest-Runner v2, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0, TestFlight, Build 166, Profil `preview-testflight`. Build-Commit `98b9622b`; letztes nachgewiesenes Update `01a2bc5b-c376-78fe-934f-503df2b6abc6`. Der tatsächlich geladene Update-Stand blieb unbekannt. Ziel-Bundle `com.goldjunge91.fam1`.
- Gehostete Supabase mit dem freigegebenen Käuferkonto. Die Identität und Haushaltsmitgliedschaft stimmten boolesch mit `fixture.json` überein.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einkaufsliste und Vorschläge öffnen | Verlauf und Vorschläge für Nachkauf prüfen | Einkaufsliste leer. Vorschläge meldeten fehlende drei regelmäßige Kauftage. Verlauf meldete keine abgeschlossenen Einkäufe. | BLOCKIERT | Kein neuer Einkauf angelegt. Nachkaufdaten fehlten im Demohaushalt. |
| VoiceOver-Zustand feststellen | Echte Sprachausgabe und Fokusfolge prüfen | VoiceOver war deaktiviert. Benötigte Ansagen wären Verlauf, Vorschläge, Mengen und Auswahl. | BLOCKIERT | Keine Aktivierung ohne manuelle Mitwirkung. Kein Klang behauptet. |
| Zwei getrennte Offline-Installationen auf physischem iPhone prüfen | H5 und E3a getrennt offline ausführen | Nicht durchgeführt. Das physische Gerät bietet nur eine Installation. | BLOCKIERT | Historischer Simulatornachweis bleibt gültig und ist oben dokumentiert. |

## 2026-12-28 19:29–19:36 UTC · Luna-iPhone · fam-3ukk · Nachkauf-Verlauf und Systemschrift

- Agent Device mit signiertem XCTest-Runner v2, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0, TestFlight, Build 166, Profil `preview-testflight`. Build-Commit `98b9622b`; letztes nachgewiesenes Update `01a2bc5b-c376-78fe-934f-503df2b6abc6`. Geladenes Update unbekannt.
- Aktives Demo-Konto und Haushalt wurden ohne Ausgabe privater Werte geprüft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Verlauf und Vorschläge nach serverseitigen Demo-Einkäufen prüfen | Verlauf und Vorschläge sind nach den Demo-Daten sichtbar. | Verlauf zeigte abgeschlossene Einkäufe vom 07., 14. und 21.12.2026. Jeder Eintrag enthielt einen Artikel. Vorschläge meldeten „Aktuell steht kein Nachkauf an.“ | BESTANDEN | Physischer Accessibility-Snapshot vor der serverseitigen Verbrauchsbuchung. Ein Vorschlag war zu diesem Zeitpunkt nicht fällig. |
| Textgröße temporär ändern und zurücksetzen | Ausgangswert bleibt erhalten. | 9 Prozent gelesen, 73 Prozent temporär gesetzt. Exakte Rückstellung auf 9 Prozent blieb im zweiten Lauf unbestätigt. | BLOCKIERT | Lokale Screenshots unter `.tmp/codex-ac51/`; keine privaten Inhalte übernommen. |
| VoiceOver prüfen | Echte Sprachausgabe und Fokusfolge belegen. | VoiceOver blieb deaktiviert. | BLOCKIERT | Keine Aktivierung ohne manuelle Mitwirkung. |

## 2026-12-28 19:38:40 UTC · Luna-iPhone · fam-3ukk · Serverseitige Nachkauf-Datenkorrektur

- Keine Geräteaktion. Dieser Eintrag dokumentiert den bereitgestellten Servernachweis.
- Die drei synthetischen Demo-Einkäufe mit je einer Packung Rote Linsen, 250 g, Abstellkammer, lagen am 07., 14. und 21.12.2026 vor.
- Luna-Git bestätigte drei Verbrauchsbuchungen über die reguläre Funktion `consume_fridge_item_quantity`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Drei Linsen-Packungen verbrauchen | Bestand der drei Packungen wird null. | Drei aktive Verbrauchsbuchungen bestätigt. Restbestand der drei Packungen: null. | BESTANDEN | Servernachweis von Luna-Git, UTC 19:38:40. |
| Vorschläge nach Verbrauch auf dem iPhone prüfen | Aktuellen Nachkaufvorschlag sichtbar bestätigen. | Nach der Verbrauchsbuchung nicht mehr auf dem Gerät geprüft. | BLOCKIERT | Keine Geräteaktion nach Übergabe. |

## 2026-12-28 20:01:41–20:05:12 UTC · Luna-iPhone · fam-3ukk · Geräteübergabe und Vorschlagsprüfung

- Agent Device mit der freigegebenen Device-Hub-Session und signiertem XCTest-Runner v2, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0, TestFlight, Build 166, Profil `preview-testflight`. Build-Commit `98b9622b`; letztes nachgewiesenes Update `01a2bc5b-c376-78fe-934f-503df2b6abc6`. Geladenes Update unbekannt.
- `open` mit explizitem iOS-Ziel und Bundle war um 20:01:41 UTC erfolgreich.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorschlagsprüfung vorbereiten | App öffnet sich im freigegebenen physischen Ziel. | Öffnung erfolgreich. | BESTANDEN | Device-Hub-Ereignis, UTC 20:01:41. |
| Accessibility-Snapshot 1 ausführen | Sichtbare UI für Vorschläge und Verlauf lesen. | Snapshot lief von 20:01:47 bis 20:03:17 UTC in einen Daemon-Timeout. | BLOCKIERT | XCTest-Runner abgebrochen. Kein Produktfehler. |
| Accessibility-Snapshot 2 wiederholen | Sichtbare UI für Vorschläge und Verlauf lesen. | Snapshot lief von 20:03:35 bis 20:05:05 UTC erneut in einen Daemon-Timeout. | BLOCKIERT | Zweiter XCTest-Versuch. Kein Produktfehler. |
| Screenshot als sichere Zweitmethode | Sichtbaren Blocker feststellen. | Screenshot um 20:05:12 UTC erfolgreich. Separates Fenster verlangte den iPhone-Code für XCTest und UI Automation. | BLOCKIERT | Nur Dialoginformation dokumentiert. Keine privaten Inhalte oder IDs übernommen. |
| Vorschlag und Verlauf nach Verbrauch ablesen | Nachkaufvorschlag auf dem Gerät bestätigen. | Nicht gelesen, da XCTest manuelle Bestätigung erfordert. | BLOCKIERT | Keine Anmeldung, kein Kontowechsel und keine weitere Geräteaktion. |

## 2026-12-28 20:16:01–20:18:04 UTC · Luna-iPhone · fam-3ukk · Vorschlag nach Verbrauch

- Agent Device mit der bestehenden Device-Hub-Session und signiertem XCTest-Runner v2, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Aktive Demo-Identität und Haushalt wurden separat boolesch bestätigt. Es wurden keine privaten Werte protokolliert.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Snapshot nach Nutzerbestätigung wiederholen | App und UI-Automation sind verfügbar. | Erster Snapshot dieses Versuchs startete 20:16:01 UTC und endete 20:16:10 UTC erfolgreich. | BESTANDEN | Device-Hub-Eventlog. |
| Einkauf und Vorschläge öffnen | Vorschlag nach Verbrauch ist sichtbar. | Der Tab `Vorschläge (1)` war ausgewählt. Rote Linsen mit `250 g` waren sichtbar. Der Artikel wurde nicht zur Liste hinzugefügt. | BESTANDEN | Accessibility-Snapshot um 20:16:44 UTC. |
| Verlauf prüfen | Drei synthetische Einkaufstage sind sichtbar. | 21.12.2026, 14.12.2026 und 07.12.2026, jeweils ein abgeschlossener Artikel. | BESTANDEN | Accessibility-Snapshot um 20:16:54 UTC. |
| OCR-Menüzugang lesend prüfen | Entwicklerzugang und OCR-Inspector sichtbar bewerten. | `Entwickler-Werkzeuge: Remote — echte Daten` sichtbar. Kein OCR-Inspector im sichtbaren Einstellungen-Bereich. | BLOCKIERT | Nur gelesen. Keine Entwickleroption geöffnet oder geändert. |
| Auf Vorschlägen stehen lassen | Nutzer kann Ansagen und Fokusfolge bestätigen. | Session steht wieder auf `Vorschläge (1)` mit Rote Linsen, 250 g. | BESTANDEN | Letzter Snapshot um 20:18:04 UTC. VoiceOver-Ausgabe wartet auf Nutzerbestätigung. |

### Quellpfad für die VoiceOver-Prüfung

- `src/features/shopping-list/screens/shopping-list-screen.tsx:380–396` setzt die drei Tabs über `SegmentedControl` mit `selectionRole="tab"` und `selected={tab}`.
- `src/features/shopping-list/components/restock-suggestions.tsx:164–214` setzt den Produktnamen als Schaltfläche für Details.
- Die Mengenangabe nutzt ein zugängliches Eingabefeld.
- Der reguläre Hinzufügen-Button erhält ein eigenes Accessibility-Label.
- Für diesen Lauf blieb der Vorschlag sichtbar. Der Hinzufügen-Button wurde nicht ausgelöst.

## 2026-12-29 00:19 UTC · Luna-iPhone · fam-3ukk · Abschluss mit reduziertem Prüfumfang

- Keine Geräteaktion in diesem Abschlusslauf. Der Nutzer hat die VoiceOver-Prüfung einschließlich Fokusfolge ausdrücklich ausgelassen.
- Die historische Offline-Abnahme vom 19.12.2026 bleibt für H5 und E3a bestanden.
- Der physische Lauf vom 28.12.2026 bestätigte Vorschlag und Verlauf auf Build 166. Die Vorschlagsansicht blieb offen.
- Die beiden zuvor aufgezeichneten XCTest-Timeouts bleiben als Werkzeugbefund erhalten: 20:01:47–20:03:17 UTC und 20:03:35–20:05:05 UTC. Der Screenshot um 20:05:12 UTC zeigte das separate XCTest-Codefenster.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Historische Offline-Abnahme vom 19.12.2026 | H5 und E3a führen getrennte Offline-Abläufe aus. | Beide Abläufe bestanden auf den freigegebenen iOS-Simulatoren. | BESTANDEN | H5 und E3a, Aktenabschnitt vom 19.12.2026. Keine neue Wiederholung in diesem Abschlusslauf. |
| Vorschlag nach Verbrauch auf dem physischen iPhone | Nach dem Verbrauch ist Rote Linsen mit 250 g als Vorschlag sichtbar. | `Vorschläge (1)` zeigte Rote Linsen mit 250 g. Der Artikel wurde nicht zur Liste hinzugefügt. | BESTANDEN | Device-Hub-Snapshot vom 28.12.2026, 20:16:44 UTC. |
| Verlauf nach Verbrauch auf dem physischen iPhone | Die drei synthetischen Einkaufstage sind sichtbar. | 21.12., 14.12. und 07.12.2026 waren mit je einem abgeschlossenen Artikel sichtbar. | BESTANDEN | Device-Hub-Snapshot vom 28.12.2026, 20:16:54 UTC. |
| VoiceOver und Fokusfolge | Echte Ansagen und ihre Reihenfolge belegen. | Auf Wunsch nicht durchgeführt. | ABGEBROCHEN | Keine Erfolgsbehauptung zur Sprachausgabe oder Fokusfolge. |

### Nachtrag zum Werkzeuglauf vom 28.12.2026

- Der bisher fehlende Versuch ist im lokalen Device-Hub-Ereignisprotokoll belegt.
- Ein Snapshot startete um 20:14:06.064 UTC und endete um 20:15:36.086 UTC mit `COMMAND_FAILED`.
- Die Dauer betrug 90.022 Sekunden. Der Befund betrifft den XCTest-Werkzeuglauf, nicht die App.
- Der direkte Folgeversuch erstellte um 20:15:41.206 UTC einen Screenshot und endete um 20:15:42.719 UTC erfolgreich.
- Quelle: `.agents/device-hub/physical-iphone-xctest-runner-v2/sessions/cwd_1acea446e6a4f13d_ios/events.ndjson`.
