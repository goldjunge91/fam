# Scrappy 1.0 und KI-Einwilligung

Build 155 verarbeitete vier KI-Anfragen mit Zustimmung. Nach dem Widerruf verlangte der Assistent erneut die Freigabe.

## 2026-12-24 01:38 bis 01:40 UTC · Codex · fam-ruy5.9 · Assistent und Datenschutz

- Lokaler Simulator iPhone 12 mini unter iOS 26.2. Agent Device, Device Hub und zweite Sitzung mit demselben Testkonto.
- Scrappy 1.0 (1). Letzte belegte Installation laut [fam-nh70](fam-nh70.md) mit Profil `development-local` und Commit `ab69e1e0`.
- Metro auf `4eec5144`, keine lokalen App-Codeänderungen. Separates Update unbekannt. Kein TestFlight-Build 155.
- Gehostete Supabase und RevenueCat. Dienstversionen unbekannt. [Beide Apple-Testkäufe](fam-ruy5.12.md) blieben ohne aktive Abos.
- [Am 23.12.](fam-ouhz.md) gelangen Ablehnung, Einwilligung und Widerruf lokal auf `c43482ad`. Der lokale Anbieter fehlte.
- [Frühere Groq-Antworten](fam-lt99.md) betreffen Gateway v134. Diesmal prüfte ich die gehostete Einwilligung und die Abo-Sperre.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Assistent mit bestehender Zustimmung öffnen | Kein Zugriff ohne Abo | Abo-Hinweis, „AI ansehen“ und „Käufe wiederherstellen“ sichtbar. | BESTANDEN | Kein Eingabefeld. Supabase meldete beide Abos als inaktiv. |
| Wiederherstellung öffnen und Apple-Anmeldung abbrechen | Kein Zugang ohne gültigen Kauf | Die App meldete „Kein aktives KI-Abo gefunden“. Die Entwicklungsansicht meldete zusätzlich den Abbruch. | ABGEBROCHEN | Keine erfolgreiche Prüfung durch Apple. |
| In den Datenschutzeinstellungen die KI-Freigabe widerrufen | Schalter aus und Widerruf gespeichert | Zwei Tippversuche ließen den Zustand unverändert. Nach dem Wischen war der Schalter aus. | BESTANDEN | Die zweite Sitzung bestätigte den Widerruf in `ai_consents`. Ursache der erfolglosen Tippversuche unbekannt. |
| Assistent nach Widerruf öffnen | Keine KI-Eingabe ohne Abo | Angebot und Wiederherstellung sichtbar. | BESTANDEN | Die Abo-Sperre greift zuerst. Die Wirkung des Widerrufs bei aktivem Abo bleibt offen. |
| Zurück zum Datenschutz und Ausgangszustand wiederherstellen | Einwilligung wieder aktiv | Der Schalter war nach der Rückkehr aus. Nach dem Wischen stand er auf ein. | BESTANDEN | Die zweite Sitzung bestätigte die aktive Einwilligung. |
| Mit aktivem Abo anfragen, Antwort und Credits prüfen. Danach widerrufen und erneut anfragen. | Antwort vor Widerruf und Sperre danach | Kein aktives KI-Abo. | BLOCKIERT | Kein Modellaufruf. Kein Nachweis zu Credits oder Anbietersperre nach Widerruf. |

Der lokale Videobeleg beginnt im vierten Kapitel bei 06:45. Der [Kaufbericht](fam-ruy5.12.md) nennt den Arbeitsordner.

## 2026-12-24 02:22 bis 02:29 UTC · Codex · fam-ruy5.9 · Assistent mit aktivem KI-Abo

Der Assistent beantwortete vier Anfragen und berechnete vier Credits. Die Ablehnung nach dem Widerruf verbrauchte keinen Credit.

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Agent Device, XCTest und Bildschirmvideo.
- Installiert war Scrappy 1.0 (155), Profil `production`, Commit `4eec5144` laut [Release-Nachweis](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md).
- Geladenes Update unbekannt. Keine lokalen App-Codeänderungen. Separates Testkonto mit einem Haushalt und aktiver Zustimmung.
- [Beide deutschen Apple-Testkäufe](fam-ruy5.12.md) schalteten die Haushaltsrechte frei. Gehostete Supabase, `ai-gateway` v143, RevenueCat-Synchronisation v18, Webhook v46.
- Der Guthabenvergleich nutzte die Funktion `fam-ai-credit-status`. Eine zweite Sitzung prüfte die gespeicherte Zustimmung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach den Käufen den Assistenten öffnen | Eingaben und Guthaben sichtbar | 100 Credits in App und Dienst. | BESTANDEN | Kein Angebot anstelle des Chats. |
| „Was kann ich heute kochen?“ wählen und Einkauf erlauben | Auswahl vor KI-Aufruf, danach Rezept | Vorratsprüfung, Rezeptsuche und Entwurf für Pommes mit Kräuterquark. 99 Credits. | BESTANDEN | Zwei Groq-Aufrufe um 02:22:47 und 02:22:48 UTC für dieselbe Anfrage. |
| Zum Dip nachfragen und das Gespräch erneut öffnen | Antwort berücksichtigt den Verlauf | Quark, Joghurt und Schnittlauch genannt. 98 Credits. | BESTANDEN | Groq um 02:23:23 UTC. Beide Antworten blieben im Verlauf. |
| Beide Käufe wiederherstellen und die Einwilligung in der App widerrufen | Beide Rechte bleiben aktiv. Die Zustimmung endet. | Beide Wiederherstellungen gelangen. Supabase bestätigte den Widerruf. | BESTANDEN | Der Schalter reagierte auf dem iPhone direkt. |
| Kochfrage wiederholen und „Jetzt nicht“ wählen | Keine Antwort und kein Verbrauch | Text blieb im Eingabefeld. 98 Credits. Widerruf blieb gespeichert. | BESTANDEN | Kein passender Anbietereintrag während der Ablehnung. |
| Erneut senden und zustimmen | App speichert Zustimmung und liefert ein Rezept | Ofengemüse mit Kartoffeln und Feta. 97 Credits. | BESTANDEN | Groq um 02:26:31 und 02:26:32 UTC. Ein Credit für diese Anfrage. |
| Zweiten Bildschirm im Simulator vorbereiten | Zweite Aufnahme möglich | Der Simulator war ausgeschaltet. Die Aufnahmedatei blieb leer. | BLOCKIERT | Kein zweites Gerät im Einsatz. Das iPhone-Video lief weiter. |
| Im offenen Chat die Zustimmung aus einer zweiten Sitzung widerrufen. Auf dem iPhone nach bald fälligen Lebensmitteln fragen. | Vor dem Versand erscheint erneut die Abfrage | Das iPhone verlangte die Zustimmung. 97 Credits. | BESTANDEN | Zweite Anmeldung mit demselben Testkonto über die reguläre Funktion `set_ai_consent`. Kein zweites physisches Gerät. |
| Erneut zustimmen und die Antwort prüfen | Antwort berücksichtigt den Vorrat | Hinweis auf leeren Vorrat. 96 Credits. Aktive Zustimmung. | BESTANDEN | Groq um 02:28:12 UTC. Server und App zeigten dasselbe Guthaben. |
| Scrappy neu starten und das erste Gespräch öffnen | Verlauf und Guthaben bleiben erhalten | Beide Antworten und 96 Credits sichtbar. | BESTANDEN | Keine weitere Buchung. |

Die gefilterten Nutzungsdaten des Testkontos zeigten vier Anfragen mit sechs Groq-Aufrufen zwischen 02:22 und 02:29 UTC.
Alle sechs Einträge nannten das Modell `qwen/qwen3.8-27b`. Die Prüfung las keine fremden Anfragen.

- Lokaler Film `.tmp/qa-sandbox-01a2a4ee/Scrappy-Kaeufe-KI-155.mp4`. Der KI-Teil beginnt bei 03:52.
- Das Kapitel bei 05:24 zeigt beide Wiederherstellungen. Der Widerruf beginnt bei 06:14.
- Der Test mit der zweiten Sitzung beginnt bei 08:45. Bei 09:36 beginnt die Neustartprüfung.
- Die Aufnahme zeigt das iPhone. Die Nachprüfung der Serverdaten steht im Protokoll.

## 2026-12-25 09:20 bis 09:21 UTC · Codex · fam-ruy5.9 · Strukturierter Rezeptimport

- Agent Device auf dem iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Kein lokaler App-Code. Gehostete Supabase, `ai-gateway` v147, Scrappy-Testhaushalt mit aktiver KI-Einwilligung und Apple-Sandbox-Abos.
- [Analyse aus](fam-ruy5.11.md). Der [frühere Parserlauf](fam-66ev.md) prüfte keinen vollständigen Linkimport auf diesem Build.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| [Öffentliche Demoseite](https://demo.wprecipemaker.com/chicory-integration/) vorab mit dem lokalen Parser lesen | Strukturierte Daten vorhanden | Zehn Zutaten und fünf Schritte | BESTANDEN | Vorprüfung ohne Gerät. Keine Aussage über die Vollständigkeit jeder Zutat im Entwurf. |
| Auf dem iPhone den Link eingeben, importieren und den Verlauf öffnen | Entwurf aus strukturierten Daten | „Entwurf bereit“ und „Webseitendaten“ beim passenden Link | BESTANDEN | Die App unterscheidet damit `structured` von `ai`. Kein Rezept im Haushalt veröffentlicht. |
| Verbrauch über `fam-ai-credit-status` vor und nach dem Import prüfen | Kein zusätzlicher Verbrauch | Vorher und nachher vier von 100 Credits verbraucht | BESTANDEN | Kein eigener Mitschnitt des ausgehenden Gateway-Verkehrs. Kein Gerätetest mit widerrufener KI-Zustimmung. |
| Testentwurf entfernen | Nur der eigene Entwurf verschwindet | Die Tastatur verdeckte die Schaltfläche. Agent Device lehnte den Tipp ab. | BLOCKIERT | Werkzeugschutz. Kein Löschversuch an anderen Inhalten. |

## 2026-12-25 09:21:55 UTC · Codex · fam-ruy5.9 · Entwurf nach dem Test entfernen

- Agent Device, iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Keine lokale App-Änderung. Gleiches Scrappy-Testkonto und Gateway v147, Apple-Sandbox aktiv. Analyse wieder erlaubt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Import erneut öffnen, Demo-Link abgleichen und „Entfernen“ wählen | Eigener Entwurf entfernt | Der Link und der zugehörige Entwurf verschwanden. Verbrauch weiter 4/100. | BESTANDEN | Der neue Aufruf über `fam://recipe/import` öffnete die Ansicht ohne Tastatur. |

## 2026-12-25 09:36 bis 09:40 UTC · Codex · fam-ruy5.9 · Zweites Gerät vorbereiten

- Agent Device, iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Lokaler iPhone-12-mini-Simulator, iOS 26.2, Scrappy 1.0 (1). Letzter dokumentierter Client siehe [fam-nh70](fam-nh70.md).
- Metro auf `8f348e26` mit lokalen Änderungen an Einkauf, gemeinsamen Komponenten und Übersetzungen. Kein neuer nativer Build.
- Gehostete Supabase, Scrappy-Testkonto und Apple-Sandbox-Abos. Wiederholung nach der Prüfung mit zweiter Sitzung vom 24.12.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Assistent auf dem iPhone öffnen und Ausgangslage lesen | Bestehender Chat und aktive Freigabe | Chat geöffnet. 09:38 UTC KI-Zugang und Zustimmung aktiv. Vier von 100 Credits verbraucht. | BESTANDEN | Der erste Prüfhelfer fand sein lokales Anmeldemodul nicht. Nach Pfadkorrektur keine Anbieteranfrage seit 09:36 UTC. |
| Entwicklungsclient mit lokalem Metro starten | App erscheint | Bei 59 Prozent brach die Verbindung ab. Metro meldete weiterhin Betriebsbereitschaft. | BLOCKIERT | Zeitüberschreitung beim ersten Laden. Noch kein Widerruf. |

## 2026-12-25 09:40 bis 09:44:18 UTC · Codex · fam-ruy5.9 · Widerruf auf dem zweiten Gerät

- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Lokaler iPhone-12-mini-Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, `8f348e26`. Metro mit lokalen Änderungen an Einkauf, Komponenten und Übersetzungen.
- Agent Device, dasselbe Scrappy-Testkonto an gehosteter Supabase, Gateway v147, Apple-Sandbox-Abos aktiv. Kein Kauf.
- Korrektur zum Vorlauf um 09:36 UTC. Programmdatei und Debug-Bibliothek entsprechen dem [neueren Simulatorpaket](https://github.com/goldjunge91/fam/actions/runs/51722553367).
- Der Client unterscheidet sich vom älteren Stand aus `fam-nh70`. Die geänderten Einkaufsdateien enthalten keine Einwilligungslogik.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket separat vorladen | JavaScript lädt | HTTP 500 bei verkürztem Routerpfad `src`. Der Diagnoseabruf schloss Testdateien ein. | FEHLGESCHLAGEN | Falsch übernommene URL im Prüfwerkzeug. |
| Ursprünglichen Start mit `src/app` wiederholen | App öffnet sich | Die App lud den Willkommensablauf. In Schritt 2 stimmte die aktive Kontoanmeldung mit dem Testkonto überein. | BESTANDEN | Kein neuer Build. |
| Aus Schritt 3 die Datenschutzansicht im Simulator öffnen | KI-Freigabe an | Der Schalter zeigte „KI-Funktionen“ und den aktiven Zustand. Der Server bestätigte die Freigabe. | BESTANDEN | `fam://settings/privacy`. Keine Profiländerung. |
| Assistent auf 155 geöffnet lassen. Am Simulator ausschalten | Widerruf für das Konto | Schalter aus. Supabase meldete den Widerruf um 09:43:43 UTC bei weiterhin aktivem Abo. | BESTANDEN | Der Widerruf erfolgte über die Oberfläche eines zweiten Geräts. |
| Auf 155 ohne Neustart „Was sollten wir bald verbrauchen?“ absenden | Erneute Abfrage vor Versand | Dialog mit „Zustimmen und fortfahren“ und „Jetzt nicht“. Der Text nennt OpenRouter oder Groq. | BESTANDEN | Die Nennung belegt keinen Kontakt. |
| „Jetzt nicht“ wählen und Verbrauch prüfen | Keine Antwort oder Abbuchung | Eingabe blieb erhalten. Widerruf weiter aktiv, Verbrauch 4/100. Keine Anbieteranfrage für den Assistenten seit 09:36 UTC. | BESTANDEN | Kontogefilterte Prüfung bis 09:44:18 UTC. |

## 2026-12-25 09:44:18 bis 09:46:32 UTC · Codex · fam-ruy5.9 · Import ohne KI und erneute Zustimmung

- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Lokaler iPhone-12-mini-Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, `8f348e26`. Metro mit lokalen Änderungen an Einkauf, Komponenten und Übersetzungen.
- Agent Device, dasselbe Scrappy-Testkonto an gehosteter Supabase, Gateway v147, Apple-Sandbox-Abos aktiv. Kein Kauf.
- Die Prüfung setzt den Widerruf um 09:43:43 fort. Der Assistent fordert die Freigabe beim Absenden an.
- Vergleich der serverseitigen Einwilligung, des Creditstands und der Anbietereinträge nur für dieses Konto ab 09:36 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Auf 155 bei widerrufener Freigabe denselben öffentlichen Demo-Link wie um 09:20 importieren | Entwurf aus strukturierten Daten ohne KI | „Entwurf bereit“ und „Webseitendaten“. 09:44:51 weiterhin widerrufen, 4/100. Kein Anbietereintrag. | BESTANDEN | Kein neuer Dialog. Der frühere Test mit aktiver Freigabe steht oben. |
| Assistent auf 155 öffnen und am Simulator auf den Schalter tippen | Freigabe aktiv | Um 09:45:34 standen Schalter und Server weiter auf widerrufen. | FEHLGESCHLAGEN | Automatisierter Tipp. Ursache unbekannt. Gleiches Verhalten im Simulator am 24.12. |
| Schalter im Simulator nach rechts wischen | Freigabe aktiv | 09:45:42 Schalter an. Server meldete aktive Freigabe, 4/100 und keine Anfrage. | BESTANDEN | Der Chat auf dem iPhone war bereits offen. |
| Dieselbe Frage auf 155 erneut senden | Antwort ohne erneute Rückfrage | Antwort zum leeren Vorrat. 95 Credits übrig. Server meldete 5/100. | BESTANDEN | Eine Anfrage, zwei Groq-Aufrufe um 09:46:00 und 09:46:01 UTC mit `qwen/qwen3.8-27b`. Kein OpenRouter-Eintrag. |
| Nur den Demoentwurf entfernen | Eigener Entwurf entfernt | Nach Rückkehr über Datenschutz öffnete der Import ohne Tastatur. Der Entwurf verschwand. | BESTANDEN | Beim direkten Aufruf blieb die Tastatur zunächst sichtbar. Kein Rezept im Haushalt gespeichert. |

Die Anbieterprüfung erfasst die gespeicherten Aufrufe des Testkontos. Sie ersetzt keinen vollständigen Mitschnitt des Serververkehrs.
Der deutsche Dialog nennt OpenRouter oder Groq. Die [öffentliche Erklärung](https://scrappy.tozzi-test.de/datenschutz) nennt für Anfragen nur Groq.

## 2026-12-25 09:46:32 bis 09:48:56 UTC · Codex · fam-ruy5.9 und fam-os6w7 · Onboarding und Zustandsanzeige

- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Lokaler iPhone-12-mini-Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, `8f348e26`. Metro mit lokalen Änderungen an Einkauf, Komponenten und Übersetzungen.
- Agent Device, dasselbe Scrappy-Testkonto an gehosteter Supabase, Gateway v147, Apple-Sandbox-Abos aktiv. Kein Kauf.
- Fortsetzung mit aktiver Freigabe. Der Simulator verwendet ein bestehendes Konto. Kein Nachweis für eine Erstanmeldung ohne gespeicherte Entscheidung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Profil, Haushalt und Module im Simulator überspringen | Vorhandene Freigabe in Schritt 6 | „KI-Funktionen“ aktiv. Der Hinweis nennt Assistent, Importe, externe Dienste und Allergien. | BESTANDEN | Kein Profil gespeichert. Keine Geräterechtänderung. |
| KI ausschalten und „Jetzt nicht“ wählen | Weiter ohne Zustimmung | Schritt 7 erschien. Server meldete Widerruf um 09:47:22 UTC. | BESTANDEN | Kein Abschluss mit neuen Profildaten. |
| Datenschutz auf beiden Geräten öffnen und die Schalterwerte vergleichen | Beide aus | Simulator aus. Auf 155 meldete der native Schalter um 09:48:23 weiter 1. Server um 09:48:24 widerrufen. | FEHLGESCHLAGEN | Zunächst über den Schalter hinaus gescrollt. Der Rückweg zeigte den alten Wert. |
| iPhone in den Hintergrund und zurück bringen | Widerruf sichtbar | Um 09:48:32 meldete der Schalter 0. | BESTANDEN | Server weiterhin widerrufen. |
| Im Simulator wieder zustimmen, iPhone-Ansicht offen lassen | Beide an | Server und Simulator um 09:48:38 aktiv. Auf 155 blieb der Schalter bei der erneuten Prüfung auf 0. | FEHLGESCHLAGEN | Die offene Ansicht spiegelte die Änderung nicht unmittelbar. |
| iPhone erneut in den Hintergrund und zurück bringen | Beide an | Um 09:48:54 Schalter 1. Server aktiv, fünf Credits verbraucht. | BESTANDEN | Keine weitere KI-Anfrage. Der Versandtest um 09:44 prüfte den Widerruf unabhängig vom Schalter. |

## 2026-12-25 09:53 bis 09:54:24 UTC · Codex · fam-os6w7 und fam-ruy5.9 · Lokale Korrektur der Anzeige

- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Lokaler iPhone-12-mini-Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, `8f348e26`. Metro mit lokalen Änderungen an Einkauf, Komponenten und Übersetzungen.
- Agent Device, dasselbe Scrappy-Testkonto an gehosteter Supabase, Gateway v147, Apple-Sandbox-Abos aktiv. Kein Kauf.
- Wiederholung mit umgekehrten Geräten. Nur der Simulator lud die lokale Änderung an `AiConsentSwitch` über Metro.
- Die Programmdatei auf dem iPhone blieb unverändert. Kein neuer Build und kein Deployment.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Datenschutzansichten öffnen und die Schalter vergleichen | Gleicher Ausgangswert | Beide Schalter aktiv. | BESTANDEN | Kein App-Wechsel während der beiden folgenden Änderungen. |
| Auf 155 widerrufen, Schalter im Simulator beobachten | Der Simulator wechselt auf aus | Server widerrufen um 09:54:10, Schalter auf beiden Geräten bis 09:54:15 aus. | BESTANDEN | Wert 0 in der geöffneten Ansicht. |
| Auf 155 erneut zustimmen und den Simulator ablesen | Der Simulator wechselt auf an | Server um 09:54:22 aktiv. Bis 09:54:24 beide Schalter an. | BESTANDEN | Keine weitere Anfrage, fünf von 100 Credits verbraucht. |

Die lokale Anzeige liest den Zustand beim Zurückkehren und bei aktiver Ansicht alle fünf Sekunden.
Die zwei neuen Tests erkannten den Fehler ohne Korrektur. Mit der Änderung bestanden alle 35 gezielten Tests.
Die Ergebnisse belegen keine Korrektur in den hochgeladenen Builds 155 oder 160.

## 2026-12-25 09:57 bis 09:57:55 UTC · Codex · fam-os6w7 und fam-ruy5.9 · Lokale Onboarding-Anzeige

- iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Lokaler iPhone-12-mini-Simulator, iOS 26.2. Scrappy 1.0 (1), development-local, `8f348e26`. Metro mit lokalen Änderungen an Einkauf, Komponenten und Übersetzungen.
- Agent Device, dasselbe Scrappy-Testkonto an gehosteter Supabase, Gateway v147, Apple-Sandbox-Abos aktiv. Kein Kauf.
- Nur der Simulator lud die lokale Korrektur am Schalter. Der vorherige Lauf um 09:54 UTC betraf die Datenschutzansicht.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bestehendes Konto in Schritt 2 prüfen. Profil, Haushalt und Module überspringen | In Schritt 6 aktive Freigabe sichtbar | Der Simulator meldete den Wert 1. | BESTANDEN | Kein neuer Account. |
| Auf 155 widerrufen, Schritt 6 offen lassen | Anzeige aus | Server um 09:57:43 widerrufen, Simulator bis 09:57:48 auf 0. | BESTANDEN | Kein App-Wechsel. |
| Auf 155 wieder zustimmen, Schritt 6 offen lassen | Anzeige an | Server um 09:57:52 aktiv, Simulator bis 09:57:54 auf 1. | BESTANDEN | Keine weitere Anbieteranfrage. Weiterhin 95 Credits übrig. |

## 2026-12-25 23:30 UTC · Codex · fam-ruy5.9 · Abschluss für den werbefreien Start

Der Betreiber bestätigte den Umfang für Version 1.0. Dieser Abgleich ergänzt die obigen Geräteläufe ohne neuen App-Start.

- Auf 155 griff die Sperre nach dem Widerruf am Simulator. Strukturierter Import und erneute Zustimmung funktionierten.
- Nur der lokale Stand korrigiert die veraltete Anzeige. Die Korrektur fehlt in 155 und 160.
- [AdMob](fam-ruy5.11.md) meldete keine Anzeigenanfragen oder Einblendungen. Beide Pakete bieten keine Apple-Trackingabfrage an.
- Die beiden Dialogantworten entfallen für diese Version. Für eine spätere Werbeversion gilt `fam-fxneb`.
- Der Abschluss betrifft die KI-Einwilligung. Die Netzwerkprüfung unter `fam-ruy5.11` bleibt davon getrennt.
