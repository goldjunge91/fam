# Sentry-Vertrags- und Projektprüfung

## 2026-12-28 04:58 UTC · Luna-Datenschutz · fam-xs5t · Lesende Sentry-Prüfung

- Methode: Safari mit bestehender Anmeldung. Sentry Legal & Compliance und Projekt-Einstellungen wurden gelesen.
- Gerät: macOS mit Safari. Kein App-Gerät und kein App-Update.
- Organisation: `tozzi`. Projekt: `mobil-app`. Plattform: React Native.
- Projekt-ID: Die numerische ID stimmt mit der ID im lokalen Sentry-DSN aus `.env.prod` überein. Schlüssel und URLs stehen nicht in dieser Akte.
- Projekte: Die Organisation zeigt genau ein aktives Projekt.
- Vertragsansicht: Data Processing Amendment 5.1.0, erstellt am 29.05.2024. Historischer Status: „Review and Accept“.
- Keine Annahme, Änderung, Ereignisansicht, Schlüsselansicht oder Mailaktion.
- Die Safari-Ansicht bleibt für die weitere Abstimmung geöffnet.

### Vertragsbefund

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Organisationsbezug und DPA-Version lesen | Aktuelle Vereinbarung für das richtige Konto | `tozzi`, DPA 5.1.0, erstellt am 29.05.2024 | BESTANDEN | UI-Ansicht `Legal & Compliance`; keine Annahme |
| Annahmereichweite prüfen | Reichweite vor einer möglichen Annahme erkennen | Dialog verlangt Vertretungsmacht und Zustimmung im Namen von `tozzi` | BESTANDEN | Die Annahme bindet die Organisation, nicht nur `mobil-app` |
| Sensible Daten und besondere Kategorien prüfen | Vertragsgrenze für App-Diagnose erkennen | DPA untersagt sensible Daten und besondere Kategorien | BESTANDEN | [DPA 5.1.0](https://sentry.io/legal/dpa/), Abschnitt 2 |
| Transfers und Unterauftragnehmer prüfen | Region, Transfers und Widerspruchsweg erkennen | EU-Region aktiv. DPA erlaubt Verarbeitung in USA und weiteren Staaten. Unterauftragnehmer mit 30-Tage-Hinweis und Widerspruchsweg | BESTANDEN | DPA, Abschnitte 6 und 7; EU-Region ersetzt keine Transferprüfung |
| Löschung und Aufbewahrung prüfen | Löschen auf Weisung und nach Vertragsende erkennen | Löschung während der Laufzeit und nach Vertragsende vorgesehen. Gesetzliche Pflichten können begrenzen | BESTANDEN | DPA, Abschnitt 3; Export vor Vertragsende liegt beim Kunden |

### Tatsächliche Organisations- und Projekteinstellungen

| Bereich | Organisationsstand | Projekt `mobil-app` | Ergebnis und Grenze |
|---|---|---|---|
| Speicherregion | Europäische Union | geerbt | EU-Speicher ist belegt |
| Erweiterter Datenschutz | Aus | nicht separat sichtbar | Keine organisationsweite Aktivierung |
| Serverseitige Bereinigung | Aus | An | Projektbereinigung greift für kommende Ereignisse |
| Standardbereiniger | Aus | An | Passwörter und Kreditkarten werden durch Standardregeln erfasst |
| IP-Speicherung verhindern | Aus | Aus | IP-Speicherung ist nicht abgeschaltet |
| Minidumps als Anhänge | nicht aktiv | von Organisation geerbt, deaktiviert | Dieser native Kanal bleibt begrenzt |
| Zusätzliche Sensitive Fields | leer | leer | Feldnamen wie `query`, `http.query`, `http.fragment`, `user_id` und `message` sind eintragbar |
| Safe Fields | leer | leer | Keine Ausnahmen eingetragen |
| Advanced Data Scrubbing | keine Regeln | keine Regeln | Regel ist wählbar. Datasets sind Errors/Transactions/Attachments, Logs und Application Metrics |
| Aggregierte identifizierende Daten | Aus | nicht relevant | Keine projektweite Aktivierung sichtbar |

### Eingangsfilter und native Grenzen

- Das Projekt filtert Health-Check-Transactions, Hydration Errors und ChunkLoadErrors.
- Es gibt keine weiteren benutzerdefinierten Eingangsfilter.
- Sentry zeigte in den letzten 30 Tagen keine gefilterten Ereignisse.
- Das Projekt verwendet React Native. Native Fehler- und Kontextdaten können den
  JavaScript-Hook umgehen.
- Minidump-Anhänge bleiben deaktiviert. Das verhindert nicht alle nativen
  Fehler- oder Kontextfelder.
- Das Projekt kann zusätzliche Sensitive Fields und Advanced Data Scrubbing
  aufnehmen. Beide Funktionen sind aktuell leer.
- Zum damaligen Lauf deckte die lokale, noch unveröffentlichte JavaScript-Bereinigung nur geprüfte
  App-Hooks ab. Sie ändert nicht die eingereichte Version.

### Frühere Belege und Abgrenzung

- [fam-ruy5.11](fam-ruy5.11.md) erfasste am 25.12. Build 155 und beobachtete
  Sentry-Felder in mehreren Zuständen. Die Messung belegt keinen vollständigen
  Ausschluss sensibler Werte.
- [fam-og8pi](fam-og8pi.md) belegt Build 162 auf dem iPhone. Diese Akte führt
  keinen neuen Sentry-Netzwerklauf auf Build 162 durch.
- [fam-ym4fc](fam-ym4fc.md) belegt die Einreichung von Version 1.0 mit Build 162.
- Die lokale Prüfung in
  `src/lib/observability/providers/sentry.test.ts` nutzt einen abgefangenen
  Transport. Sie sendet keine Daten an Sentry.
- Der aktuelle DPA-Text entspricht öffentlich der Fassung 5.1.0 vom 29.05.2024.
  Die UI zeigt dieselbe Version und dasselbe Erstellungsdatum.
- Der UI-Text verlangt vor der Annahme Vertretungsmacht, Kenntnis und Zustimmung
  im Namen der Organisation. Die Vertretungsfreigabe liegt inzwischen vor.

## 2026-12-28 05:05 UTC · Luna-Datenschutz · fam-xs5t · Projektregeln

- Methode: Safari mit bestehender Anmeldung. Nur die Sentry-Projektseite wurde geändert.
- Organisation `tozzi` und Projekt `mobil-app` waren zuvor eindeutig bestätigt.
- Es wurden keine Ereignisse, Schlüssel oder Kundendaten geöffnet.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| IP-Speicherung ausschalten | Nur das bestätigte Projekt schützt neue Ereignisse | Projektoption ist aktiv; Wert `1` blieb nach Neuladen erhalten | BESTANDEN | Gilt für neue Ereignisse dieses Projekts |
| Zusätzliche Felder setzen | Gezielte Felder ohne globale `id`- oder `message`-Regel | `user.id`, `extra.user_id`, `http.query`, `http.fragment`, `query_string` gespeichert | BESTANDEN | Sentry-Feldnamen wirken auf kommende Ereignisse |
| Erweiterte Regeln setzen | Nur bekannte Pfade entfernen | `[$user.id]`, `[extra.user_id]` und `[$http.query]` mit `Anything` und `Entfernen` gespeichert | BESTANDEN | Keine globale `id`- oder `message`-Regel |
| Nach Neuladen prüfen | Änderungen bleiben live sichtbar | IP-Option, fünf Felder und drei Regeln erneut sichtbar | BESTANDEN | Bereits gespeicherte Ereignisse ändern sich nicht |

### Reichweite und Rückbau

- Die Regeln wirken nur auf kommende Ereignisse.
- Native Fehlerpfade können weitere Felder außerhalb dieser Regeln senden.
- Historische Grenze: Die Regeln ersetzten damals nicht die lokale, noch unveröffentlichte App-Bereinigung.
- Ein Rückbau entfernt nur diese drei Regeln und die fünf Zusatzfelder.
- Die IP-Option kann danach projektbezogen deaktiviert werden.
- Historischer Zwischenstand: Die DPA 5.1.0 blieb damals bei „Review and Accept“.
  Die spätere Annahme steht im Lauf vom 08:22:55 UTC.

## 2026-12-28 08:20 UTC · Luna-Datenschutz · fam-xs5t · Pfadkorrektur

- Methode: Safari mit bestehender Anmeldung. Die Projektseite wurde neu geladen.
- Das bestätigte Projekt `mobil-app` blieb das einzige Ziel.
- Es wurden keine Ereignisse, Schlüssel oder Kundendaten geöffnet.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Pfade für Breadcrumbs und Spans ergänzen | Beobachtete HTTP-Felder gezielt entfernen | `[$breadcrumb.data.'http.query']`, `[$breadcrumb.data.'http.fragment']`, `[$span.data.'http.query']` und `[$span.data.'http.fragment']` sind mit `Anything` und `Entfernen` gespeichert | BESTANDEN | [Sentry Advanced Data Scrubbing](https://docs.sentry.io/security-legal-pii/scrubbing/advanced-datascrubbing/) beschreibt `$breadcrumb` und `$span` als Pfad-Aliase. |
| Query-String ergänzen | Den beobachteten Request-Pfad gezielt entfernen | `[$http.query_string]` ist mit `Anything` und `Entfernen` gespeichert | BESTANDEN | `$http` steht für den Request-Pfad. Die Regel wirkt nur auf kommende Ereignisse. |
| Nach Neuladen prüfen | Alle Projektregeln bleiben aktiv | IP-Schutz, fünf Sensitive Fields und alle acht Regeln sind erneut sichtbar | BESTANDEN | Es gibt keine globale Regel für `id` oder `message`. |

### Korrektur zur früheren Prüfung

- Der Lauf um 05:05 UTC belegte nur drei Regeln.
- Der spätere Lauf ergänzt vier verschachtelte Breadcrumb- und Span-Pfade.
- Er ergänzt zusätzlich `$http.query_string`.
- Die frühere Aussage bleibt als historischer Zwischenstand erhalten.
- Native Meldungen können diese serverseitigen Regeln teilweise umgehen.
- Bereits gespeicherte Ereignisse ändern sich nicht.
- Die lokale JavaScript-Prüfung nutzte weiterhin einen abgefangenen Transport.
- Sie sendete keine Daten an Sentry.

### Offene Entscheidung

- Die DPA 5.1.0 wurde am 28.12.2026 angenommen.
- Eine organisationsweite Bereinigung ist nicht vorgesehen.
- Native Sentry-Diagnostik bleibt eine technische Grenze der lokalen Bereinigung.

## 2026-12-28 08:22:55 UTC · Luna-Datenschutz · fam-xs5t · DPA-Annahme

- Methode: Safari mit bestehender Anmeldung in `tozzi`.
- Die UI zeigte ausschließlich DPA 5.1.0, erstellt am 29.05.2024.
- Die drei UI-Erklärungen wurden bestätigt: Vertretungsmacht, Kenntnis und Zustimmung.
- Sentry zeigte danach `Version 5.1.0 signed 28. Dez. 2026`.
- Ein Neuladen bestätigte denselben Signaturstatus.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Richtige DPA prüfen | Nur die geprüfte Fassung für `tozzi` annehmen | DPA 5.1.0, erstellt am 29.05.2024, EU-Organisation `tozzi` | BESTANDEN | Keine andere Vereinbarung wurde geöffnet oder bestätigt |
| Annahmeerklärungen bestätigen | Freigabe durch den Kontoinhaber abbilden | Vollmacht, Kenntnis und Zustimmung wurden in der UI bestätigt | BESTANDEN | Die Erklärung bindet die Organisation `tozzi` |
| Annahme speichern und prüfen | Signatur bleibt nach Neuladen sichtbar | `Version 5.1.0 signed 28. Dez. 2026` blieb sichtbar | BESTANDEN | Projektfilter gelten für neue Ereignisse. Ältere Clients vor Aktualisierung liefern ihren alten Datenfluss |

Die Annahme betrifft die Organisation und die Sentry-Dienste unter dieser Organisation.
Sie ändert keine App-Version und ersetzt keine technische Datenprüfung.
Die separate TypeScript-Korrektur bleibt davon getrennt.

## 2026-12-28 08:18–08:29 UTC · Luna-Datenschutz · fam-xs5t · Endgültiger iOS-Abgleich

- Gerät: iPhone 11 Pro Max, iOS 27.0.1, USB entsperrt.
- App: Scrappy 1.0, Build 166. Der vorherige Update-Eintrag war `01a2ba10…`.
- Der alte Update-Eintrag `01a2ba10…` zeigte drei erfolgreiche Starts und null Fehlstarts.
  Dieser Zähler stammt nicht aus einem Build-166-Lauf.
- Im neuen Lauf wurde Build 166 nicht gestartet.
- GitHub-Lauf `52212874351` belegt Build 166 aus `98b9622b`.
- Die einzige Differenz zur Basis `82e647b3` war `AGENTS.md`.
- EAS-Erstauslieferung: Gruppe `a1ffac96-02f2-48b1-b0e1-67d3edd1dd56`,
  ID `01a2bbbe-0d5b-7851-b4ce-7bc17bb4ffe6`, iOS Runtime 1.0, production.
- Auslieferungszeit: 08:22:55 UTC. Manifest und 18.269.911 Bytes waren identisch.
- Die Auslieferung des Sentry-Fixes für iOS 1.0 wurde um 08:22:55 UTC bytegenau bestätigt.
- Der Fehler im Typecheck wurde erst nach dem Versand bekannt.
  Der lokale Nachtrag korrigierte ein unvollständiges Trace-ID-Paar.
- Zwischen 08:24:51 UTC und 08:29 UTC war das iPhone über USB und WLAN nicht erreichbar.
  CoreDevice meldete Fehler 1011.
- Um 08:29:14 UTC bestanden die unabhängigen 31 Tests, Typecheck, Biome und `git diff --check`.
- Der lokale Onboarding-Testtext wurde getrennt korrigiert.
  CI-Lauf `52212874300` blieb remote unverändert rot.
- Um 08:34:15 UTC ersetzte die EAS-Gruppe
  `81c4c44d-14f0-4b5b-a1b1-27d6b250d163` die Erstauslieferung.
  Das iOS-Update `01a2bbc9-0663-7cbb-a3c4-4b548c0a24f1` nutzt Runtime 1.0
  und production.
- Quellhashes und Manifest-Hash entsprachen dem lokalen Export.
  Das Paket hatte 18.269.910 Bytes. Beide Abrufe antworteten mit HTTP 200.
- Um 08:32:36 und 08:34:47 UTC meldete CoreDevice erneut Fehler 1011.
  Das iPhone blieb unerreichbar. Es gibt keinen Startnachweis.
- Es gab keine neue Apple-Einreichung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Build 166 starten | App startet ohne Fehlstart | Kein Start von Build 166 beobachtet; CoreDevice 1011 um 08:32:36 und 08:34:47 UTC | BLOCKIERT | Der alte Zähler gehört zu `01a2ba10…`; kein Build-166-Startnachweis |
| EAS-Auslieferung prüfen | Manifest und Paket bleiben identisch | Runtime 1.0 production, Manifest-Hash identisch, 18.269.910 Bytes, beide HTTP 200 | BESTANDEN | Spätere EAS-Gruppe und Update-ID oben |
| Lokale Qualitätsgates prüfen | Typecheck, Tests, Biome und Diffprüfung bestehen | 31 Tests, Typecheck, Biome und `git diff --check` mit Exit 0 | BESTANDEN | Logs unter `.tmp/codex-ac51/final-release-check/` |
| Erreichbarkeit nach Versand prüfen | Folgeprüfung am iPhone möglich | USB und WLAN nicht erreichbar; CoreDevice 1011 bis 08:34:47 UTC | BLOCKIERT | Kein Startnachweis; technische Geräteprüfung bleibt offen |

Der Build-166-Lauf ergänzt den historischen Apple-Nachweis für Build 162.
Er ersetzt keine spätere Auslieferungsprüfung und ändert keine App-Datei.

## 2026-12-28 08:34:15–08:34:47 UTC · Luna-Datenschutz · fam-xs5t · Nachlauf

- Sentry-DPA 5.1.0 und die technische Sentry-Auslieferung sind abgeschlossen.
- Die Geräteabnahme bleibt wegen CoreDevice 1011 BLOCKIERT.
- Eine fachliche Groq-Antwort steht aus. Es wurde keine neue Mail gesendet.
- Es gab keine neue Apple-Einreichung. Diese Akte ist kein Rechtskonformitätsnachweis.

## 2026-12-28 · Luna-Datenschutz · fam-xs5t · Fachlicher Abschluss

- Der Website- und Datenschutzabgleich ist abgeschlossen.
- Die Sentry-Prüfung umfasst DPA, Projektregeln, lokale App-Hooks,
  Simulatorstart und die technische Auslieferung.
- Der physische Build-166-Start ist kein Kriterium dieses Beads.
- Die Groq-Qwen-Vertragsfrage ist in `fam-nzgvt` isoliert.
- Der iCloud-Auftragsvertrag und eine externe RevenueCat-Löschung bleiben
  dokumentierte Grenzen. Diese Akte ist keine allgemeine Datenschutzfreigabe.

## 2026-12-28 08:38:45 UTC · Luna-Datenschutz · fam-xs5t · Pausierter Geräteabgleich

- Marco schließt das physische iPhone vorübergehend von weiteren Tests aus.
- Die physische Abnahme pausiert. Es gab keinen Gerätezugriff und keine neue
  Bitte um Entsperrung.
- EAS Insights lief über `eas-cli@28.5.0` mit `update:insights` und
  `channel:insights`.
- Der Befund betrifft Gruppe `81c4c44d-14f0-4b5b-a1b1-27d6b250d163`, iOS,
  Runtime 1.0, production, im Sieben-Tage-Fenster.
- Insights meldete `installs=0`, `failedInstalls=0` und `uniqueUsers=0`.
  Eine separate Startzahl fehlt. Daraus folgt weder ein Start noch
  Fehlerfreiheit.
- Der frühere CoreDevice-1011-Befund bleibt erhalten. Ein Simulatorbericht
  folgt separat.

## 2026-12-28 08:40 UTC · Luna-Audit · fam-xs5t · Simulatorbericht

- Gerät: bestehender iPhone-12-mini-Simulator, iOS 26.2.
- App: Scrappy 1.0 Build 1 Dev-Client mit lokalem Metro auf Port 8188.
  Die Quellen nutzten `82e647b3` und eine lokale Korrektur.
- Der Start bis zum neutralen Willkommen-Bildschirm bestand.
- Es gab keine Anmeldung, keine privaten Inhalte und keine Käufe.
- Ein separater lokaler Sentry-Regressionslauf mit abgefangener SDK-Übergabe
  bestand. Marker- und Kontodatenfilter sowie gültige Trace-IDs blieben korrekt.
  Die Probe sendete nichts nach außen.
- Native Netzwerkfelder wurden im Simulator nicht geprüft.
  Es gab keinen TestFlight-Start und keinen Nachweis der EAS-Aktivierung
  auf Build 166.
- Die physische Abnahme bleibt gemäß Nutzervorgabe pausiert.

## 2026-12-28 08:17 UTC · Luna-Datenschutz · fam-xs5t · Lokale Abnahme

- Methode: gezielte Jest-Prüfung mit abgefangenem Sentry-Core-Transport.
- Tests: `sentry.test.ts` und `telemetry.test.ts`, zusammen 17 von 17 Fällen bestanden.
- Biome bestand. Ein älterer Typecheck-Lauf um 03:15 UTC war nicht aktuell.
  Die Wiederholung meldete Sentry-Trace-Typfehler. Ein grüner Typecheck ist
  für diesen Stand nicht belegt. Die Ausführung nutzte keine App-Konten.
- Die aktualisierte Regression-Probe liegt lokal unter `.tmp/codex-ac51/sentry-final-check/regression.ts`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Echte App-Hooks mit Marker prüfen | Rohdaten enthalten Marker; bereinigte Pakete entfernen sensible Marker | Fehler- und Transaktionsprobe enthielt HTTP-Suche, Fragment, Kontokennung und Marker. Rohdaten enthielten Marker. Gefilterte Pakete entfernten die Marker. Trace-IDs blieben erhalten | BESTANDEN | Prüfung erfolgte vor der Sentry-Core-Serialisierung mit lokal abgefangenem Transport. Kein Netzwerkversand |
| Native React-Native-Optionen prüfen | Automatische Netzwerkinhalte gezielt begrenzen | RN-Wrapper 7.11.0 bestätigte `enableNetworkBreadcrumbs: false`, `enableNetworkTracking: false` und `enableCaptureFailedRequests: false` | BESTANDEN | Native Crashdiagnose bleibt aktiv. Kein Live-Gerätelauf |
| Früheren Transportbeleg abgrenzen | Keine vorab bereinigten Eingaben als App-Hook-Nachweis verwenden | Die frühere Probe mit vorbereiteten Daten gilt nicht als App-Filterbeleg. Die neue Probe nutzt echte App-Hooks | BESTANDEN | Der frühere Transporttest bleibt als Transporttest dokumentiert |

Die lokale Abnahme belegt die geprüften JavaScript-Hooks. Sie belegt keine vollständige
Bereinigung nativer Crashdaten und keine Geräte-Netzwerkmessung.

## 2026-12-28 11:01–11:03:49 UTC · Luna-Datenschutz · fam-xs5t · Wiederaufnahme Build 166

- Gerät: iPhone 11 Pro Max, iOS 27.0.1, kabelgebunden und entsperrt.
- App: Scrappy 1.0 Build 166. Quelle: `98b9622b`.
- `Expo.plist` bestätigte `EXUpdatesCheckOnLaunch=ALWAYS`, `Enabled=true`,
  Runtime `1.0` und Channel `preview-testflight`.
- Der erste Kaltstart zeigte das eingebettete Update `fb09…`.
  Danach folgten zwei weitere Kaltstarts.
- Start- und Kanalprüfung bestanden. Der Client zielte auf
  `preview-testflight`; `production` war kein Ziel dieses Clients.
- Der alte Eintrag `01a2ba10…` zeigte drei Starts und null Fehlstarts.
  Im neuen Lauf zeigte der erste Kaltstart ein Erfolg und null Fehlstarts.
  Danach folgten drei erfolgreiche Starts ohne Fehlstart.
- Ein versehentlicher Simulatoraufruf endete sofort.
  Er zählt nicht als Gerätenachweis.
- In diesem Vorlauf blieb die physische UI ungeprüft. Der Nachlauf ergänzt den
  UI-Nachweis.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Build 166 starten | App startet ohne Fehlstart | Drei Kaltstarts ohne Fehlstart | BESTANDEN | Gilt für den eingebetteten Stand `fb09…` |
| Kanal und Runtime prüfen | Client fragt kompatiblen Kanal und Runtime an | `preview-testflight`, Runtime `1.0`, Updateprüfung `ALWAYS` | BESTANDEN | `production` war kein Ziel dieses Clients |

## 2026-12-28 11:01–11:17:23 UTC · Luna-Datenschutz · fam-xs5t · Preview-Auslieferung und Sentry-Feldabgleich

- Gerät: iPhone 11 Pro Max, iOS 27.0.1, kabelgebunden und entsperrt.
- App: Scrappy 1.0, Build 166, `preview-testflight`. Die sichtbare Ansicht war „Aus Vorrat kochen“.
- Der XCTest-Lauf um 11:09:15 UTC meldete zuerst `SESSION_NOT_FOUND` und einen Runner-Timeout.
  Die Freigabe funktionierte danach im gleichen Abgleich.
- Die frühere Produktionsauslieferung bleibt separat dokumentiert.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sentry-Suche zuerst mit Release `1.0` ausführen | Treffer für den aktuellen Build abgrenzen | Keine Treffer | ABGEBROCHEN | Der Filter verwendete nicht den vollständigen Release-Wert. |
| Sentry-Suche mit `release:com.goldjunge91.fam1@1.0+166 dist:166` wiederholen | Nur Ereignisse aus Build 166 erfassen | Drei Fehlerereignisse, keine Transaktionen | BESTANDEN | Abgegrenztes Projekt `mobil-app`; keine Ereignisinhalte geöffnet. |
| Feldabgleich für `user.id`, `extra.user_id` und `http.fragment` prüfen | Keine Treffer für diese Felder | Jeweils 0 Treffer | BESTANDEN | Zähler nach Serverfilter. Keine Rohdatenfreiheit abgeleitet. |
| Feldabgleich für `http.query` prüfen | Ergebnis sichtbar dokumentieren | Sentry zeigte `—` | BLOCKIERT | Der Wert ist nicht auswertbar. Er belegt keinen Inhalt und keine Gerätezuordnung. |
| Lokale Sentry-Zwischenspeicherung prüfen | Auswertbare Breadcrumbs finden oder Grenze belegen | 14 State-Dateien, keine auswertbaren Breadcrumbs | BLOCKIERT | Kein auswertbarer Breadcrumb-Nachweis. Temporäre Kopie danach gelöscht. |
| Preview-Update veröffentlichen | Korrekte Konfiguration für TestFlight verwenden | Gruppe `879c0f31-8e28-41d6-b5a7-494b61c1d533`, ID `01a2bc5b-c376-78fe-934f-503df2b6abc6`, Runtime 1.0, iOS | BESTANDEN | EAS-Manifest und regulärer Expo-Endpunkt geprüft. Produktionskanal blieb unverändert. |
| Ausgeliefertes Bundle vergleichen | Lokales und remote Bundle stimmen überein | 18.269.980 Bytes, SHA-256 und Bytevergleich identisch, 101 Assets | BESTANDEN | Nachprüfung um 11:16 UTC. |
| Preview-Update aktivieren und Startzähler lesen | Update wird aktiv und startet ohne Fehlstart | Um 11:15:34.862 UTC aktiviert. Der eingebettete Eintrag stieg von 3/0 auf 4/0. Das Preview-Update stieg von 0/0 auf 1/0. | BESTANDEN | XCTest zeigte die Übersicht. Kein Kauf, keine Einstellung oder App-Daten wurden geändert. |
| Zweiten Start und serverseitige Zähler erfassen | Zweiten Start getrennt bestätigen | Um 11:17:23.872 UTC zweiter Start. Preview stieg von 1/0 auf 2/0. | BESTANDEN | XCTest öffnete auch Einstellungen. „Datenschutz“ war dort nicht sichtbar. Keine Anmeldung und keine App-Daten wurden geändert. |

Die Sentry-Abfrage belegt nur aggregierte Treffer und Feldpräsenz. Sie belegt keine
Ereignisinhalte und keine Zuordnung zu einem konkreten Gerät. Die Preview-Auslieferung
belegt den technischen Transfer, aber keinen dauerhaften App-Start. Die Sentry-Prüfung
verwendete die geprüften Quellen aus `.tmp/luna-sentry-corrected-20261228` und
die Hashes aus `.tmp/codex-ac51/final-release-check/sha256-sentry.txt`.

Die frühere Blockade wegen CoreDevice 1011 beschreibt den historischen Zustand
vor dieser Wiederaufnahme. Sie ist kein aktueller Startbefund.

Der frühere Typecheck-Fehler bleibt als historischer Zwischenstand dokumentiert.
Der korrigierte Lauf um 08:29:14 UTC bestand.

## 2026-12-28 11:17–11:22 UTC · Luna-Datenschutz · fam-xs5t · Nachlauf

- Der erste Preview-Start erfolgte um 11:15:34.862 UTC. Der zweite Start erfolgte um 11:17:23.872 UTC.
- Sentry-Liveabgleich für 11:17–11:21 UTC nutzte `release:com.goldjunge91.fam1@1.0+166 dist:166`.
- Der Abgleich fand ein Fehlerereignis und keinen Absturznachweis.
- `has:user.id` zeigte 0. `has:extra.user_id`, `has:http.query` und `has:http.fragment` zeigten `—`.
- Mit `ota_updates.update_id:01a2bc5b-c376-78fe-934f-503df2b6abc6` fand der enge Zeitraum 11:17–11:18 UTC ein Ereignis.
- Der größere Zeitraum lieferte keinen Zahlenwert.
- Der Sentry-Abgleich zeigte keine Rohdaten und keine Zuordnung zum Telefon.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| EAS Insights für die Preview-Gruppe lesen | Download- und Fehlstartzähler getrennt erfassen | 1 Download, 0 Fehlstarts, 1 eindeutiger Nutzer | BESTANDEN | Der Skill definiert Downloads als `installs`. Das ist kein zweiter Startnachweis. |
| Zweiten Geräte-Start prüfen | Zweiten Start nach Aktivierung bestätigen | Zwei erfolgreiche Starts, null Fehlstarts | BESTANDEN | Gerätebeleg aus XCTest. EAS Insights bleibt ein Downloadzähler. |

Die Sentry-Zahlen stammen aus Serverfiltern. Das Zeichen `—` ist nicht auswertbar.
Kein Ergebnis belegt Rohdatenfreiheit oder eine Zuordnung zum Telefon.
