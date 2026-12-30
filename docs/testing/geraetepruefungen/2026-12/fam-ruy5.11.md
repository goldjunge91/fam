# Geräteprüfung: Datenschutzansicht

## 2026-12-22 · UTC-Zeit unbekannt · Codex · fam-ruy5.11 · Datenschutz und Tracking-Ansicht

- Methode: manuelle Sichtprüfung der installierten App.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1.
- App: `fam` 0.0.6 (151), TestFlight-Client. Der Client stammt laut Bead von `c23adc98`; er enthält nicht die nachfolgend genannten Änderungen aus `main` `8a312c6e`.
- Backend: nicht geprüft. Testrolle: angemeldeter Testnutzer; keine Einwilligung geändert.
- Ergebnis: **BESTANDEN** für Sichtbarkeit der bestehenden Einstellungen; **BLOCKIERT** für Datenflussprüfung der Version 1.0.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Datenschutz-Einstellungen, Werbeoptionen und Rechtstext-Links öffnen. | Angaben sind sichtbar und verständlich. | PostHog-Einstellung, Werbeoptionen und Links erschienen. | BESTANDEN | `fam-ruy5.11`, Notes vom 22.12. Keine Änderung an Einwilligung. |
| Netzwerkziele mit und ohne Tracking auf dem Release-Kandidaten vergleichen. | Tatsächliche Datenflüsse entsprechen Apple-Angaben. | Kein Netzwerkvergleich für Version 1.0. | BLOCKIERT | `fam-ruy5.11`; installierter Build 151 enthält den neuen KI-Schalter und Manifest-Änderungen von `main` nicht. |

## 2026-12-25 08:31 bis 08:33 UTC · Codex · fam-ruy5.11 · Gerätezugang

- Apple CoreDevice meldete ein gekoppeltes iPhone 11 Pro Max. Die aktuelle iOS-Version blieb unbekannt.
- Scrappy 1.0 (155), production laut Upload von `4eec5144`. Das geladene Update blieb unbekannt.
- Lokale Änderungen betreffen das installierte Paket nicht. Kein Kontozugriff, kein Backendtest und kein Kauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Installierte App mit der Apple-Zuordnung vergleichen | Gleicher Build | Beide melden 155. Der jüngste Upload trägt 160. | BESTANDEN | `devicectl device info apps` und App Store Connect. |
| Gerätestatus für den Netzwerkvergleich abfragen | Stabile Verbindung | Erste Abfrage möglich. Danach Zeitüberschreitung und Fehler 0xE8000003. | BLOCKIERT | CoreDevice konnte die Verbindung nicht aufbauen. Keine Aussage zu PostHog, AdMob oder ATT. |

## 2026-12-25 08:35 bis 09:00 UTC · Codex · fam-ruy5.11 · Analyse aus und an

- iPhone 11 Pro Max, iOS 27.0.1, USB, Agent Device und Instruments Network. Die Verbindung gelang nach dem Vorlauf.
- Scrappy 1.0 (155), production, `4eec5144`. Das aktive Update blieb unbekannt. Keine lokale Codeübertragung.
- Scrappy-Testkonto, gehostete Supabase, `ai-gateway` v147, `revenuecat-prices` v3. Keine Zahlung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Verbindungsfehler die vorhandene Testsitzung öffnen | Richtiger Testnutzer | Die erste Automatisierung meldete ein belegtes Gerät. Die bestehende Sitzung öffnete Scrappy. | BESTANDEN | Profil und Datenschutzansicht kontrolliert. |
| Hinweise und Schalter lesen | Aktueller Speicherhinweis, keine Werbeoptionen | Die Ansicht beschreibt verschlüsselte Sitzungsdaten und den geschützten Schlüssel. KI aktiv. Keine Werbeoption zwischen Analyse und Rechtstexten. | BESTANDEN | Gegenprüfung zu [fam-ouhz](fam-ouhz.md). Kein ATT-Dialog im beobachteten Ablauf. |
| PostHog ausschalten und Plus öffnen | Analyse aus | Nach dem Wechsel erschien die Einstellungsübersicht. Beim erneuten Öffnen zeigte die App „PostHog erlauben“. | BESTANDEN | Der Wechsel verließ die Datenschutzansicht. |
| PostHog wieder erlauben und Plus öffnen | Ursprüngliche Auswahl wiederherstellen | Die App nahm die Eingabe an und wechselte erneut zur Einstellungsübersicht. | BESTANDEN | Eingabe beobachtet. Das beweist keinen Versand. |
| Netzwerk im Vorlauf, bei ausgeschalteter Analyse und beim Einschalten vergleichen | Zielserver je Zustand erkennen | Instruments zeichnete 18, 30 und 52 Sekunden auf. Der Export lieferte keine auswertbaren HTTP-Aufgaben für Scrappy. | BLOCKIERT | Auch erwartete Kontrollziele fehlten. Kein Negativnachweis für Werbung. Keine Rohdaten im Repository. |

## 2026-12-25 09:07 bis 09:13 UTC · Codex · fam-ruy5.11 · iOS-App-Datenschutzbericht

- Gleiches iPhone 11 Pro Max, iOS 27.0.1. Die Systemeinstellungen zeigten den bereits aktiven Bericht für Scrappy.
- Installiert war 1.0 (155), production, `4eec5144`, aktives Update unbekannt. Die Siebentagesansicht umfasst auch frühere Installationen.
- Keine Anmeldung im Bericht. Die Auswertung nutzte nur Scrappy-Einträge. iOS zeigt keine Serverversionen oder übertragenen Felder.
- Die Uhrzeiten in der Tabelle entsprechen der Gerätezeit in Deutschland. Sie liegt eine Stunde vor UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach den leeren Instruments-Daten die direkten Kontakte lesen | Bekannte Kontrollziele | Supabase, Sentry, Expo, PostHog, RevenueCat und Apple-Sandbox sichtbar. | BESTANDEN | Letzte sichtbare Kontakte für PostHog und RevenueCat am 25.12. um 09:58. Die Ansicht zeigt keine einzelnen Einwilligungszustände. |
| Vier sichtbare Google-Ziele einzeln öffnen und jeweils Scrappy prüfen | Keine neuen Werbekontakte im Testfenster | Letzter Kontakt zu `googleads.g.doubleclick.net` am 23.12. um 03:53. Für `g.doubleclick.net`, `pubads.g.doubleclick.net` und `fundingchoicesmessages.google.com` jeweils 22.12. um 22:53. | BESTANDEN | Alle vier Zeitpunkte liegen vor dem Upload von 155 am 23.12. um 17:59 UTC. Keine Zuordnung der früheren Kontakte zu einem bestimmten Build. |
| Datenarten und ATT-Zustände vergleichen | Trennbare Messfenster | Der Bericht fasst mehrere Tage zusammen. Die App bot keine Tracking-Abfrage an. | BLOCKIERT | Vier geprüfte Domains belegen keine vollständige Abwesenheit von Werbung. Die [Archivprüfung](../../../architecture/PRIVACY_LABELS.md) bleibt separat. |

## 2026-12-25 09:18 bis 09:22:46 UTC · Codex · fam-ruy5.11 · Getrennte Analysefenster

- Echtes iPhone 11 Pro Max, iOS 27.0.1. Agent Device und iOS-App-Datenschutzbericht für Scrappy. Alle Zeiten unten in UTC.
- Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt. Keine lokale Codeübertragung.
- Scrappy-Testhaushalt mit Apple-Sandbox-Abos, gehostete Supabase, Gateway v147, Preisfunktion v7. Analyse anfangs aktiv.
- Wiederholung wegen der fehlenden Zeittrennung oben. iOS zeigt den letzten Kontakt je Domain minutengenau.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach den Käufen beide Dienste im iOS-Bericht prüfen | Kontakte vor dem Vergleich sichtbar | PostHog zuletzt 09:13, RevenueCat 09:17. Beim Öffnen der Datenschutzansicht war die Analyse aktiv. | BESTANDEN | `eu.i.posthog.com` und `api.revenuecat.com`. |
| 09:19:06 Analyse abschalten. Aboansicht öffnen, Auswahl kontrollieren und Bericht lesen | Analyse aus | „PostHog erlauben“. Letzter Kontakt 09:18, vor dem Ausschalten. | BESTANDEN | Erster Vergleichswert im ausgeschalteten Zustand. |
| [Rezeptlink importieren](fam-ruy5.9.md), 09:21 Bericht erneut lesen | PostHog-Zeit bleibt gleich | Weiter 09:18. RevenueCat blieb bei 09:17. Der Import gelang. | BESTANDEN | iOS zeigt keine Ereignisinhalte und keine Aktivität auf bereits offenen Verbindungen. |
| 09:21:46 wieder erlauben. Import und Datenschutz erneut öffnen. Bericht bis 09:22:46 lesen | Ursprüngliche Auswahl aktiv | „PostHog deaktivieren“. Neuer PostHog-Kontakt um 09:21. RevenueCat weiter 09:17. | BESTANDEN | Die Kontaktminute enthält auch Sekunden vor der Zustimmung. Kein sekundengenauer Kausalnachweis. |
| Apple-Trackingfreigabe und übertragene Datenarten prüfen | Vergleich mit den 17 Angaben | Die App zeigte keinen Trackingdialog. Die Domainanzeige legt keine Nutzdaten offen. | BLOCKIERT | Die Analysefreigabe steuert PostHog. Sie ersetzt Apples Trackingfreigabe nicht. Keine Änderung der Systemeinstellungen. |

## 2026-12-25 09:22:46 bis 09:24:50 UTC · Codex · fam-ruy5.11 · Nachkontrolle der Domains

- Agent Device und iOS-Datenschutzbericht auf dem iPhone 11 Pro Max, iOS 27.0.1. Zeitangaben unten in UTC.
- Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt. Keine lokale App-Änderung.
- Gehostete Supabase, Gateway v147, Scrappy-Testkonto und Apple-Sandbox. Vergleich mit dem Bericht von 09:07 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach den Käufen und dem Analysevergleich alle vier Google-Domains erneut öffnen | Keine neuen Kontakte | Die vier oben genannten Zeitpunkte vom 22. und 23.12. blieben unverändert. | BESTANDEN | Gilt nur für die vier Ziele im iOS-Bericht. |
| Sichtbare PostHog-Domains einzeln lesen, dann Scrappy öffnen | Wiederhergestellte Auswahl | `eu.i.posthog.com` zuletzt 09:21, `eu-assets.i.posthog.com` zuletzt 08:35. Scrappy zeigte „PostHog deaktivieren“. | BESTANDEN | Die letzte Ablesung bestätigte die Ausgangseinstellung. |
| Direkten Kontakt zur Demo-Domain im Bericht suchen | Einordnung des Abrufs | Die Domain war im sichtbaren Ausschnitt nicht enthalten. | BLOCKIERT | Das Gateway lädt die Rezeptseite serverseitig. Der Gerätebericht kann diesen Abruf nicht messen. |

## 2026-12-25 22:58 bis 23:00 UTC · Codex · fam-ruy5.11 · Apple und Dienstabfragen

- Lesender Abgleich über Safari und Dienstschnittstellen. Kein weiterer Gerätelauf. Bezug auf das iPhone 11 Pro Max mit iOS 27.0.1.
- Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt. Apple führt 160 weiter als jüngsten Upload.
- Testkonto, Apple-Sandbox und gehostete Dienste. Die Abfragen nutzen keine lokal geänderte App. Keine neue Transaktion.
- Die lokale Anmeldung bei Apple fehlte um 10:16 UTC. Um 22:59 UTC bestand eine angemeldete Sitzung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Version und Datenschutz über die Apple-Schnittstelle lesen | Zuordnung und Datentypen | 155 wartet auf Prüfung. Die Datenschutzabfrage schlug fehl. | BLOCKIERT | Die Versionsabfrage gelang um 22:58:44 UTC. |
| Direktlink nach Zeitüberschreitung in Safari öffnen. Jeden Datentyp, Zweck und Bezug vergleichen | Übereinstimmung mit der [Tabelle](../../../architecture/PRIVACY_LABELS.md) | 17 von 17 veröffentlicht und verknüpft. Sieben nur Funktion, neun Funktion und Analyse, einer nur Analyse. | BESTANDEN | [App-Datenschutz](https://appstoreconnect.apple.com/apps/6803078545/distribution/privacy) ohne Tracking oder Werbedaten. Keine Änderung bei Apple. |
| RevenueCat für das Testkonto lesen | Kaufdaten zuordenbar | Vier Sandbox-Abos. Felder für Kaufdatum, Ablauf, Preis, Store und Transaktionskennung vorhanden. | BESTANDEN | Antwort der Abonnentenabfrage. Kein Mitschnitt des SDK-Versands. |
| PostHog-Ereignisse zum Testkonto und den Zeitfenstern abfragen | Felder bei Analyse aus und an vergleichen | Beide Abfragewege meldeten HTTP 403. Dem Projektzugang fehlt `query:read`. | BLOCKIERT | Keine Aussage zur Ereigniszahl. Die Kontaktzeiten oben bleiben gültig. |
| Sentry nach Testkonto und Build 155 filtern | Diagnosefelder zuordnen | HTTP 403. | BLOCKIERT | Keine Ereignisdaten erhalten. |
| Werbestart und ATT zwischen 155 und 160 vergleichen | Deaktivierter Werbepfad | Gleicher Code für Werbefreigabe, Konfiguration und Analyse. Beide Pakete ohne Trackingtext. | BESTANDEN | Im Store ist keine Antwortauswahl erreichbar. Das SDK bleibt enthalten. Die vier Domainzeiten belegen nur den beobachteten Zeitraum. |

## 2026-12-25 23:00 bis 23:04 UTC · Codex · fam-ruy5.11 · Lokaler Transporttest

- Lokales Jest mit Arbeitsstand `8f348e26` und vorhandenen Änderungen. Kein Gerät, kein App-Update und kein externer Versand.
- Die relevanten Module und die Paketbindung stimmen mit `4eec5144` überein. Synthetisches Konto, lokaler Speicher und abgefangene Netzwerkanfragen.
- PostHog React Native 4.64.1, Core 1.48.10. Der Test ersetzt nur die Transportfunktion des SDK durch lokale Antworten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Neun bestehende Testsammlungen zu Analyse, Werbung, KI und Datenschutz ausführen | Alle grün | 85 von 85 grün | BESTANDEN | Die Provider-Tests ersetzen das SDK. Sie prüfen dessen Netzwerkverhalten nicht. |
| Separaten lokalen Versuch in einem ignorierten Verzeichnis starten | Jest findet den Test | Zunächst kein Treffer. Der gezielte Aufruf mit angepasstem Pfadfilter gelang. | BLOCKIERT | Werkzeugproblem beim ersten Aufruf. |
| App-Provider mit ausstehender Zustimmung starten | Keine Anforderung | Das echte SDK erzeugte eine Konfigurationsanfrage und eine Anfrage an `/flags/`. | FEHLGESCHLAGEN | Lokale Reproduktion `fam-winnc`. Kein Nachweis einer Zustellung auf Build 155. |
| Zustimmung erteilen, Konto zuordnen und Testereignis senden | Ereignisse und Funktionsfreigaben aktiv | Zwei Flag-Abfragen mit Testadresse und Kennung sowie eine Ereignisgruppe. | BESTANDEN | Kontrollfall mit simuliertem Empfänger. |
| Widerruf über `disablePostHogCapture()` auslösen. Weiteres Ereignis anbieten | Kein neuer Aufruf | Keine weitere Ereignisgruppe. Eine Flag-Abfrage ohne Testadresse und Testkonto-ID. | FEHLGESCHLAGEN | `reset()` lädt im SDK Funktionsfreigaben nach. |

## 2026-12-25 23:03 bis 23:08 UTC · Codex · fam-ruy5.11 · PostHog und Sentry live

- Angemeldete Safari-Ansichten nach HTTP 403 der Schnittstellen. Lesender Vergleich mit dem iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt. Keine lokale Änderung am Gerät.
- Testkonto, PostHog EU und Sentry. Dienstversionen unbekannt. Die Prüfung umfasst 08:35 bis 10:00 UTC am 25.12.
- Die PostHog-Abfrage beschränkte sich auf das Kennungspräfix des Testkontos und Build 155. Sie ergab genau eine Kennung.
- Sentry zeigte Ortszeit. Die Tabelle nennt UTC. Die Sentry-Zeiten beziehen sich auf die angezeigten Diagnosespuren.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| PostHog nach Build gruppieren und Feldnamen zählen | Felder ohne Inhalte bestimmen | 667 Ereignisse und 80 verschiedene Feldnamen. Alle 667 mit GeoIP-Breitengrad. 48 mit Fehlerliste. | BESTANDEN | Geräte-, Sitzungs-, App-, Nutzungs-, Kauf- und Diagnosefelder. GeoIP ist eine dienstseitige IP-Ortung. Kein Beleg für GPS. |
| Ereignisfelder nach dem Text `email` durchsuchen | Keine E-Mail-Eigenschaft im Ereignis | Null Treffer | BESTANDEN | Gilt nur für Ereigniseigenschaften. Die Abfragen für Funktionsfreigaben laufen getrennt. |
| Von 09:19:06 bis 09:21:46 die Ereigniszeiten und Eingänge vergleichen | Keine Ereignisse bei Analyse aus | Sechs Ereignisse von 09:21:44,435 bis 09:21:44,793. Eingang erst ab 09:21:54,885. | BLOCKIERT | Weniger als zwei Sekunden vor dem protokollierten Einschalten. Die Uhren und die genaue Schaltsekunde sind nicht synchron belegt. |
| Beide Grenzen ausschließen und 09:19:10 bis vor 09:21:40 prüfen | Keine Ereignisse im Zwischenraum | Beide Zähler null. Zwei frühere Synchronisationen erreichten PostHog noch um 09:19:08. | BESTANDEN | 150 Sekunden. Der Rezeptimport liegt darin. Das Ergebnis belegt keine Abwesenheit von Konfigurationsanfragen. |
| Sentry nach Build und Modell filtern. Vier aufeinanderfolgende Diagnosen vergleichen | Feldbezug je Zustand erkennbar | 09:17:55 und 09:22:16 mit zusätzlicher Testkonto-ID. 09:19:34 und 09:21:03 ohne dieses Feld. | BESTANDEN | Die technische Sentry-ID blieb gleich. Weitere Felder betreffen Modell, System, Build, Transaktion und Ablaufkennung. Keine Anonymitätsaussage. |
| AdMob-Berichte öffnen | Anzeigenstatistik für Scrappy | Google zeigte die Registrierung. | BLOCKIERT | Keine Registrierung und keine Änderung der Google-Einstellungen. |

## 2026-12-25 23:09 UTC · Codex · fam-ruy5.11 · Gepufferte Ereignisse

- Wiederholung des lokalen Transporttests von 23:00 UTC mit abgelehnter Zustimmung beim Start. Gleicher Arbeitsstand und gleiche SDK-Versionen.
- Synthetisches Konto, Jest, kein Gerät und kein Backendkontakt. Der Test hält alle Aufrufe vor dem Netzwerk an.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Ablehnung den Provider starten | Keine Anfrage | Konfiguration und Flag-Abfrage. Letztere enthält Kennungsfelder sowie App-, System-, Geräte- und Bibliotheksangaben. | FEHLGESCHLAGEN | Keine Testadresse oder Testkonto-ID in der Flag-Abfrage. |
| Nach Zustimmung ein Ereignis puffern. Dann widerrufen, ein zweites Ereignis anbieten und den Versand auslösen | Kein neuer Versand nach Widerruf | Der Transport erhielt erneut eine Flag-Abfrage und das vorher gepufferte Ereignis mit Testkennung. | FEHLGESCHLAGEN | Das zweite Ereignis fehlte wie erwartet. Der Test löste den Versand ausdrücklich aus. Keine Zuordnung zu den Live-Zeitpunkten möglich. |

## 2026-12-25 23:10 UTC · Codex · fam-ruy5.11 · Versandzeit der Grenzfälle

- Lesende PostHog-Abfrage zum selben Testkonto auf dem iPhone 11 Pro Max, iOS 27.0.1. Zeitangaben in UTC.
- 1.0 (155), production, `4eec5144`, aktives Update unbekannt. Keine lokale Änderung am Gerät. PostHog EU, Dienstversion unbekannt.
- Ergänzung zum Live-Abgleich um 23:03 UTC. Das Feld `$sent_at` bezeichnet den Versandzeitpunkt der Gruppe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Ereigniszeit, Versand und Eingang gruppieren | Kein Versand bei ausgeschalteter Analyse | Zwei ältere Sync-Ereignisse tragen die Versandzeit 09:19:07,840. PostHog erhielt sie um 09:19:08. | BLOCKIERT | Die protokollierte Abschaltung war um 09:19:06. Die Differenz beträgt 1,84 Sekunden. Der genaue Schaltzeitpunkt ist unsicher. |
| Sechs Ereignisse von 09:21:44 prüfen | Versand nach erneuter Zustimmung | Eine Sitzung. Gemeinsame Versandzeit 09:21:54,317. Eingang ab 09:21:54,885. | BESTANDEN | Der Versand liegt nach 09:21:46. Die genaue Reihenfolge von Erfassung und Zustimmung bleibt ungeklärt. |

## 2026-12-25 23:17 bis 23:21 UTC · Codex · fam-winnc · Lokale PostHog-Korrektur

- Jest und React Native Testing Library. Lokaler Arbeitsstand `8f348e26` mit Korrektur. Kein Gerät, kein Build und kein App-Update.
- PostHog React Native 4.64.1 und Core 1.48.10. Synthetisches Konto. Der [Test](../../../../src/lib/observability/providers/posthog-transport.test.tsx) ersetzt die Netzwerkfunktion des installierten SDK.
- Wiederholung der Fehler von 23:00 und 23:09 UTC. Die Korrektur fehlt in 155 und 160.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Mit ausstehender und abgelehnter Zustimmung starten | Keine Anfrage | Kein Client und kein Aufruf der SDK-Netzwerkfunktion | BESTANDEN | Zwei getrennte Tests. |
| Erlauben, identifizieren und senden | Flag-Abfrage und Ereignis erreichen den Testtransport | Beide vorhanden | BESTANDEN | Lokale Antwort. Kein Versand zum Dienst. |
| Ein Ereignis puffern und widerrufen. Neue Abfrage und Versand auslösen | Kein neuer Netzaufruf | Puffer vor Widerruf mit einem Eintrag. Keine Anfrage innerhalb von 60 simulierten Sekunden. | BESTANDEN | Das betrifft neue Aufrufe. Bereits übertragene Daten bleiben beim Empfänger. |
| Erneut erlauben und senden. Danach Anbieter deaktivieren | Nur neue Ereignisse und keine alte Kennung | Flag-Abfrage und neues Ereignis vorhanden. Alte Kennung, E-Mail und frühere Ereignisse fehlen. Bei deaktiviertem Anbieter kein weiterer Aufruf. | BESTANDEN | SDK und App-Provider im selben Prozess. |
| Korrektur vorübergehend entfernen und erneut einspielen | Neue Tests erkennen den alten Fehler | Drei grün, drei rot, wieder drei grün. Insgesamt 164 Tests in 16 Sammlungen bestanden. | BESTANDEN | Typecheck, Biome und iOS-Releaseprüfung bestanden. Keine Aussage über die ausgelieferten Pakete. |

## 2026-12-25 23:20 bis 23:21 UTC · Codex · fam-ruy5.11 · AdMob-Konsole

- Lesender Zugriff über Safari nach Anmeldung. Ergänzung des blockierten Aufrufs von 23:03 UTC. Kein neuer Gerätelauf.
- Vergleich mit iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Google AdMob, Dienstversion unbekannt. Die Konsole zeigt aggregierte App-Werte. Sie unterscheidet weder Testkonto noch Build.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| App-ID mit der iOS-Konfiguration abgleichen | Eindeutige Zuordnung | „Haushaltsapp“ für iOS stimmt mit der ID aus `app.json` überein. | BESTANDEN | Keine Shopverknüpfung. Überprüfung nötig, Anzeigenbereitstellung begrenzt. |
| Anzeigenaktivität für „Gestern“ und „Letzte 7 Tage“ lesen | Keine angezeigten Anfragen oder Einblendungen | Beide Ansichten jeweils null Anfragen und null Impressionen | BESTANDEN | Ursprünglichen Siebentagesfilter wiederhergestellt. Keine Aussage über technische SDK-Verbindungen oder genaue Gerätezeiten. |
| Europäische Einstellungen und Erklärung zur Werbekennung lesen | Konfiguration erkennbar | 198 gängige Werbepartner. Automatische Ergänzung aus Anzeigenquellen aus, maximale Mitteilungsabdeckung an. | BESTANDEN | EU- und IDFA-Ansicht boten die Erstellung an. Keine veröffentlichte Mitteilung sichtbar. Keine Änderung. |

## 2026-12-25 23:28 bis 23:30 UTC · Codex · fam-winnc · Wiederholung nach Netzfehler

- Ergänzung zur Prüfung um 23:17 UTC. Jest mit PostHog React Native 4.64.1 und Core 1.48.10 auf `8f348e26` mit lokaler Änderung.
- [Test mit synthetischen Ereignissen](../../../../src/lib/observability/providers/posthog-transport.test.tsx). Simulierte Zeit, lokaler Netzwerkersatz. Kein Gerät, Backend, App-Update oder Build.
- Die erste Korrektur sperrte neue Anfragen und leerte den Puffer. Ein geplanter Wiederholungsversuch behielt jedoch die alten Daten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Versand offline. Nach 150 ms widerrufen und nach weiteren 800 ms erneut zustimmen | Kein erneuter Versand alter Daten | Die erste Korrektur erlaubte nach drei Sekunden den alten Versandversuch. | FEHLGESCHLAGEN | Um 23:29:12 UTC ohne die beiden neuen Optionen reproduziert. Nur der vierte Test scheiterte. |
| Automatische Wiederholungen ausschalten. Gleiche Folge und danach Versand auslösen | Altes Ereignis fehlt | Auch nach 20 simulierten Sekunden und manuellem Versand kein alter Eintrag | BESTANDEN | Bereits abgesendete Anfragen kann die App nicht zurückholen. |
| Nach Netzfehler durchgehend zugestimmt lassen und erneut senden | Ereignis bleibt erhalten | Der nächste Versand enthielt das gepufferte Ereignis. | BESTANDEN | Kein Kontakt zum echten Dienst. |
| Korrektur prüfen, entfernen und wieder einsetzen | Nur der fehlerhafte Stand scheitert | Vier grün, einer rot, wieder vier grün. Insgesamt 165 Tests in 16 Sammlungen bestanden. | BESTANDEN | Typecheck, Biome und iOS-Releaseprüfung bestanden. Die Pakete 155 und 160 bleiben unverändert. |

## 2026-12-26 12:23:47 bis 12:24:59 UTC · Codex · fam-ruy5.11 · PostHog im Quellstand für 161

Der [TestFlight-Lauf](https://github.com/goldjunge91/fam/actions/runs/51912338123) verwendet `dae8d4ca`. Der Commit enthält die Korrektur aus `fam-winnc`.

- Jest auf dem Mac mit lokalen Änderungen an Prüfskripten und Dokumentation. Keine Geräteaktion oder Änderung am Backend.
- Vergleichsstand Scrappy 1.0, Build 161, production. Die Tests laden Quellcode außerhalb der App.
- Synthetische Ereignisse, echtes PostHog-SDK im Transporttest, kontrollierte Netzwerkantworten. Keine Daten an PostHog gesendet.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anbieter und Transport nach Widerruf, erneuter Zustimmung und Netzausfall prüfen | Keine alten Ereignisse nach Widerruf | 26 Tests in zwei Sammlungen bestanden. | BESTANDEN | [Anbieter](../../../../src/lib/observability/providers/posthog.test.tsx) und [Transport](../../../../src/lib/observability/providers/posthog-transport.test.tsx). Kein vollständiger Feldvergleich am iPhone. |

## 2026-12-26 14:21 bis 14:33 UTC · Codex · fam-ruy5.11 · Ausgangslage am iPhone

- USB, CoreDevice und Agent Device mit XCTest auf dem iPhone 11 Pro Max, iOS 27.0.1. Scrappy-Testkonto im Testhaushalt.
- Scrappy 1.0, TestFlight-Build 161, production, [Quellstand `dae8d4ca`](https://github.com/goldjunge91/fam/actions/runs/51912338123). Geladenes Update unbekannt.
- Lokaler Stand `cb0a6ee1`. Keine Änderung an App oder Backend. Gehostete Dienste, keine Transaktion.
- Wiederholung nach den Fehlern vom 25.12. Build 161 enthält die PostHog-Korrektur. Der Netzwerkexport von Instruments lieferte damals keine Kontrollziele.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket und Gerät vergleichen | Gleiche Version und Buildnummer | Beide melden 1.0 und 161. | BESTANDEN | SHA-256 des Archivdownloads `204925057f4ed2864d3c74b74f5620d17c0b5935b351a9fd183130154798f0b8`. |
| Alle Manifeste mit 160 vergleichen | Änderungen bestimmen | 42 von 42 stimmen bei Datentypen, Zwecken, Verknüpfungen, Tracking und Tracking-Domains überein. | BESTANDEN | Kein Trackingtext. Verzögerter Google-Start aktiv. [Archivvergleich](../../../architecture/PRIVACY_LABELS.md). |
| Testprofil und Einstellungen öffnen | Ausgangswerte ablesen | „PostHog deaktivieren“ um 14:23:26. WLAN-Proxy „Aus“ um 14:25:51. | BESTANDEN | Keine Trackingabfrage. |
| Diagnose vorbereiten | Eindeutige Zuordnung | Zwei gleichnamige Zertifikate, beide Schalter aus. Aktivierung abgebrochen. | ABGEBROCHEN | Fingerabdruck des neuen Profils vor Installation und Entfernung geprüft. Alter Eintrag blieb unverändert. Kein Verkehr über dieses Profil. |

## 2026-12-26 14:33 bis 14:53 UTC · Codex · fam-ruy5.11 · Netzwerkvergleich mit Build 161

Auf dem iPhone erreichte keine Anfrage die ausgewählten PostHog-Ziele während beider Sperrzeiten. Nach beiden Freigaben bestätigte der Dienst den Empfang.

- TestFlight 1.0, Build 161, production, `dae8d4ca`, aktives Update unbekannt. iPhone 11 Pro Max, iOS 27.0.1. USB und WLAN.
- Scrappy-Testkonto im Testhaushalt. Gehostete Supabase, RevenueCat mit Apple-Sandbox, Sentry, PostHog EU und Open Food Facts. Dienstversionen unbekannt.
- Lokaler Prüfstand `cb0a6ee1`. Keine Änderung am App-Paket oder Backend. Kein Kauf und kein neuer Supportfall.
- Agent Device, XCTest und CoreDevice. Lokaler Diagnoseproxy mit mitmdump 12.3.2. Nur das Testgerät durfte die Messung nutzen.
- Die automatische Proxydatei leitete ausgewählte HTTPS-Ziele um. Alle anderen Verbindungen liefen direkt. Keine Änderung der Zertifikatsprüfung in Scrappy.
- Der Filter erfasste Feldnamen, Zeitpunkte, Statuscodes und Zähler. Er verglich Kontokennungen im Arbeitsspeicher. Keine Kontowerte, Suchtexte oder Belege im Protokoll.
- Ziele waren die Projektadressen von Supabase und Sentry, PostHog EU mit Konfigurationsserver, RevenueCat, Open Food Facts und neun Werbeziele.
- Alle Uhrzeiten sind UTC vom Messrechner. Die Intervalle schließen die Endsekunde aus. Anfragen zählen beim Eingang, Antworten getrennt.
- Lokale Zähldatei vor Bereinigung, SHA-256 `05140935f005db63aacd98d9b27e8ed62935d56e8707c5535a0abb67e9fea307`. Das Protokoll enthält die Ergebnisse ohne Rohverkehr.

### Vergleich der Zeitfenster

| Zustand | Zeitraum UTC | PostHog Konfiguration / Freigaben / Ereignispakete | Sentry | RevenueCat | Supabase | Open Food Facts | Google-Werbeziele |
|---|---|---:|---:|---:|---:|---:|---:|
| An, vor Widerruf | 14:41:09–14:42:54 | 0 / 2 / 0 | 7 | 3 | 358 | 0 | 0 |
| Aus, erster Kaltstart | 14:43:01–14:44:46 | 0 / 0 / 0 | 4 | 3 | 357 | 1 | 0 |
| An, erste Freigabe | 14:45:00–14:46:45 | 2 / 2 / 5 | 3 | 2 | 295 | 0 | 0 |
| Aus, zweiter Kaltstart | 14:49:40–14:50:40 | 0 / 0 / 0 | 3 | 3 | 382 | 0 | 0 |
| An, zweite Freigabe | 14:50:44–14:51:16 | 2 / 3 / 4 | 2 | 2 | 104 | 0 | 0 |

Die Fenster zeigen Ausschnitte. Sie umfassen unterschiedliche Aktionen und Hintergrundabgleiche. Sie erlauben keinen Vergleich der Nutzungshäufigkeit.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Eindeutiges Profil „Scrappy QA 161“ prüfen und verbinden | Nur das Testprofil aktivieren | SHA-256 stimmte um 14:36:46. WLAN lud die Konfiguration um 14:39:17. | BESTANDEN | Vorheriges Testprofil entfernt. Der ältere gleichnamige Eintrag blieb bestehen. |
| Scrappy öffnen und neu starten | Kontrollanfragen sichtbar | iOS fragte nach lokaler Netzwerksuche. Ein Tipp zielte auf „Nicht erlauben“. Die Ansicht reagierte verzögert. | BESTANDEN | Der spätere Systemwert war an. Siehe Rückbau. Die Abfrage betraf das lokale Netzwerk. |
| Profil, Tickets, Abos, Tagebuch, Gewicht, Einkauf, Vorrat und Lebensmittelsuche mit und ohne Analyse öffnen | Kontrollziele bleiben erreichbar | Profile, Ticketliste, Preise und private Datenabfragen im Verkehr sichtbar. | BESTANDEN | Wiederholung nach den leeren Instruments-Exporten vom 25.12. Keine Behauptung über konkrete private Feldwerte. |
| PostHog um 14:42:58–14:43:00 ausschalten. Anzeige prüfen. Um 14:43:18 neu starten | Kein PostHog-Versand | „PostHog ist deaktiviert“. Null Kontakte bei 365 anderen Anfragen in 105 Sekunden. | BESTANDEN | Einschließlich Flag-Abfragen und Konfiguration. |
| PostHog um 14:44:57–14:45:00 erlauben | Verkehr setzt wieder ein | Erste Flag-Abfrage um 14:45:00,549. Erstes Ereignispaket um 14:45:10,380. | BESTANDEN | In den ausgewerteten Paketen kein Ereigniszeitpunkt aus dem ersten Sperrfenster erkannt. Keine Aussage über bereits laufende Anfragen. |
| Erneut deaktivieren, um 14:49:54 neu starten und dieselben Detailansichten wie um 14:49:04 öffnen | Kein PostHog-Kontakt trotz Netzwerkzugriff | Null bei 388 anderen Anfragen in 60 Sekunden. Anzeige weiter deaktiviert. | BESTANDEN | Darunter 128 Storage-Anfragen, drei Sentry- und drei RevenueCat-Anfragen. |
| Um 14:50:42–14:50:44 wieder erlauben. Prospekte und Datenschutz öffnen | Ausgangseinstellung wieder aktiv | Erste Flag-Abfrage um 14:50:44,304. Erstes Ereignispaket um 14:50:54,188. „Du hast PostHog zugestimmt“. | BESTANDEN | Testkonto wieder mit Analyse an. |
| Synthetischen Begriff lokal eingeben, dann im Vorrat „Suchen“ auslösen | Erst die ausdrückliche Onlinesuche sendet den Begriff | Lokal keine OFF-Anfrage beobachtet. Je ein Aufruf mit `q` um 14:44:30 und 14:47:47. Beide HTTP 200. | BESTANDEN | Zwei XCTest-Eingaben scheiterten bei der zweiten Suche. Erneute Eingabe über das fokussierte Feld gelang. Kein Artikel gespeichert. |
| Sentry-Felder je Zustand prüfen | Technische Diagnose von der Analyse unterscheiden | In den Sperrfenstern enthielten drei beziehungsweise zwei Sendungen `user.id` und `http.query`. Keine enthielt `extra.user_id`. | BESTANDEN | Auch `user_id` kam verschachtelt vor. Der Feldname allein belegt keine Kontozuordnung. Bei Analyse an entsprach `extra.user_id` um 14:51:14 der Profil-ID. |
| Google-Ziele in beiden Zuständen beobachten | Kein Aufruf für Leistung, Gerätekennung oder Werbung | Keine Verbindung zu einem der neun Ziele. Keine Leistungsfelder, Gerätekennung oder Werbedaten an diesen Zielen beobachtet. | BESTANDEN | Keine ATT-Auswahl in dieser Version. Die Prüfung umfasst die unten genannten Ziele. |
| Proxy und Vertrauen ausschalten | Ursprüngliche Einstellungen | „Proxy konfigurieren, Aus“ um 14:51:34. Dienst beendet und beide temporären Schlüssel entfernt. Vertrauenswert 0 um 14:53:11. | BESTANDEN | Der Schalter gehörte ausschließlich zu „Scrappy QA 161“. |

### Gesamtergebnis und Grenzen

- Von 14:39:21 bis 14:51:15 erfasste der Filter 2.848 HTTP-Anfragen, davon 2.558 GET und 290 POST.
- Supabase erhielt 2.745 Anfragen einschließlich 384 Speicherzugriffen. Drei Transportabbrüche um 14:39:23, 14:42:02 und 14:42:15. Ursache unbekannt.
- Die restlichen Supabase-Antworten umfassten 2.737-mal HTTP 200, viermal 101 und einmal 202. Keine Auswertung späterer WebSocket-Nachrichten.
- PostHog bestätigte sechs Konfigurationen, zwölf Flag-Abfragen und 17 Pakete mit HTTP 200. Neun Flag-Abfragen enthielten `email`. Kein Paket enthielt dieses Feld.
- Vor der ersten erneuten Zustimmung sah der Filter Flag-Abfragen und keine Ereignispakete. Der Test belegt keine lückenlose Ereigniszustellung.
- Sentry bestätigte 37 Sendungen. RevenueCat lieferte 29 Antworten. Beide Belegabgleiche um 14:48:49 und 14:48:50 erhielten HTTP 200.
- Der Filter prüfte `googleads.g.doubleclick.net`, `g.doubleclick.net`, `pubads.g.doubleclick.net`, `fundingchoicesmessages.google.com`, `pagead2.googlesyndication.com`, `adservice.google.com`, `app-measurement.com`, `googleads4.g.doubleclick.net` und `www.googleadservices.com`.
- Die Zählung betrifft nur diese ausgewählten Dienste. Direkte Verbindungen, andere Ziele und serverseitige Weitergaben liegen außerhalb der Messung.
- Die [Zuordnung aller 17 Angaben](../../../architecture/PRIVACY_LABELS.md#netzwerkvergleich-auf-build-161) trennt gesendete Felder, Antworten und reine Deklarationen.

## 2026-12-26 19:27 bis 19:34 UTC · Codex · fam-ruy5.11 · Rückbau und iOS-Gegenprobe

Die Einstellungen enthalten kein Testprofil mehr. Die Kontrollziele im iOS-Bericht zeigen einzelne Kontakte des Diagnosefensters nicht an.

- iPhone 11 Pro Max, iOS 27.0.1, USB, CoreDevice und Agent Device. Scrappy-Testkonto, keine Transaktion.
- Scrappy 1.0 (161), production, `dae8d4ca`, Update unbekannt. Lokaler Stand `cb0a6ee1`, ausschließlich Prüfunterlagen geändert.
- App Store Connect, iOS-Siebentagesbericht und Geräteeinstellungen. Dienstversionen unbekannt. Kein weiterer Proxybetrieb.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach der Pause auf die Einstellungen zugreifen | iPhone erreichbar | Erst gesperrt. Nach Entsperrung gelang der Zugriff. | BESTANDEN | Erste XCTest-Abfrage endete mit Sitzungsfehler. |
| App Store Connect erneut lesen | Messung dem richtigen Paket zuordnen | Um 19:28:06 UTC Version 1.0, Build 155 in `WAITING_FOR_REVIEW`. 161 gültig im internen Test. | BESTANDEN | Wie um 14:55:21. Keine Änderung der Einreichung. |
| „VPN und Geräteverwaltung“ um 19:30:36 öffnen | Nur frühere Profile vorhanden | Beide älteren Einträge sichtbar. „Scrappy QA 161“ fehlt. | BESTANDEN | Entfernung um 14:53 angestoßen. Genaue Entfernungsmethode und Uhrzeit unbekannt. Beide lokalen Testschlüssel gelöscht. |
| Im App-Datenschutzbericht Scrappy und vier Google-Ziele einzeln öffnen | Keine neuen Google-Zeitpunkte | `googleads.g.doubleclick.net` zuletzt am 23.12. um 03:53 Ortszeit. Die drei anderen Ziele zuletzt am 22.12. um 22:53 Ortszeit. | BESTANDEN | Wie am 25.12. Die drei Ziele waren `g.doubleclick.net`, `pubads.g.doubleclick.net` und `fundingchoicesmessages.google.com`. |
| Dieselbe Anzeige mit positiv gemessenen Kontakten vergleichen | Aktuelle Zeitpunkte für PostHog und Open Food Facts | Beide PostHog-Domains zuletzt am 26.12. um 10:01 Ortszeit. Die Suchdomain fehlte im Ausschnitt. | BLOCKIERT | Der Bericht zeigt die späteren Proxyaufrufe nicht zuverlässig. Die alten Google-Zeitpunkte sind kein unabhängiger Negativnachweis. |
| Lokales Netzwerk und Analyse prüfen | Kein zusätzlicher lokaler Zugriff. Analyse wieder an | Der Scrappy-Schalter im lokalen Netzwerk stand auf 1. Auf 0 gestellt und um 19:34:38 bestätigt. Scrappy zeigte wieder „PostHog deaktivieren“. | BESTANDEN | Der Systemdialog vom ersten Aufruf ist jetzt beantwortet. Beide lokalen Diagnoseports ohne Listener. XCTest-Sitzung beendet. |
