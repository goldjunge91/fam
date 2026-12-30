# Scrappy 1.0 auf dem eingereichten iPhone-Build

Build 155 öffnete fünf Ansichten über App-Links. Beide Abo-Ansichten zeigten die erwarteten Europreise.

## 2026-12-26 01:17 bis 01:18:36 UTC · Codex · fam-rvzb.2 · App-Links

- iPhone 11 Pro Max, iOS zuletzt 27.0.1. CoreDevice bestätigte Scrappy 1.0 (155), production, `4eec5144`. Aktives Update unbekannt.
- Agent Device und lokale Texterkennung nach Starts mit CoreDevice und URL. Keine lokale App-Änderung.
- Scrappy-Testkonto an gehosteter Supabase. Apple-Sandbox, Preisfunktion zuletzt v7. Keine Käufe oder Wiederherstellungen ausgelöst.
- Vergleich mit der [Preisprüfung](fam-wgb9.md) vom 24.12. und dem [Nachtest](fam-ruy5.12.md) nach der Serverkorrektur vom 25.12.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| `fam://settings/plus-and-ai?tier=ai` öffnen | KI mit zwei Tarifen | Monat 8,99 €, Jahr 74,99 €. | BESTANDEN | Schaltflächen für Kauf und Wiederherstellung sichtbar. |
| `fam://settings/plus-and-ai?tier=plus` öffnen | Plus mit zwei Tarifen | Erste Aufnahme zeigte „Preise werden geladen“. | ABGEBROCHEN | Vor dem Ladeende zur Datenschutzansicht gewechselt. |
| `fam://settings/privacy` öffnen | Datenschutztext | Hinweise zu Kaufstatus, Sentry und PostHog sichtbar. | BESTANDEN | Keine Messung des Netzverkehrs. |
| `fam://settings/feedback` öffnen | Ticketliste | #5 mit Status „Offen“. | BESTANDEN | [Testmeldung](fam-rvzb.2.1.md) vom 25.12. |
| Plus erneut aufrufen und nach neun Sekunden lesen | Beide Europreise | Monat 4,99 €, Jahr 44,99 €. | BESTANDEN | Keine Aussage zur genauen Ladezeit. |
| Ticketdetail über den App-Link zum eigenen Ticket öffnen | Passende Meldung | Testhinweis und Status offen sichtbar. | BESTANDEN | Betreiberrückmeldung ausstehend. |

Die Starts mit vorgegebener App und URL prüfen die Navigation innerhalb von Scrappy.
Sie prüfen weder die Auswahl durch Safari noch universelle HTTPS-Links oder die Anmeldung nach einer Passwortänderung.

## 2026-12-26 01:19 bis 01:20:56 UTC · Codex · fam-rvzb.2 · Wiederherstellung ohne aktive Rechte

- iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt. Keine lokale App-Änderung.
- Agent Device mit XCTest und lokaler Texterkennung. Scrappy-Testkonto an gehosteter Supabase. Apple-Sandbox und RevenueCat. Keine neuen Käufe.
- Die [früheren Versuche](fam-ruy5.12.md) umfassten eine abgebrochene Anmeldung im Simulator und erfolgreiche Wiederherstellungen mit aktiven Rechten auf 155.
- Für diesen Lauf sollten ohne aktive Rechte weder eine Erfolgsmeldung noch eine Freischaltung erscheinen. Bei einer Apple-Abfrage war ein Abbruch vorgesehen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| In Plus „Käufe wiederherstellen“ wählen | Keine Freischaltung | „Wiederherstellen fehlgeschlagen“ und „Keine aktiven Käufe gefunden.“ | BESTANDEN | Kein neuer Kauf. Die Preisansicht blieb nach Bestätigung erreichbar. |
| In KI „Käufe wiederherstellen“ wählen | Keine Freischaltung | Wiederherstellung fehlgeschlagen. Keine Erfolgsbestätigung. | BESTANDEN | Der Dialog ließ sich schließen. |
| Apple-Anmeldung abbrechen | Kein Erfolg nach Abbruch | Bei beiden Wiederherstellungen erschien kein Anmeldedialog zur Auswahl. | BLOCKIERT | Kein Abmelden oder Wechsel des Apple-Kontos. Kein Abbruchnachweis für 155. |
| Freigaben als Testnutzer lesen | Beide Rechte inaktiv | Um 01:20:55 UTC beide Statuswerte falsch. Beide Ablauffelder leer. | BESTANDEN | Ein sichtbarer Testhaushalt. Daraus folgt kein genauer Ablaufzeitpunkt. |
| Testticket erneut öffnen | Detailansicht erreichbar | Testhinweis sichtbar, Status offen. | BESTANDEN | Der Server meldete um 01:20:50 UTC weiterhin keine Betreiberantwort. |

## 2026-12-26 01:24 bis 01:30 UTC · Codex · fam-rvzb.2 · Zweites Testkonto

- Gehostete Supabase. Getrennte Konten für Kauf und Mitglied. Kein Versand einer E-Mail, kein Eingriff in Abo-Rechte.
- iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Device Hub und Agent Device. Vorhandener iPhone-12-mini-Simulator, iOS 26.2, Scrappy 1.0 (1), development-local.
- Metro 8188 mit `8f348e26` und vorhandenen Änderungen unter anderem an Einkauf, KI-Schalter und PostHog. Keine simulierte Premiumfreigabe.
- Wiederholung mit zwei Konten. Der [Kaufnachweis](fam-ruy5.12.md) vom 25.12. prüfte nur das Käuferkonto im Testhaushalt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Haushalt vor dem Beitritt lesen | Testhaushalt ohne aktive Rechte | Nur der Administrator, Plus und KI aus. | BESTANDEN | Kein neuer Kauf. |
| Separates Testkonto erstellen und vor Einladung abfragen | Kein Zugriff auf den Haushalt | Kein Haushalt sichtbar. | BESTANDEN | Der Betreiber genehmigte die Kontoanlage. |
| Als Administrator einmal einladen und als Mitglied über `redeem_invite` beitreten | Zwei getrennte Rollen, eine Nutzung | Um 01:26:52 UTC sahen beide Konten denselben Haushalt. Einladung einmal aufgebraucht. | BESTANDEN | Reguläre Nutzerrechte für Einladung und Beitritt. |
| Vier Testsammlungen zu Haushaltsrechten, RevenueCat und lokalen Einstellungen prüfen | Keine falsche Freigabe | 30 Tests bestanden. | BESTANDEN | Lokale Tests ohne Apple-Kauf. |
| Im Simulator vom Käuferkonto zum Mitglied wechseln | Anmeldung des zweiten Kontos | E-Mail eingetragen. Aufzeichnungsoption ohne Aufnahme unzulässig. Das Werkzeug konnte die Passworteingabe danach nicht bestätigen. | BLOCKIERT | Kein bestätigter Login in diesem Lauf. |
| Auf 155 Plus aufrufen | Beide Preise sichtbar | Die Ansicht bot erneutes Laden an. | BLOCKIERT | Nach dem Kontowechsel. Ursache offen. |

## 2026-12-26 04:00 bis 04:04 UTC · Codex · fam-rvzb.2 · Mitglied ohne eigene Käufe

- Fortsetzung mit denselben Geräten und Arbeitsständen. Das iPhone verlangte erneut den Gerätecode.
- Gehostete Supabase, Preisfunktion zuletzt v7. Agent Device, App-Links, getrennte Nutzersitzungen und lesender Abgleich der Abo-Zuordnung.
- Keine Abo-Rechte von Hand gesetzt. Kein Testkauf und kein KI-Aufruf in diesem Lauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Eingabefeld nach ungültiger XCTest-Sitzung erneut prüfen, fokussieren und anmelden | Separates Mitglied angemeldet | Simulator bestätigte das Mitgliedskonto um 04:01:40 UTC. | BESTANDEN | Passwort nicht in der Passwortverwaltung gespeichert. |
| Optionale Angaben überspringen, Einrichtung abschließen und Mitglieder öffnen | Bestehender Haushalt mit zwei Personen | Nach erneutem Tipp auf „Zum Dashboard“ erschien die Übersicht. Ein Administrator und „Scrappy QA Mitglied (Du)“, Rolle Mitglied. | BESTANDEN | Kein zweiter Haushalt. |
| Plus und KI nacheinander am Simulator öffnen | Beide ohne aktive Freigabe | Beide Ansichten zeigten Monats- und Jahresangebote. Die Einstellungen boten „Plus & KI ansehen“ an. | BESTANDEN | Alle vier Europreise sichtbar. Kein Hinweis auf erzwungene Rechte. |
| Assistent öffnen | Abo-Sperre | „AI-Abo erforderlich“ und „AI ansehen“ sichtbar. | BESTANDEN | Keine persönliche KI-Zustimmung des Mitglieds. |
| Käufer, Mitglied und serverseitige Zuordnungen vergleichen | Rechte inaktiv, keine eigenen Käufe des Mitglieds | Beide Haushaltsansichten stimmten überein. Kein aktiver Kauf des Administrators. Keine Zuordnung des Mitglieds. | BESTANDEN | 04:03:23 UTC. |
| Preise als Käufer mit frischer Sitzung nachprüfen | Vier verfügbare Preise | HTTP 200 für beide Angebote. Plus 4,99 und 44,99 Euro. KI 8,99 und 74,99 Euro. | BESTANDEN | 04:03:50 bis 04:03:54 UTC. Dies prüft nicht die Sitzung auf dem iPhone. |
| Käufergerät für erneute Apple-Sandbox-Freigabe ansprechen | Kaufdialog erreichbar | CoreDevice meldete eine erforderliche Codeeingabe. | BLOCKIERT | Die gemeinsame Freigabe nach Kauf ist damit noch nicht belegt. |

## 2026-12-26 04:05 bis 04:07 UTC · Codex · fam-rvzb.2 · Käuferkonto nach dem Wechsel im Simulator

- iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- CoreDevice, Agent Device und lokale Texterkennung. Gehostete Supabase und Apple-Sandbox. Keine lokale App-Änderung.
- Das frühere Käuferkonto war auch im Simulator angemeldet. Die App ruft beim regulären Abmelden `auth.signOut()` ohne lokalen Geltungsbereich auf.
- Die installierte Supabase-Bibliothek verwendet dabei standardmäßig alle Sitzungen dieses Kontos. Das kann die erneute Anmeldung am iPhone erklären.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Plus über den App-Link aufrufen | Käufer sieht das Angebot | Nach dem Entsperren erschien die Scrappy-Anmeldung. | BLOCKIERT | Kein Beleg für einen Preisfehler. |
| Sichere Eingabe vorbereiten | Formular zugänglich | Die Bildschirmabfrage verlor den Zugriff. CoreDevice meldete erneut eine erforderliche Codeeingabe. | BLOCKIERT | Keine Kaufbestätigung. Das zweite Konto blieb im Simulator angemeldet. |

## 2026-12-26 04:10 bis 04:16 UTC · Codex · fam-rvzb.2 · Anmeldung des Käufers

- iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Agent Device mit vorhandenem XCTest-Programm, CoreDevice und lokale Texterkennung. Keine Änderung der installierten App.
- Gehostete Supabase, Käufer als Administrator. Apple-Sandbox vorgesehen. Kein Kauf in diesem Lauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Sitzungen und die Kaufzuordnungen abfragen | Übereinstimmender Haushalt vor dem Kauf | Zwei Rollen, beide Abos aus. Mitglied ohne eigenen Kauf und ohne KI-Zustimmung. | BESTANDEN | 04:10:37 UTC. |
| Käuferkonto auf dem iPhone erneut anmelden | Anmeldung möglich | Die E-Mail erschien nach erneutem Entsperren. Der Passwortvorschlag überdeckte Teile des Formulars. | BLOCKIERT | Die erste Eingabe brach bei gesperrtem Gerät ab. |
| Vorschlag schließen und Passwortfeld ansprechen | Eingabe im geschützten Feld | XCTest meldete eine abweichende Eingabelänge. Das Feld blieb leer. | BLOCKIERT | Die weitere Abfrage lieferte einen schwarzen Bildschirm. CoreDevice meldete erneut eine Sperre. |
| Diagnoseausgaben prüfen | Keine Testpasswörter im Protokoll | Codex entfernte Treffer aus zwei lokalen Diagnosedateien. Die Nachprüfung fand dort keine weiteren Treffer. | BESTANDEN | Nur lokale Testausgaben. Keine Rohdaten im Prüfbericht. |

## 2026-12-26 04:17 bis 04:18 UTC · Codex · fam-rvzb.2 · Ansichten und Prüfstatus

- Lokale Jest-Tests auf `8f348e26` mit bestehenden Änderungen. Kein Gerät, keine Transaktion und kein App-Update.
- App Store Connect, lesende Abfrage zu Scrappy 1.0. Die Geräteabnahme bleibt getrennt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abo-Anzeige und Assistent mit verschiedenen Rechten prüfen | Passende Angebote und Sperren | 146 Tests in zwei Sammlungen bestanden. | BESTANDEN | `plus-and-ai-promo-card.test.tsx` und `assistant-screen.test.tsx`. Kein Nachweis der Übertragung zwischen Geräten. |
| Einreichung und letzten Upload vergleichen | Versionen eindeutig zugeordnet | 155 weiterhin `WAITING_FOR_REVIEW`, 160 letzter Upload. Veröffentlichung manuell. | BESTANDEN | 04:18:36 UTC. Keine Freigabe durch Apple. |

## 2026-12-26 04:16 bis 04:24 UTC · Codex · fam-rvzb.2 · Verbindung zum Käufergerät

- Fortsetzung der Anmeldung auf dem iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`.
- Aktives Update unbekannt. Keine lokale App-Änderung. CoreDevice und getrennte Sitzungen auf der gehosteten Supabase.
- Apple-Sandbox Deutschland vorgesehen. Kein Kauf, keine manuelle Änderung der Rechte. Simulator weiterhin als zweites Mitglied vorgesehen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vor der erneuten Eingabe die Gerätesperre prüfen | Entsperrtes iPhone erreichbar | Erst verlangte iOS den Code. Danach brach die Verbindung ab. Auch die verlängerte Abfrage scheiterte. | BLOCKIERT | Die Geräteliste führte das iPhone weiter als verbunden. Die automatische Prüfung endete ohne Eingabe. |
| Als Käufer und Mitglied den Haushalt abfragen | Übereinstimmende Rechte | Zwei Mitglieder. Beide Abos inaktiv. Keine Kaufzuordnung oder KI-Zustimmung des zweiten Mitglieds. | BESTANDEN | 04:22:31 UTC. Keine Aussage über die Freigabe nach einem Kauf. |
| Plus und anschließend KI auf das Mitglied übertragen | Rechte einzeln und gemeinsam sichtbar | Den Apple-Kaufdialog erreichte dieser Lauf nicht. | BLOCKIERT | Kein Beleg für einen Fehler der Haushaltsfreigabe. |

## 2026-12-26 04:27 bis 04:30 UTC · Codex · fam-rvzb.2 · Käuferanmeldung über USB

- Käufer auf iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Mitglied auf iPhone 12 mini im Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, Metro mit `8f348e26` und vorhandenen Änderungen.
- Agent Device mit vorhandenem XCTest-Programm. Gehostete Supabase, RevenueCat und Apple-Sandbox Deutschland. Keine manuelle Rechtevergabe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Abbruch um 04:24 UTC beide Konten und die Abos prüfen | Gleicher Haushalt ohne aktive Rechte | Administrator und Mitglied. Keine eigene Kaufzuordnung oder KI-Zustimmung des Mitglieds. | BESTANDEN | 04:27:20 UTC. RevenueCat bestätigte später alle vier früheren Testabos als abgelaufen. |
| Scrappy am iPhone öffnen und das Käuferkonto anmelden | Zugriff auf die Abo-Auswahl | Nach erneuter Fokussierung gelang die Anmeldung. Scrappy zeigte das Jahresangebot für 44,99 Euro. | BESTANDEN | Die erste Eingabeprüfung fand den erwarteten Tastaturhinweis nicht. Der Geräteabgleich bestätigte Build 155. |
| Im Simulator die Einstellungen prüfen | Angebot statt Freigabe | „Plus & KI für den ganzen Haushalt“ und „Plus & KI ansehen“. | BESTANDEN | Nach dem Öffnen der Testsitzung. Der erste Abruf ohne Sitzung schlug fehl. |
| Plus jährlich auf dem iPhone auswählen | Apple zeigt das Testangebot | „Plus jährlich“, 44,99 Euro, „Nur zu Testzwecken“ und Bestätigung über Seitentaste. | BESTANDEN | Danach sperrte sich das Gerät. Um 04:29:45 UTC noch keine aktiven Rechte. |

## 2026-12-26 04:31 bis 04:32 UTC · Codex · fam-rvzb.2 · Plus in der Apple-Sandbox gekauft

- Käufer auf iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Mitglied auf iPhone 12 mini im Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, Metro mit `8f348e26` und vorhandenen Änderungen.
- Agent Device mit vorhandenem XCTest-Programm. Gehostete Supabase, RevenueCat und Apple-Sandbox Deutschland. Keine manuelle Rechtevergabe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Entsperren Abo-Zuordnung und Kaufansicht prüfen | Kein unbeabsichtigter Kauf | Scrappy zeigte wieder „Jahresabo für 44,99 € starten“. RevenueCat und Haushalt meldeten kein aktives Abo. | BESTANDEN | 04:31:05 UTC. Keine gezielte Betätigung der Abbruchtaste belegt. |
| Plus erneut auswählen und per Seitentaste bestätigen | Apple bestätigt den Testkauf | Der Betreiber bestätigte den Kauf am Gerät. Apple zeigte „Dein Kauf war erfolgreich.“ | BESTANDEN | Jahresabo Plus. Der Dialog zeigte „Nur zu Testzwecken“. |
| Vor dem Schließen des Apple-Dialogs beide Konten lesen | Noch keine Aussage über die endgültige Freigabe | Bis 04:32:46 UTC kein aktives Abo bei RevenueCat oder im Haushalt. Der Simulator zeigte weiterhin das Angebot. | BLOCKIERT | iOS sperrte das Gerät vor dem Schließen des Dialogs. |

## 2026-12-26 04:36 bis 04:38 UTC · Codex · fam-rvzb.2 · Plus beim zweiten Mitglied

- Käufer auf iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Mitglied auf iPhone 12 mini im Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, Metro mit `8f348e26` und vorhandenen Änderungen.
- Agent Device mit vorhandenem XCTest-Programm. Gehostete Supabase, RevenueCat und Apple-Sandbox Deutschland. Keine manuelle Rechtevergabe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Entsperren Apple-Erfolg bestätigen und beide Konten abgleichen | Nur Plus aktiv | Um 04:36:40 UTC meldeten beide Konten Plus aktiv und KI inaktiv. Nur der Käufer hatte eine Plus-Zuordnung. | BESTANDEN | RevenueCat bestätigte `fam_plus_yearly`, App Store, Sandbox. Kauf 04:31:47 UTC, zunächst gültig bis 05:31:47 UTC. |
| Einstellungen beim Mitglied offen lassen und Plus aufrufen | Plus aktiv, keine zusätzliche Zahlung | Um 04:36:47 UTC noch das Angebot. Beim Öffnen der Plus-Ansicht „Plus ist aktiv“ und „Gilt für alle aktuellen Haushaltsmitglieder.“ | BESTANDEN | Danach auch „Plus ist aktiv. Abo verwalten“ in den Einstellungen. Kein Kauf und keine Wiederherstellung beim Mitglied. |
| Am Mitgliedskonto KI und Assistent prüfen | KI bleibt gesperrt | KI zeigte beide Angebote. Der Assistent zeigte „AI-Abo erforderlich“. | BESTANDEN | Keine KI-Zustimmung oder Übermittlung. |
| Auf 155 den Kaufabschluss prüfen und „Erneut versuchen“ wählen | Aktive Freigabe auf dem Käufergerät | „Haushaltsfreigabe noch nicht aktiv“ erschien zweimal. Um 04:37:54 UTC meldeten beide Konten weiterhin Plus aktiv. | FEHLGESCHLAGEN | Gegenprobe über die Haushaltsdaten und den Simulator. Die Ursache ist offen. |
| „Später“ wählen, zum Home-Bildschirm wechseln und Plus wieder öffnen | Aktive Freigabe | „Plus aktiv“ und „Euer Haushalt nutzt alle Plus-Funktionen.“ | BESTANDEN | Kein neuer Kauf. Die Anzeige korrigierte sich nach dem App-Wechsel. |

## 2026-12-26 04:38 bis 04:41 UTC · Codex · fam-rvzb.2 · Plus und KI beim zweiten Mitglied

- Käufer auf iPhone 11 Pro Max, iOS zuletzt 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Mitglied auf iPhone 12 mini im Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, Metro mit `8f348e26` und vorhandenen Änderungen.
- Agent Device mit vorhandenem XCTest-Programm. Gehostete Supabase, RevenueCat und Apple-Sandbox Deutschland. Keine manuelle Rechtevergabe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| KI jährlich auswählen und den Apple-Dialog prüfen | Nur Testkauf | 74,99 Euro jährlich und „Nur zu Testzwecken“. Nach Gerätesperre erschien das Angebot erneut. Der Betreiber bestätigte den Testkauf. | BESTANDEN | RevenueCat bestätigte `fam_ai_yearly`, App Store, Sandbox. Kauf 04:40:12 UTC, zunächst gültig bis 05:40:12 UTC. |
| Beide Konten und die Zuordnungen abfragen | Gemeinsame Rechte ohne eigenen Kauf des Mitglieds | Die erste Abfrage meldete „client check failed“. Um 04:40:27 UTC stimmten beide Sitzungen überein. Beide Abos aktiv, nur dem Käufer zugeordnet. | BESTANDEN | Zweite Bestätigung um 04:41:16 UTC. Die Ursache des ersten Abfragefehlers ist offen. |
| Einstellungen beim Mitglied unverändert offen lassen | KI erscheint zusätzlich zu Plus | Um 04:40:34 UTC noch „Plus ist aktiv“. Bei der nächsten Abfrage vor 04:40:45 UTC „Plus & KI sind aktiv“. | BESTANDEN | Kein App-Wechsel und keine Wiederherstellung am Simulator. |
| Beim Mitglied beide Abo-Ansichten öffnen | Beide Abos gelten für das Mitglied | „KI ist aktiv“ und „Plus ist aktiv“. Beide zeigten „Gilt für alle aktuellen Haushaltsmitglieder.“ | BESTANDEN | Keine manuell gesetzten Rechte. Kein zweiter Kauf durch das Mitglied. |
| Assistent öffnen und persönliche Einwilligung prüfen | Keine Abo-Sperre. Zustimmung bleibt getrennt. | „95 Credits übrig“ und „Nachricht senden“ statt „AI-Abo erforderlich“. Der Server bestätigte keine KI-Zustimmung des Mitglieds. | BESTANDEN | Keine Nachricht gesendet. Keine Aussage über die Verarbeitung einer Anfrage dieses Mitglieds. |
| Käuferanzeige nach dem KI-Kauf und nach „Erneut versuchen“ kontrollieren | Freigabe erkennbar | Beide Male „Haushaltsfreigabe noch nicht aktiv“. Nach „Später“ blieb das Kaufangebot sichtbar. | FEHLGESCHLAGEN | Wie bei Plus. Siehe `fam-x6w7o`. Der Server bestätigte beide Rechte. |
| Zum Home-Bildschirm wechseln und KI wieder öffnen | Tatsächlicher Status erscheint | „Euer Haushalt nutzt alle KI-Funktionen“ und „KI aktiv“. | BESTANDEN | Kein weiterer Kauf. Aktives App-Update unbekannt. |

## 2026-12-26 22:30 bis 22:41 UTC · Codex · fam-rvzb.2 · Endkontrolle auf 162

Apple führt die sieben Positionen weiter in der Warteschlange. Die Veröffentlichung bleibt manuell.

- Echtes iPhone 11 Pro Max, iOS 27.0.1, USB und XCTest, TestFlight production 1.0 (162), `cb0a6ee1`. Geladenes Update unbekannt.
- Lokale Prüfskripte. Scrappy-Testkäufer, gehostete Supabase, Version unbekannt. Dazu Apple-API, Paketvergleich und öffentliche [OSV-Daten](https://osv.dev/).

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 22:30 bis 22:33 Meldung und Kontakt prüfen | Ticket beantwortet und Kontakt erreichbar | [Eine Antwort und vier Seiten mit HTTP 200](fam-rvzb.2.1.md). Offene Meldungen 0. In Bearbeitung 0. Beantwortet 1. Geschlossen 0. | BESTANDEN | Momentaufnahme der Anzahl ohne Nachrichtentexte. |
| 22:33 Funktionen prüfen | Typecheck, Format und gezielte Tests grün | Prüfung erfolgreich. Erster Testaufruf enthielt den Funktionspfad doppelt. Nach Korrektur 64 Tests bestanden. | BESTANDEN | `check:functions`, `test:functions` für Webhook, Status und Preise. |
| 22:34 Einreichung und Bilder lesen | Sieben Positionen und 24 Bilder | Version 1.0 (162), zwei Gruppen und vier Abos in `WAITING_FOR_REVIEW`. Galerie unverändert. | BESTANDEN | Manueller Modus. |
| Produktionspaket und Lockdatei prüfen | Aktueller Befund | 16 hohe Paare im Produktionsgraphen. 51 insgesamt, keine kritischen. | BESTANDEN | [Reichweitenprüfung](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md#abhängigkeiten-in-build-162). Kein Nachweis der Risikofreigabe. |
| 22:36 Testprofil und Seite „Konto löschen“ öffnen | Aktive Sitzung und Löschweg sichtbar | Testprofil, Warnung zu privaten Daten und „Account löschen“ sichtbar. | BESTANDEN | Kein neuer Login und keine Kontolöschung. |
| 22:36 bis 22:41 Produktdaten abfragen | Nur Deutschland und keine Erweiterung | Alle vier Abos auf Stufe 1, nur DEU. App kostenlos, DEU als einziges von 175 Gebieten. Erweiterung aus. | BESTANDEN | DE und EN mit Support, Beschreibungen, Suchbegriffen und Werbetexten. |
| Altersfragebogen lesen | Angaben für 1.0 abgleichen | 16+, Nutzerinhalte und Werbung an. Dating und Standortfreigabe aus. | BLOCKIERT | Die Werbeangabe bedarf der Klärung. Keine Apple-Änderung. |

## 2026-12-27 00:37 bis 00:43 UTC · Codex · fam-rvzb.2 · Abos und Apple-Status

Beide Rollen sahen beide Freigaben. Apple führte weiterhin alle sieben Positionen in der Warteschlange.

- [Geräte und Belege](fam-x6w7o.md) vom 27.12. TestFlight 1.0 (162), `cb0a6ee1`, iPhone 11 Pro Max, iOS 27.0.1.
- Mitglied auf iPhone 12 mini im Simulator, iOS 26.2, Entwicklungsclient 1.0 (1). Nachgeladenes Update unbekannt.
- Apple-Sandbox, RevenueCat und gehostete Supabase. Lokale Prüfskripte. App Store Connect nur gelesen.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Plus nach Ablauf prüfen | Direkte Bestätigung | Apple meldete Erfolg. Scrappy bestätigte direkt die Freigabe. Mitglied sah Plus um 00:38:43. | BESTANDEN | Manuell abgelesen. RevenueCat meldete eine erneute Aktivierung. |
| KI mit bestehendem Abo prüfen | Beide Konten aktiv | Mitglied um 00:40:31, iPhone um 00:41:58 aktiv. | BESTANDEN | Kein neuer KI-Kauf. |
| Beide Tarife getrennt wiederherstellen und Verlängerung lesen | Sofort aktiv ohne App-Wechsel | Plus um 00:42:23, KI um 00:42:37. Beide Verlängerungen aus. | BESTANDEN | Pro Tarif Erfolgsmeldung, Häkchen und „Fertig“ gemeinsam sichtbar. |
| Apple um 00:43 UTC abgleichen | Einreichung und Bilder stimmen | Alle sieben Positionen in `WAITING_FOR_REVIEW`. 24 von 24 Bildern stimmen mit C2 überein. Hinweise bestätigt. | BESTANDEN | Manueller Modus. Keine Apple-Entscheidung. |

## 2026-12-27 00:53 bis 00:57 UTC · Codex · fam-rvzb.2 und fam-q6sul · Einreichung und Kreativ-Inhalte

Die Einreichung für Scrappy 1.0 (162) ist abgeschlossen. Apple hat die App noch nicht freigegeben.

- App Store Connect per API und in Safari. Geprüfter Commit `cb0a6ee1`. Keine Änderung an Apple oder der App.
- Administrativer Abgleich ohne Gerätelauf. Gerät, Betriebssystem und App-Update entfallen. Prüfzeit der API um 00:53:39 UTC.
- Die Einreichung vom 26.12. um 21:34:51 UTC beendet den Einreichungsauftrag nach Vorgabe des Betreibers.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Version, Build und Positionen nachlesen | Genau sieben Positionen | Version 1.0, Build 162, zwei Abo-Gruppen und vier Produkte. Alle warten auf Prüfung. | BESTANDEN | Manuelle Veröffentlichung bleibt eingestellt. |
| C2 mit beiden Sprachfassungen vergleichen | 24 Bilder vollständig | Je zehn iPhone-Bilder. Drei deutsche und ein englisches Watch-Bild. | BESTANDEN | Alle 24 Prüfsummen stimmen. |
| Kopfzeile und Suchergebnisse einzeln für Deutsch und Englisch (USA) aufrufen | Alle vier Platzierungen prüfen | Alle vier zeigen keinen Inhalt. Die Upload-Fläche der Version ist deaktiviert. | BESTANDEN | Optionale Kreativ-Inhalte. Keine Auswirkung auf die eingereichten Bildschirmfotos. |
| Lokale PNG-Dateien prüfen | Richtige Maße und Farbraum | Kopfzeile 3840 × 1646. Suche 1920 × 1280. Beide sRGB ohne Transparenz. | BESTANDEN | Zwei Ausschnitte eines textfreien Motivs. Lokal unter `/Volumes/Programme/Scrappy-Galerie/Kopfzeile-Suche-162/`. Keine Übertragung an Apple. |

Apple-Quellen vom 27.12.2026

- [Verwaltung und gesonderte Prüfung von Kreativ-Inhalten](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-your-app-store-assets)
- [Bildmaße und sichtbare Bereiche](https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications)
- [Gestaltung der Produktseite](https://developer.apple.com/app-store/asset-best-practices/)
