# fam-rvzb.2.1 · Apple Guideline 1.2: Inhaltsmeldungen und Haushaltssperren

## 2026-12-23 · UTC-Zeit unbekannt · Bead-Fortschritt, keine Geräteabnahme

- Bead: `fam-rvzb.2.1`, derzeit offen.
- Methode: Schema-, Code-, lokale Datenbank- und gezielte Testprüfung. Keine Geräteaktion laut letzter Bead-Notiz.
- Gerät, OS, App-Version, Build, Profil, Commit und Testkonto: kein Gerätebeleg gefunden.
- Backend: Bead-Notizen unterscheiden lokale Datenbankprüfungen und spätere Remote-Reads. Die Remote-Reads belegen keine UI-Abnahme.

Die Notizen vom 23.12.2026 nennen die iOS-Abnahme für Meldung, Entfernung und Sperre als offen.
`bd show fam-rvzb.2.1` belegt dafür keinen Geräteversuch. Dieser Verweis erhält daher kein Testergebnis.

## Stand und Grenzen

Der Bead enthält umfangreiche lokale Schema-, Synchronisations- und gezielte App-Testnachweise. Diese belegen keine reale iOS-Abnahme. Der aktuelle Beadtext verlangt eine iOS-Prüfung auf einem freigegebenen Release-Kandidaten. Auch Textvorprüfung, Betreiberantwort und weitere Freigabepunkte bleiben offen.

## Verknüpfte Quellen

- [Freigabecheckliste](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md)
- [Inhalts-Sicherheitsabgleich](../../../app-store/CONTENT_SAFETY_1_2.md)

## 2026-12-25 09:50 bis 09:50:36 UTC · Codex · fam-rvzb.2.1 · Meldeformular für KI-Antworten

- Agent Device, iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Kein lokaler App-Code. Scrappy-Testkonto an gehosteter Supabase, Gateway v147, Apple-Sandbox aktiv.
- [Am 23.12.](fam-ouhz.md) prüfte Codex sechs Meldeziele lokal. Dieser Lauf prüft den Einstieg im Store-Build.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| An der [Testantwort von 09:46](fam-ruy5.9.md) die Meldeaktion öffnen | Passende Vorschau, Versand gesperrt | „Inhalt melden“ zeigte die ausgewählte Antwort. „Meldung senden“ war inaktiv. | BESTANDEN | Kein Kontakt zum Betreiber. |
| Einen Grund auswählen und abbrechen | Versand möglich, Rückkehr zum Chat | „Meldung senden“ war aktiv. „Abbrechen“ schloss das Formular. | BESTANDEN | Kein Versand, keine Betreiberantwort, Entfernung oder Sperre geprüft. |

## 2026-12-25 09:54 bis 09:56:02 UTC · Codex · fam-rvzb.2.1 · Kontakt und Rechtstexte

- Agent Device und lokale Texterkennung auf dem iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`.
- Aktives Update unbekannt. Kein lokaler App-Code. Scrappy-Testkonto an gehosteter Supabase. Öffentliche Website ohne Anmeldung.
- [Am 23.12.](fam-ouhz.md) prüfte Codex den Kontakt im Simulator. Die Freigabe verlangte zusätzlich TestFlight.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| In Scrappy „Support & Impressum“ öffnen und den Browser auslesen | Support erkennbar | Die erste Abfrage überschritt die Zeitgrenze des iOS-Werkzeugs. | BLOCKIERT | Kein Hinweis auf einen Ausfall der Website. |
| Support aus der Datenschutzansicht erneut öffnen | Kontaktseite sichtbar | „Support & Kontakt“ und Hilfe zum Konto erschienen. | BESTANDEN | Bildschirmtext um 09:55:42 UTC. Keine Kontaktaufnahme. |
| „Vollständige Datenschutzerklärung“ öffnen | Datenschutzerklärung sichtbar | „Datenschutz“ mit Stand 22. Dezember 2026. | BESTANDEN | Bildschirmtext um 09:55:55 UTC. |
| „Nutzungsbedingungen“ öffnen | Bedingungen sichtbar | Bedingungen für Scrappy mit Stand 23. Dezember 2026. | BESTANDEN | Bildschirmtext um 09:56:02 UTC. Rückkehr zu Scrappy. |

## 2026-12-25 23:29:11 bis 23:29:38 UTC · Codex · fam-rvzb.2.1 · Testticket #5

- Die Probe ergänzt den Abbruch um 09:50 UTC. Das Scrappy-Testkonto nutzte die gehostete Supabase mit normalen Nutzerrechten.
- Lokaler API-Aufruf wie in [createReport](../../../../src/features/feedback/api.ts) auf Basis von `8f348e26`. Dienstversion unbekannt. Kein neuer Gerätelauf.
- Ziel war die [Testantwort von 09:46 UTC](fam-ruy5.9.md) aus Scrappy 1.0 (155), production, `4eec5144`.
- iPhone 11 Pro Max, iOS 27.0.1, aktives Update unbekannt. Der Versand erfolgte separat über die Schnittstelle.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Kennungen, Rolle und Zeit prüfen | Eindeutiges Ziel ohne frühere Meldung | Eine KI-Antwort um 09:46:01 UTC. Keine frühere Chatmeldung des Kontos. | BESTANDEN | Keine Kopie des Chattexts. |
| Einmal `report_shared_content` mit Grund `other` aufrufen | Ein Ticket mit passendem Ziel | #5 um 23:29:37 UTC, Typ `report`, Ziel `chat_message`, Status `open`. | BESTANDEN | Die Funktion akzeptiert nur vorgegebene Gründe. Der Testhinweis steht im selben Ticket. |
| Ticket als meldendes Konto erneut lesen | Grund und Testhinweis sichtbar | Beide genau einmal vorhanden. | BESTANDEN | Kein Entfernen oder Sperren. |
| Betreiberantwort prüfen | Testkonto sieht die Antwort | Um 23:29:38 UTC keine Antwort vorhanden. | BLOCKIERT | Kein Zugriff als Betreiber. Die Anzeige auf iOS bleibt ungeprüft. |

## 2026-12-25 23:32 bis 23:33 UTC · Codex · fam-rvzb.2.1 · Rückmeldung prüfen

- CoreDevice, Simulatorinventar und erneute Abfrage mit dem Scrappy-Testkonto an gehosteter Supabase. Kein erneuter Versand.
- Letzter bekannter Stand auf dem iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`. Aktives Update unbekannt.
- Lokale Jest-Tests auf `8f348e26` mit bestehenden Änderungen. Die Tests ersetzen den Dienst. Kein neuer Build.
- Am 23.12. zeigte der [Simulator](fam-ouhz.md) die lokale Antwort auf Ticket #8. Ticket #5 liegt in einer anderen Umgebung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zugriff auf Ticket #5 am iPhone vorbereiten | App zugänglich | CoreDevice meldete eine erforderliche Codeeingabe. | BLOCKIERT | Installierten Stand nicht erneut abgelesen. |
| Simulator als Alternative prüfen | Bestehende Sitzung nutzbar | iPhone 12 mini mit iOS 26.2 ausgeschaltet. Datenverzeichnis außerhalb des erlaubten Arbeitsvolumens. | BLOCKIERT | Kein Start. Installierter Stand ungeprüft. |
| Ticket über die Schnittstelle abrufen | Antwort vorhanden | Um 23:32:55 UTC ein Ticket, Status offen und keine Betreiberantwort. | BLOCKIERT | Normaler Nutzerzugriff funktionierte. |
| Sechs gezielte Testsammlungen zu Formular, Liste, Detailansicht, Meldung, Schnittstelle und Echtzeit ausführen | Antwort und Status sichtbar | 43 Tests bestanden. | BESTANDEN | Lokale Testdaten. Kein Nachweis einer Betreiberantwort auf Ticket #5. |

## 2026-12-26 01:09 bis 01:12:45 UTC · Codex · fam-rvzb.2.1 · Ticketliste auf Build 155

- Ergänzung zur Prüfung vom 25.12. um 23:32 UTC. CoreDevice bestätigte das entsperrte iPhone 11 Pro Max und Scrappy 1.0 (155).
- iOS zuletzt 27.0.1. Profil production, `4eec5144`, aktives Update unbekannt. Keine lokale App-Änderung am Gerät.
- Agent Device, App-Links und lokale Texterkennung. Scrappy-Testkonto an gehosteter Supabase. Dienstversion unbekannt. Keine weitere Meldung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Scrappy öffnen und Bedienelemente lesen | Liste zugänglich | Die Abfrage der Bedienelemente überschritt die Zeitgrenze. | BLOCKIERT | XCTest meldete eine Zeitüberschreitung. |
| Scrappy mit `fam://settings/feedback` öffnen und Aufnahme auswerten | Liste mit Ticket #5 | „#5“, „Inhalt melden“ und „Offen“ um 01:11 UTC sichtbar. | BESTANDEN | Direkter Start mit URL über CoreDevice. Keine Prüfung von HTTPS-Links. |
| Ticket über die Schnittstelle des Testkontos gegenprüfen | Dasselbe Ticket und derselbe Status | Ein Ticket, ein Grund, ein Testhinweis, Status offen. Um 01:12:15 UTC keine Betreiberantwort. | BESTANDEN | Keine Statusänderung durch Codex. |
| Ticket antippen und die Detailansicht zusätzlich direkt aufrufen | Grund und Testhinweis auf iOS lesbar | Der Tipp überschritt die Zeitgrenze. Beim direkten Aufruf verlangte iOS den Code für XCTest. | BLOCKIERT | Das iPhone war entsperrt. Die Freigabe für UI-Tests ist separat. |

## 2026-12-26 01:15 bis 01:18:36 UTC · Codex · fam-rvzb.2.1 · Testhinweis auf dem iPhone

- Nachkontrolle zur XCTest-Abfrage um 01:12 UTC. Dasselbe iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production.
- Commit `4eec5144`, aktives Update unbekannt. Keine lokale App-Änderung. Testkonto an gehosteter Supabase, Dienstversion unbekannt.
- Agent Device, lokale Texterkennung und lesende Abfrage mit Nutzerrechten. Keine neue Meldung und keine Aktion als Betreiber.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem ersten Versuch erneut ablesen | Ticket sichtbar | Um 01:15 UTC noch die Codeabfrage für XCTest. | BLOCKIERT | Kein Code eingegeben. |
| Detailansicht erneut prüfen | Grund und Kennzeichnung im Ticket | Um 01:17 UTC „Inhalt melden“, „Offen“, `other`, „TESTMELDUNG QA-RVZB-2512“ und „Antworten“ sichtbar. | BESTANDEN | iOS zeigt den Grund im Verlauf als technischen Wert. |
| Nach dem [Linktest](fam-rvzb.2.md) wieder die Ticketliste und direkt die Detailansicht öffnen | Liste und Details passen zusammen | Die Liste zeigte #5. Der direkte Aufruf öffnete dieselbe markierte Testmeldung. | BESTANDEN | Keine private Kennung im Protokoll. |
| Mit dem Server vergleichen | Status und Antwort sichtbar | Um 01:18:33 UTC Status offen, genau ein Ticket und keine Betreiberantwort. | BLOCKIERT | Die Nutzeransicht stimmt mit dem Server überein. |

## 2026-12-26 01:22:19 bis 01:22:56 UTC · Codex · fam-rvzb.2.1 · Antwort auf Ticket #5

- Der Betreiber beauftragte Codex ausdrücklich mit der Antwort auf diese Testmeldung. Die einmalige Freigabe ändert keine Zuständigkeiten.
- Gehostete Supabase, kontrollierter Serverzugriff und gesonderte Abfrage als meldendes Scrappy-Testkonto. Dienstversion unbekannt.
- Agent Device mit XCTest und lokaler Texterkennung. iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production.
- Commit `4eec5144`, aktives Update unbekannt. Keine lokale App-Änderung. Fortsetzung der Prüfung von 01:18 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Ticket, Testhinweis, Grund, Ziel und serverseitige Herkunft prüfen | Nur das freigegebene Testticket ohne frühere Teamantwort | #5 offen. Testkonto, Haushalt und KI-Antwort vom 25.12. um 09:46:01 UTC stimmen überein. | BESTANDEN | Kein privater Inhalt im Protokoll. |
| Status auf `in_progress` setzen, einmal als `staff` antworten und auf `answered` setzen | Eine Bestätigung ohne weitere Maßnahme | Um 01:22:42 UTC bestätigte die Datenbank beide Wechsel und genau eine Antwort. | BESTANDEN | Eingang und Zuordnung bestätigt. Keine Inhalte entfernt. Kein Konto gesperrt. |
| Offene Detailansicht auf 155 beobachten | Hinweis, Antwort und neuer Status ohne Neuladen | Die Ansicht zeigte den Hinweis auf die Teamantwort, „Team“, den Antworttext und „Beantwortet“. | BESTANDEN | Kein App-Wechsel zwischen Versand und erster Anzeige. |
| Liste öffnen und Ticket erneut aufrufen | Status und Antwort bleiben sichtbar | Liste und Detailansicht zeigten „Beantwortet“. Um 01:22:53 UTC sah das Testkonto genau eine Teamantwort. | BESTANDEN | Status `answered`. Ticket nicht geschlossen. |

Die Antwortprobe belegt den technischen Weg über den gehosteten Dienst. Sie belegt keine eigenständige tägliche Sichtung durch den Betreiber.
Die Testmeldung enthielt keinen Vorwurf. Eskalation, Entfernung und Kontosperre waren daher kein Teil dieses Laufs.

## 2026-12-26 22:30:44 bis 22:31:09 UTC · Codex · fam-rvzb.2.1 · Bestehende Antwort auf 162

Die Antwort aus dem Test auf 155 ist auf 162 weiterhin sichtbar. Der Test löste keine neue Meldung aus.

- TestFlight production 1.0 (162), `cb0a6ee1`, iPhone 11 Pro Max, iOS 27.0.1, USB und XCTest.
- Aktives Update unbekannt. Lokale Prüfskripte. Gehostete Supabase und öffentliche Website, Dienstversionen unbekannt. Scrappy-Testkäufer.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Ticket #5 über das meldende Konto lesen | Eine Antwort | Status `answered`. Eine Teamantwort nach rund 113 Minuten. | BESTANDEN | Differenz der Erstellungszeiten. Kein Rückschluss auf andere Tickets. |
| Feedbackliste öffnen und #5 antippen | Antwort und „Beantwortet“ sichtbar | Liste und Detailansicht zeigen „Beantwortet“. Die Detailansicht enthält „Team“ und den Eingangshinweis. | BESTANDEN | Wiederholung nach Update. Kein neuer Versand. |
| Support, Impressum, AGB und Datenschutz aufrufen | Erreichbar mit Kontaktweg | Viermal HTTP 200 mit Mail-Link. Datenschutz enthält das KI-Sprungziel. | BESTANDEN | Kein Mustermann-Text gefunden. Keine Prüfung der rechtlichen Vollständigkeit. |

## 2026-12-28 02:53:50 bis 02:54:12 UTC · Luna-Moderation · fam-rvzb.2.1 · Praktische Betreiberprobe

- Methode: kontrollierte Supabase-API mit den bestehenden Konten `buyer` und `member`.
- Ziel: `ivvebtqasotqpikuydov`. Keine lokale Identität und kein neues Konto.
- Testdaten: neues privates Rezept „Kartoffelsuppe mit Möhren“ mit echten Zutaten und Anleitung.
- Keine Haushaltssperre, kein externer Versand und keine Änderung bestehender Rezepte oder Tickets.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Rollen und Haushalt prüfen | Zwei bestehende Rollen im Demohaushalt | `buyer` als Admin und `member` als Mitglied bestätigt | BESTANDEN | Keine IDs oder privaten Inhalte im Protokoll |
| Rezept anlegen und sichtbar machen | Beide Rollen sehen das neue Rezept | Rezept mit Titel, Zutaten und Anleitung angelegt; `member` sah es | BESTANDEN | Nur dieses neue Rezept verwendet |
| Rezept melden | Neues Ticket mit passendem Ziel | Ticket **#6**, Typ `report`, Grund `other` | BESTANDEN | Meldung als Moderationsprobe gekennzeichnet |
| Ticket priorisieren und entfernen | Rezept entfernen, ohne andere Daten anzufassen | Status `in_progress`; nur dieses Rezept mit `deleted_at` markiert | BESTANDEN | Keine Kontosperre und keine Bildprüfung |
| Staff-Antwort senden | Antwort im selben Ticket sichtbar | Eine Staff-Antwort mit Status `answered` sichtbar | BESTANDEN | Kein externer Versand |
| Mitgliedschaft prüfen | Mitgliedschaft unverändert | Beide Rollen unverändert | BESTANDEN | Keine Sperre und kein erneuter Beitritt nötig |

Der Lauf belegt Melden, Priorisieren, Entfernung und Rückmeldung.
Er belegt keine dringende Eskalation und keine Kontosperre.

## 2026-12-28 02:54:12 UTC · Luna-Moderation · Aggregierte Sichtung

- Betreiberweg: lesender Staff-Zugriff auf `feedback_tickets`.
- Es wurden nur Typ und Status gelesen. Tickettexte und Zielinhalte blieben ungelesen.
- Gesamtzahl: 7 Tickets.
- Status: 2 `report:answered`, 1 `bug:open`, 1 `suggestion:open`, 2 `other:open`.
- Es gab keine offene Meldung vom Typ `report`.

## 2026-12-28 02:57:38 UTC · Luna-Moderation · fam-rvzb.2.1 · Dringende praktische Betreiberprobe

- Methode: kontrollierte Supabase-API mit den bestehenden Konten `buyer` und `member`.
- Ziel: `ivvebtqasotqpikuydov`. Keine neue Identität und kein lokaler Nutzer.
- Testdaten: eigenes privates Rezept „Gemüseeintopf mit Kartoffeln“.
- Die Meldung und jede Antwort kennzeichneten die Übung ausdrücklich.
- Keine externe Stelle, keine Kontosperre und keine Änderung der Mitgliedschaft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Rezept anlegen und sichtbar machen | Beide Rollen sehen das Rezept | `member` sah Titel und Anleitung | BESTANDEN | Harmloses eigenes Testrezept |
| Dringende Meldung erstellen | Ticket mit eindeutiger Übungsmarkierung | Ticket **#7** als `report` mit `other` | BESTANDEN | Keine echte Gefahr und keine falsche Anschuldigung |
| Priorisieren und intern eskalieren | Sofortige interne Bearbeitung | Status `in_progress`; interne Staff-Nachricht | BESTANDEN | Keine externe Eskalation |
| Rezept entfernen | Nur das Probe-Rezept verschwindet | `deleted_at` gesetzt; `member` sah keine aktive Zeile | BESTANDEN | Keine Sperre |
| Rückmeldung senden | Absender sieht Antwort und Abschluss | Ticket `answered`; beide Staff-Antworten waren dem Meldenden sichtbar | BESTANDEN | Drei Nachrichten im Thread: eine Nutzerzeile und zwei Staff-Zeilen |
| Haushalt prüfen | Mitgliedschaft bleibt gleich | Beide Rollen unverändert | BESTANDEN | Keine Einladung und kein Beitritt verändert |

Die erste technische Nachprüfung erwartete fälschlich zwei statt drei Nachrichten.
Eine lesende Aggregatprüfung bestätigte danach drei Nachrichten und den Status `answered`.

## 2026-12-28 03:13 UTC · Luna-Moderation · Versuch aktuelle iOS-Abnahme

- Zielgerät: freigegebenes physisches iPhone 11 Pro Max mit iOS 27.0.1.
- Ziel-App: `com.goldjunge91.fam1`.
- Kein neuer Build und kein Kauf. Der iPhone-12-mini-Eintrag betrifft nur einen Simulator.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Physisches iPhone 11 Pro Max mit signiertem Runner öffnen | Gerät startet und App öffnet | Der einmalige Runner-Versuch endete ohne nutzbare App-Sitzung. Der Gerätestatus meldete `passcodeRequired = true`. | BLOCKIERT | Kein erneuter Versuch. Keine Produktänderung. |
| Installierten Build 162 lesen | Version und Build sind eindeutig | `devicectl` bestätigte Version 1.0 und Build 162 auf iOS 27.0.1. | BESTANDEN | Der Installationsstand stammt aus der Geräteabfrage. |
| Geladenes Update lesen | Geladenes Update ist eindeutig | Der geladene Update-Stand blieb unbekannt. | BLOCKIERT | Der Gerätestatus blockierte die UI-Prüfung. |
| XCTest-Snapshot ausführen | UI und Meldung auf iOS prüfen | Der Snapshot meldete `COMMAND_FAILED`. Der physische Runner erreichte keine UI. | BLOCKIERT | Kein Produktfehler belegt. Nutzer muss das iPhone entsperren. |

Die iOS-Abnahme bleibt offen. Der frühere Build-162-Nachweis bleibt unverändert.

## 2026-12-28 · Luna-Moderation · Physisches iPhone und Textvorprüfung

- `xcrun devicectl list devices` fand das physische iPhone 11 Pro Max verbunden.
- `devicectl device info apps` bestätigte Scrappy 1.0, Build 162 auf iOS 27.0.1.
- Das Gerät war gekoppelt, per USB verbunden und im Entwicklermodus.
- Der Sperrstatus meldete `passcodeRequired = true` und `unlockedSinceBoot = true`.
- Der Bildschirm blieb für die Aufnahme schwarz. Der aktuelle Entriegelungszustand war daher nicht nutzbar.
- Der frühere unsignierte Agent-Device-Versuch konnte keinen XCTest-Runner bauen.
- `xcodebuild build-for-testing` endete damals mit Code 65. Dieser historische Geräteversuch bleibt separat dokumentiert.
- Der frühere iPhone-12-mini-Simulatorversuch endete mit einem Daemon-Timeout. Dieser Befund betrifft nicht das physische iPhone.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Installierten Stand lesen | Build 162 und Version 1.0 | Version 1.0, Build 162 bestätigt | BESTANDEN | Kein Nachweis eines geladenen Updates |
| App auf dem physischen iPhone öffnen | App und UI erreichbar | App im Vordergrund; Screen-Aufnahme schwarz | BLOCKIERT | Gerät braucht nutzbare Entriegelung |
| XCTest-Snapshot ausführen | UI und Meldung auf iOS prüfen | Runner-Build scheitert mit Code 65 | BLOCKIERT | Provisioning-Profil fehlt; kein Produktfehler belegt |
| Identitätsfreie Textprüfung | Offline-Regeln prüfen | `shared-text-guard.test.ts`: 8/8 bestanden | BESTANDEN | Serverseitige Vollabdeckung bleibt offen |
| Meldeformular und API prüfen | Meldeziele und RPC-Vertrag prüfen | 23/23 Tests in zwei Feedback-Suites bestanden | BESTANDEN | Keine Geräteabnahme |

`fam-j587` bestätigt Hinweise für Produkt, Rezeptentwurf und Chat.
Der ältere Lauf `fam-ouhz` dokumentiert eine frühere Abweichung.
`fam-j587` überholt diese Beobachtung für den aktuellen Stand.
Das aktuelle Gerät konnte die bestätigten Hinweise wegen Sperrstatus nicht erneut prüfen.

Die technische Probe prüft keine tägliche Besetzung. Sie bestätigt interne Eskalation nur als Übung.

## 2026-12-28 03:51 UTC · Luna-Moderation · Erneuter physischer Geräteversuch

- Methode: vorhandener signierter XCTest-Runner aus `real162.py`.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0, Build 162.
- Das Gerät war entsperrt. Es wurden keine Konten, Käufe oder Builds verändert.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App mit dem signierten Runner öffnen | Scrappy startet auf Build 162 | Runner endete mit Status 0. Scrappy und die Ansichten Datenschutz, Essen und Gesundheit, Kinderregeln, Lebensmittelregeln, Tagebuch und Einstellungen waren erreichbar. | BESTANDEN | Kein neuer Build und kein Kauf |
| UI-Snapshot für Meldeweg und Texthinweise | UI und Hinweise auslesen | Snapshot endete mit `COMMAND_FAILED`, obwohl Scrappy erkannt wurde. | BLOCKIERT | Kein Produktfehler belegt. Keine weitere Geräteaktion |
| Runner schließen | Sitzung sauber beenden | Runner endete mit Status 0. | BESTANDEN | Keine Datenänderung |

Der aktuelle Geräteversuch bestätigt den Start auf Build 162.
Der Snapshot bestätigt den Meldeweg und Texthinweise nicht.

## 2026-12-28 03:52 UTC · Luna-Moderation · Geräteblockade nach Runner-Sitzung

- Ein bereinigtes Skript nutzte dieselbe signierte Runner-Konfiguration.
- Ein Snapshot ohne aktive Sitzung meldete `SESSION_NOT_FOUND`.
- Der anschließende Startversuch meldete CoreDevice-Fehler 10002.
- Apple verlangte ein entsperrtes, vertrauenswürdiges und verfügbares Gerät.
- `devicectl` meldete gleichzeitig `passcodeRequired = true` und `unlockedSinceBoot = true`.

Der Geräteversuch endet damit als `BLOCKIERT`.
Es gab keinen weiteren Start, keine Kontenänderung und keinen Produktivschreibzugriff.

## 2026-12-28 03:55 UTC · Luna-Moderation · Begrenzte Entsperrprüfung

- Ein lokales Skript prüfte den Sperrstatus höchstens 120 Sekunden.
- Es las nur `passcodeRequired` und gab keine UI-Referenzen oder privaten Zeilen aus.
- Der Status blieb bei allen Abfragen `passcodeRequired=true`.
- Der Runner startete nicht. Das Skript endete nach 120 Sekunden.

Dieser Lauf führte keine Aktion auf dem gesperrten Gerät aus.

## 2026-12-28 04:10 UTC · Luna-Moderation · Physische Abnahme mit entsperrtem Gerät

- Gerät: iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0, Build 162.
- `passcodeRequired=false` und `unlockedSinceBoot=true` waren vor dem Start bestätigt.
- Der vorhandene signierte Runner startete die App. Der Runner endete mit Status 0.
- Die Sitzung blieb beim Schließen ohne Datenänderung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App starten | Build 162 öffnet die App | Scrappy öffnete die Übersicht. Datenschutz, Essen und Gesundheit, Kinderregeln, Lebensmittelregeln, Tagebuch und Einstellungen waren erreichbar. | BESTANDEN | Physisches iPhone, keine neue Installation |
| Meldeweg öffnen | Feedbackliste und Ticketdetails sind erreichbar | `fam://settings/feedback` öffnete die Liste. Ticket #5 zeigte Status `Beantwortet`. | BESTANDEN | Bestehendes Ticket, kein neuer Versand |
| Staff-Antwort prüfen | Meldende Person sieht die Antwort | Ticket #5 zeigte die Teamantwort vollständig. | BESTANDEN | Keine private Nachricht kopiert |
| Textvorprüfung im Rezeptformular | Gesperrter Text zeigt einen Hinweis vor dem Speichern | Eine Eingabe blieb vor dem Weiter-Schritt bearbeitbar. Die Eingabe wurde nicht gespeichert. | ABGEBROCHEN | Der spätere Weiter-Schritt ist im folgenden Lauf dokumentiert |
| Sitzung schließen | Gerät bleibt unverändert | Runner endete mit Status 0. | BESTANDEN | Keine Kontenänderung und kein Kauf |

Der physische Start und der Meldeweg sind auf Build 162 bestätigt.
Die Eingabeprüfung war vor dem Weiter-Schritt noch nicht abgeschlossen.

## 2026-12-28 04:12 UTC · Luna-Moderation · Textvorprüfung beim Weiter-Schritt

- Das Rezeptformular nutzte eine synthetische, harmlose Nullfolge aus der bestehenden Guard-Prüfung.
- Die Eingabe blieb lokal und wurde nicht gespeichert oder abgesendet.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Weiter mit gesperrtem Rezepttext | Verständlicher Hinweis, kein Schrittwechsel | Der Dialog „Dieser Text verletzt die Inhaltsregeln. Bitte ändere ihn und versuche es erneut.“ erschien. | BESTANDEN | Physischer Build 162 |
| Hinweis bestätigen und abbrechen | Keine Speicherung und keine Meldung | Hinweis mit „OK“ bestätigt. Formular mit „Verwerfen“ abgebrochen. | BESTANDEN | Keine Datenänderung |

## 2026-12-28 · Luna-Moderation · Direkter Meldeweg erneut angefordert

- `devicectl` meldete vor dem Versuch `passcodeRequired=true` und `unlockedSinceBoot=true`.
- Der direkte Einstieg „Inhalt melden“ aus Rezept oder Chat wurde deshalb nicht geöffnet.
- Keine neue Meldung, keine Sperre und keine Mitgliedschaftsänderung.
- Die Haushaltssperre mit Einladungsprüfung bleibt durch [fam-xevd](fam-xevd.md) vom 26.12. belegt.

## 2026-12-28 · Luna-Moderation · Kombinierte technische Abnahme

- Der physische Start auf Build 162, Ticket #5 und der Text-Hinweis beim Weiter-Schritt sind belegt.
- Die Betreiberproben #6 und #7 belegen Melden, Priorisieren, Entfernung und Rückmeldung.
- Der Chat-Meldeweg bleibt durch den physischen Lauf vom 25.12. auf Build 155 belegt.
- Der Git-Abgleich bestätigt den unveränderten Meldeweg bis zum aktuellen Stand.
- `fam-xevd` vom 26.12. belegt Haushaltssperre, Einladungssperre und Anzeigeentzug.
- Der akzeptierte Bildcache-Fall `fam-17d5` bleibt als Grenze dokumentiert.

Die technischen Kriterien von `fam-rvzb.2.1` sind damit abgedeckt.
Die tägliche Sichtung bleibt Betreiberpflicht. Apple-Freigabe ist kein technisches Gate dieses Beads.

## 2026-12-28 04:17 UTC · Luna-Moderation · Technischer Abgleich

- Der Git-Abgleich verglich `4eec5144` bis `228c61ec` für Chat-Meldeweg, `report-content-sheet.tsx` und `24_feedback.sql`.
- Der Git-Abgleich verglich `8f348e26` bis `228c61ec` für Haushaltssperre, Einladungspfad und Anzeigeentzug.
- Frühere Arbeitsstände enthielten lokale Änderungen. Dieser Vergleich belegt daher keine fremden lokalen Arbeitskopien.
- `fam-og8pi`, `fam-xevd`, der physische Chatlauf vom 25.12. und der Build-162-Lauf ergänzen den technischen Nachweis.

Der Bead bleibt geschlossen.
