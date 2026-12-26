# Geräteprüfung: Scrappy Plus und KI-Abos

## 2026-12-22 · UTC-Zeit unbekannt · Codex · fam-ruy5.12 · Abo-Ansicht und Sandbox

- Methode: manuelle Sichtprüfung auf iPhone; separate Test Store- und Simulator-Restore-Notiz.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1. Weitere Simulator-Modell- und OS-Angaben fehlen.
- App auf dem iPhone: `fam` 0.0.6 (151), TestFlight. Build 151 gehört nicht zur App-Version 1.0.
- Backend: RevenueCat Test Store wird in einer getrennten Bead-Notiz genannt. Apple-Sandbox-Account, Testrolle und Storefront für den iPhone-Screenshot nicht dokumentiert.
- Ergebnis: **BESTANDEN** für sichtbare Preise und Haushaltsfreigabe. Der spätere Restore aktiver Rechte bestand. Ein deutscher Erstkauf bleibt unbelegt.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Plus-Reiter auf iPhone öffnen und Monats-/Jahrespreis lesen. | Preise werden angezeigt. | Plus zeigte 3,99 USD pro Monat und 39,99 USD pro Jahr. | BESTANDEN | `fam-ruy5.12`, Notes vom 22.12. |
| Deutsches Storefront-Angebot auf iPhone Build 151 prüfen. | DE-Preise und Währung erscheinen. | Der sichtbare Preis war USD. Ein DE-Preis wurde nicht belegt. | BLOCKIERT | `fam-ruy5.12`. Die Storefront dieses TestFlight-Builds ist nicht als Deutschland bestätigt. |
| KI-Reiter und Haushaltsfreigabe ansehen. | Aktive Freigabe ist sichtbar. | KI-Reiter zeigte aktive Haushaltsfreigabe. | BESTANDEN | `fam-ruy5.12`. Kein Kauf oder Restore am iPhone ausgelöst. |
| KI-Kauf im RevenueCat Test Store und Haushaltsfreigabe prüfen. | Testkauf aktiviert die gewählte Gruppe. | Task-Beschreibung sagt, der Test Store habe KI-Kauf und Freigabe bestätigt. | BESTANDEN | Quelle vom 22.12. Prüfzeit unbekannt.; Gerät, Build, Profil und Einzelablauf nicht angegeben. Keine Live-Zahlung. |
| Apple-Sandbox-Restore im Simulator ausführen. | Bereits aktive Entitlements werden wiederhergestellt. | Apple verlangte bei Restore eine Anmeldung. Kein erfolgreicher Restore dokumentiert. | BLOCKIERT | `fam-ruy5.12`, Task-Beschreibung. Keine neue Transaktion im physischen Lauf. |
| Späteren Restore von bereits aktiven Plus- und KI-Berechtigungen auf physischem iPhone mit TestFlight Build 151 prüfen. | Restore stellt bestehende Berechtigungen ohne Erstkauf wieder her. | Build 151 bestätigte Restore für Plus und KI. Es gab keinen Erstkauf und keine neue Transaktion. | BESTANDEN | [Freigabecheckliste](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md), Abschnitt 16. Modell, OS und genauer Laufzeitpunkt stehen dort nicht. Build 151 enthält nicht den aktuellen Restore-Schutz auf `main`. |

## 2026-12-23 21:38 bis 21:40:27 UTC · Codex · fam-ruy5.12 · Build 155 öffnen

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Codex nutzte `devicectl` und den vorhandenen signierten XCTest-Runner für `agent-device`.
- Scrappy 1.0 (155), Profil `production`, Commit `4eec5144` laut [Release-Nachweis](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md). Geladenes Update unbekannt.
- Lokale Dokumentationsänderungen beeinflussen die installierte App nicht. Kein Neubau. Keine Neuinstallation.
- Ziel sind zwei Apple-Sandbox-Käufe mit dem Prüfkonto und gehosteter Supabase. Das aktive App-Konto war zunächst unbekannt.
- Am 22.12. bestätigte Build 151 die Wiederherstellung bestehender Rechte. Es gab keinen Erstkauf.
- Am 23.12. um 10:47 UTC erkannte der [Test Store](fam-ouhz.md) beide Käufe. Der lokale Plus-Abgleich blieb offen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Installierte App über die Geräteverwaltung abfragen | Richtige Version | Scrappy 1.0, Build 155 | BESTANDEN | Geräteverwaltung lieferte Version und Buildnummer. Die Nummer allein belegt keine Sandbox. |
| App mit expliziter Werkzeugkonfiguration öffnen | Start | Die angegebene Konfigurationsdatei fehlte. | FEHLGESCHLAGEN | Aufruf vor Geräteaktion gestoppt. |
| Aufruf ohne den ungültigen Pfad wiederholen | App sichtbar | Scrappy zeigte „Menü öffnen“. | BESTANDEN | Keine Aussage zum angemeldeten Konto. |
| Oberfläche erneut abfragen | Konto und Angebote prüfen | iOS verweigerte den erneuten Start wegen der Gerätesperre. | BLOCKIERT | XCTest meldete um 21:40:26 UTC „Locked“. Kein Kauf. |

## 2026-12-23 21:40:50 bis 21:46:16 UTC · Codex · fam-ruy5.12 · Kontostand und Anmeldung

- Gleiches iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), `production`, `4eec5144`. Update unbekannt, keine lokalen App-Änderungen.
- Codex prüfte die Oberfläche per XCTest und lokaler Bildschirmansicht. Gehostete Supabase, Ziel Apple-Sandbox. Keine Transaktion.
- Der Auftrag erlaubt den Wechsel vom persönlichen Konto zum Prüfkonto und zwei kostenlose Testkäufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Menü und Einstellungen öffnen | Aktive Abos erkennen | Die Anzeige im persönlichen Konto lautete „Plus & KI sind aktiv“. | BESTANDEN | Kein neuer Kauf. Die Anzeige allein belegt keine Herkunft der Rechte. |
| Oberfläche neu abfragen | Bedienelemente lesen | Die Abfrage überschritt die Zeitgrenze. Ein weiterer Aufruf scheiterte an der Gerätesperre. | BLOCKIERT | Bildschirmansicht gelang nach Entfernen eines ungeeigneten Zeitparameters. |
| Anmeldeformular des Prüfkontos bedienen | Zugang zum Demohaushalt | Um 21:44 UTC zeigte die App das Anmeldeformular. Der Eingabebefehl verlangte zunächst einen anderen Aufzeichnungsmodus. | BLOCKIERT | Keine Aufzeichnung von Zugangsdaten. |
| Eingabe ohne Aufzeichnung wiederholen | Beide Felder ausfüllen | Die erste Eingabe gelang. Die Prüfung hielt wegen abweichender Texterkennung an. Danach brach der Runner während der zweiten Eingabe ab. | BLOCKIERT | Kein bestätigter Login. Keine Aussage über die Gültigkeit der Zugangsdaten. |

## 2026-12-23 21:46:30 bis 21:50:06 UTC · Codex · fam-ruy5.12 · Deutsches Testkonto abgleichen

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), `production`, `4eec5144`. Update unbekannt, keine lokalen App-Änderungen.
- Codex nutzte die EAS-Anmeldung für App Store Connect, XCTest und die iOS-Geräteverwaltung.
- Ziel sind zwei kostenlose Apple-Sandbox-Käufe im Scrappy-Prüfkonto. Gehostete Supabase und RevenueCat. Dienstversionen unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sandbox-Tester über App Store Connect abfragen | Deutsches Testkonto prüfen | Die erste Abfrage verwendete ein falsches Adressfeld. | FEHLGESCHLAGEN | Fehler im Prüfskript. |
| Apple-Kontonamen mit dem Scrappy-Prüfkonto vergleichen | Konten unterscheiden | Ein Tester für Deutschland. Seine Adresse weicht vom Scrappy-Login ab. | BESTANDEN | Apple meldete `DEU` und `interruptPurchases=false`. Das belegt keine Anmeldung am Gerät. |
| Einstellungen öffnen und zur Entwickleransicht scrollen | Menü finden | Das Werkzeug lehnte einen Zeitparameter ab. Ohne ihn erschien „Entwicklungsteam“. | BESTANDEN | Sichtprüfung um 21:48:36 UTC nach erneutem Start des Werkzeugs. |
| „Entwicklungsteam“ öffnen und Sandbox-Konto prüfen | Aktives Konto bestätigen | iOS hatte die Einstellungen angehalten. Die Bildschirmabfrage überschritt 20 Sekunden. | BLOCKIERT | Um 21:50:06 UTC verlangte iOS den Gerätecode. Kein Kauf und keine Wiederherstellung. |

## 2026-12-23 21:53 bis 21:56 UTC · GPT-6 Luna und Codex · fam-ruy5.12 · Entwickleransicht nach Entsperrung

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Scrappy 1.0 (155), `production`, `4eec5144`. Update unbekannt, keine lokalen App-Änderungen.
- Luna nutzte den Bedienbaum und XCTest. Codex verglich die Bildschirmaufnahme lokal mit App Store Connect.
- Gehostete Supabase und RevenueCat, Dienstversionen unbekannt. Scrappy-Prüfkonto im Serververgleich. Ziel war der deutsche Apple-Sandbox-Tester.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einstellungen nach Entsperrung öffnen und „Entwicklungsteam“ aufrufen | Entwickleransicht sichtbar | Nach Verbindungsabbrüchen zeigte die Ansicht den Hinweis zu Sandbox-Käufen. | BESTANDEN | Der erste Druck und eine Wischgeste meldeten „socket hang up“. Der CLI-Aufruf gelang. |
| Parallel am Server anmelden und Abos prüfen | Ausgangszustand bestätigen | Gegen 21:54 UTC gelang die Anmeldung. Plus und KI waren im Demohaushalt inaktiv. | BESTANDEN | Die Kundensuche bei RevenueCat ergab keinen Treffer. Keine Bestätigung der App-Sitzung am Gerät. |
| Angezeigte Adresse mit dem deutschen Tester abgleichen | Aktives Testkonto erkennen | Der Adressvergleich fand keinen Treffer. Der belegte Ausschnitt zeigt nur den Hilfetext zum Konto. | BLOCKIERT | Luna meldete „Anmelden“. Die Gegenprüfung konnte das nicht bestätigen. Der Anmeldestatus bleibt unbekannt. |
| Bildausschnitt erneut prüfen | Kontozustand klären | Die letzte Wischgeste scheiterte. Der Auftrag wechselte zum Simulator. | ABGEBROCHEN | Keine Apple-Kontoänderung, kein Kauf und keine Wiederherstellung. |

## 2026-12-23 22:05 bis 22:06 UTC · Codex · fam-ruy5.12 · iPhone-12-mini-Simulator

- Agent-Device-Prüfung mit Bildschirmvideo. iPhone 12 mini Simulator, iOS-Version unbekannt.
- Installierte App: Scrappy Development Build. App-Version, Buildnummer, Profil, Commit und Update unbekannt.
- Der Simulator war zuerst durch `nh70` belegt. Nach Nutzerfreigabe wurde die Sitzung übernommen und am Ende geschlossen. Kein Simulator-Shutdown.
- Backend: Remote-Supabase und RevenueCat wurden in diesem Lauf nicht kontaktiert. Es entstand keine Transaktion.
- Video: lokal unter `.tmp/fam-ruy5.12-apple-sandbox-2026-12-23.mp4`. Es zeigt die Geräteprüfung ab Start der Aufnahme. Das Starten der App und die vorherige App-Store-Connect-Abfrage liegen außerhalb des Videos.
- Vorlaufende App-Store-Connect-Prüfung vom 23.12., 21:46:30–21:50:06 UTC: Ein deutscher Tester (`DEU`, `interruptPurchases=false`) war vorhanden. Seine Adresse wich vom Scrappy-Login ab. Das belegt keine Anmeldung im Simulator.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Scrappy im iPhone-12-mini-Simulator öffnen | App-Inhalt lädt | Development Build zeigte den Startbildschirm. Der ausgewählte Server `127.0.0.1:8081` war nicht erreichbar. | BLOCKIERT | Bildschirmvideo und Agent-Device-Diff um 22:05 UTC. Es wurden keine weiteren Server ausgewählt und kein Build gestartet. |
| Angemeldetes Apple-Sandbox-Konto am Simulator prüfen | Bestehendes deutsches Konto ist aktiv | Nicht erreicht. | BLOCKIERT | Kein Zugriff auf Store- oder Sandbox-Kontoinformationen in diesem Lauf. |
| Deutsche Store-Region und Europreise prüfen | Produkte zeigen deutsche Europreise | Nicht erreicht. | BLOCKIERT | Es erschienen keine Abo-Angebote. Die frühere USD-Anzeige auf iPhone 11 Pro Max bleibt getrennt dokumentiert. |
| Scrappy Plus mit Apple Sandbox kaufen | Kostenlose Sandbox-Transaktion wird verarbeitet | Nicht ausgelöst. | ABGEBROCHEN | App konnte Metro nicht erreichen. Kein Ersatz-Store und keine künstliche Freischaltung. |
| Scrappy KI mit Apple Sandbox kaufen | Kostenlose Sandbox-Transaktion wird verarbeitet | Nicht ausgelöst. | ABGEBROCHEN | App konnte Metro nicht erreichen. |
| Plus- und KI-Transaktionen bei RevenueCat und Remote-Supabase prüfen | Beide Transaktionen sind verarbeitet | Keine Transaktionen vorhanden, die geprüft werden konnten. | ABGEBROCHEN | Beide Dienste wurden in diesem Lauf nicht abgefragt. |
| Plus und KI wiederherstellen | Beide Sandbox-Abos werden wiederhergestellt | Nicht ausgelöst. | ABGEBROCHEN | Kein Erstkauf und kein Restore in diesem Lauf. |

## 2026-12-23 22:20 bis 22:23 UTC · Codex · fam-ruy5.12 · Fortsetzung mit Apple-Store-Konfiguration

- iPhone 12 mini Simulator. iOS-Version unbekannt. Vorhandener Scrappy Development Build; Version, Buildnummer und Profil unbekannt.
- Metro 8081 wurde auf ausdrückliche Nutzeranweisung gestartet. Für diesen Prozess war der bestehende iOS-App-Store-Schlüssel aktiv; der RevenueCat-Test-Store-Schlüssel blieb leer. Keine Env-Datei wurde geändert.
- Der erste Metro-Start lud `.env.development.local` mit dem Test-Store-Schlüssel. Die App erreichte nur Welcome und Login. Es gab keinen Test-Store-Kauf oder Restore. Danach wurde der Prozess beendet und mit dem iOS-App-Store-Schlüssel neu gestartet.
- Die App lud danach, verlangte aber eine Scrappy-Anmeldung. Der Eintrag „Ich habe schon ein Konto“ öffnete das Login. Es wurde kein Konto angelegt und kein Demokonto verwendet.
- App Store Connect zeigte einen Sandbox-Testaccount in Deutschland. Der letzte Kauf war dort leer. Die E-Mail-Adresse bleibt aus dem Protokoll entfernt.
- iOS-Einstellungen zeigten „Melde dich an“ für den allgemeinen Apple Account. Der separate Sandbox-Status blieb unbekannt. Apples Sandbox-Konto erscheint unter „Einstellungen > Entwickler“ erst nach einem Kaufversuch in einer Development-App; deshalb belegt die fehlende Ansicht keinen abgemeldeten Sandbox-Account.
- RevenueCat-Angebotsabfrage für `DE`/`EUR`: Plus 4,99 € monatlich und 44,99 € jährlich; KI 8,99 € monatlich und 74,99 € jährlich. Das bestätigt RevenueCats Preiskonfiguration, nicht den StoreKit-Preistext auf dem Gerät.
- Videos: `.tmp/fam-ruy5.12-apple-sandbox-final-2026-12-23.mp4` und `.tmp/fam-ruy5.12-existing-account-required-2026-12-23.mp4`. Frühere Anläufe stehen in den vorherigen Abschnitten und Videos.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorhandenen Sandbox-Tester in App Store Connect prüfen | Deutsches Konto ist vorhanden | Ein Testaccount ist Deutschland zugeordnet; letzter Kauf leer. | BESTANDEN | Safari/App Store Connect, 23.12.2026 22:21 UTC. Adresse aus Datenschutzgründen ausgelassen. |
| Bestehende Store-Region und deutsche Preise prüfen | Storefront DE und korrekte Europreise | ASC-Konto: Deutschland. RevenueCat: Plus 4,99 €/44,99 €, KI 8,99 €/74,99 €. | BESTANDEN | RevenueCat-Projekt `projca17095c`, aktive Offerings `plus`/`ai`, Abfrage für `DE`/`EUR`. Simulator zeigte noch keine Angebotsseite. |
| App Store Sandbox-Login im Simulator prüfen | Vorhandener DEU-Tester ist aktiv | Allgemeiner Apple Account ist abgemeldet; separater Sandbox-Login ist nicht sichtbar. | BLOCKIERT | iOS-Einstellungen, 23.12.2026 22:20 UTC. Apples Sandbox-Ansicht wird erst nach Kaufversuch in einer Development-App verfügbar. Kein Kaufversuch ohne bestehendes App-Konto. |
| Vorhandenes Scrappy-Konto öffnen | Bestehendes Nicht-Demo-Konto nutzen | Login-Seite sichtbar. Zugangsdaten liegen in dieser Sitzung nicht vor. | BLOCKIERT | Video `existing-account-required`. Kein Konto erstellt und kein Demokonto geöffnet. |
| Plus und KI mit Apple Sandbox kaufen | Zwei kostenlose Apple-Transaktionen entstehen | Nicht ausgelöst. | ABGEBROCHEN | Ohne vorhandene Scrappy-Anmeldung nicht bis zur Paywall gelangt. Test-Store-Schlüssel blieb deaktiviert. |
| Transaktionen in RevenueCat und Remote-Supabase prüfen | Beide Käufe sind verarbeitet | Keine neuen Transaktionen. Remote-Supabase wurde nicht abgefragt. | ABGEBROCHEN | Es gab keine Käufe und keinen authentifizierten App-Nutzer. |
| Plus und KI wiederherstellen | Beide Abos werden wiederhergestellt | Nicht ausgelöst. | ABGEBROCHEN | Ohne Erstkäufe nicht möglich. |

## 2026-12-23 22:50 UTC · Codex · fam-ruy5.12 · Sandbox-Bundle blockiert

- Methode: Metro-Start mit geprüftem Apple-App-Store-Key und Videoaufnahme. iPhone 12 mini Simulator, iOS 26.2. Installierter Development Build `com.goldjunge91.fam1`; App-Version, Buildnummer, Profil und Commit unbekannt.
- Backend-Ziel: Remote-Supabase `ivvebtqasotqpikuydov`. RevenueCat-Projekt `projca17095c`. Kein Kauf und kein Restore.
- Das bestehende Scrappy-Testkonto meldete sich im vorherigen Anlauf erfolgreich an; die Remote-Supabase synchronisierte dabei einen Haushaltseintrag. Diese Anmeldung bestätigt keinen Kauf.
- Der neue Metro-Prozess nutzte den Apple-Store-Key. Der native App-Build meldete beim Start trotzdem „Using a Test Store API key“. Deshalb stoppte ich den Lauf sofort.
- Ursache: Der installierte Development Build oder seine native Konfiguration wählt weiterhin den Test-Store-Key. Kein Apple-Sandbox-StoreKit-Ablauf war damit erreichbar. Ich führte keine Ersatzprüfung aus.
- Das zuvor dokumentierte Storefront-/Preisresultat bleibt eine RevenueCat-Abfrage für `DE`/`EUR`, kein StoreKit-Preis auf dem Simulator.
- Video der letzten Konfigurationsprüfung: `.tmp/fam-ruy5.12-sandbox-final-retry-2026-12-23.mp4` enthält vertrauliche Anmeldeeingabe und darf nicht geteilt werden. Frühere Videos liegen in `.tmp/`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Simulator-Bundle mit Apple-Sandbox-Konfiguration starten | RevenueCat initialisiert mit Apple App Store | RevenueCat protokolliert den Test-Store-Key trotz Apple-Key in Metro. | BLOCKIERT | Metro-Log `.tmp/nh70-remote-1138/metro.log`; Appstart im iPhone-12-mini-Simulator. |
| Plus und KI mit Apple Sandbox kaufen | Zwei kostenlose Apple-Transaktionen entstehen | Nicht ausgelöst. | ABGEBROCHEN | Sofortiger Stopp beim Test-Store-Hinweis. Kein Test-Store-Kauf. |
| Transaktionen bei RevenueCat und Remote-Supabase prüfen | Beide Apple-Transaktionen sind verarbeitet | Keine Apple-Transaktionen vorhanden. | ABGEBROCHEN | Kein Kauf; deshalb keine Transaktionsabfrage. |
| Plus und KI wiederherstellen | Beide Apple-Abos werden wiederhergestellt | Nicht ausgelöst. | ABGEBROCHEN | Kein Erstkauf. |

## 2026-12-23 22:57 UTC · Codex · fam-ruy5.12 · Korrektur und erneuter Start

- Korrektur zum vorherigen Eintrag: Der dort zitierte `.tmp/nh70-remote-1138/metro.log` enthält ältere Test-Store-Starts. Er belegt nicht, dass der neue Prozess mit `.env.preview` den Test-Store-Key lud.
- Metro läuft nun über `.tmp/start-apple-sandbox-metro.cjs` mit Werten aus `.env.dont-touch/.env.preview`, `EXPO_NO_DOTENV=1` und `--no-dev`. Das Skript bestätigt den Apple-Key-Präfix und die Remote-Supabase-URL, ohne Werte offenzulegen.
- Ich konnte das frische Bundle noch nicht am iPhone 12 mini öffnen. `agent-device` meldet den Simulator als durch `nh70` belegt; dieselbe Instanz meldet zugleich keine aktive Sitzung. Daher liegt kein aktuelles App-Log vor.
- Video: `.tmp/fam-ruy5.12-sandbox-preview-2026-12-23.mp4` zeigt den Development-Launcher. Es enthält keine erfolgreiche Bundle-Verbindung und keinen Kauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Metro mit `.env.preview` und Apple-Key starten | Prozess läuft mit Apple-Key und Remote-Supabase | Metro läuft auf 8081; Skriptvalidierungen bestanden. | BESTANDEN | Prozess 46441, `.tmp/start-apple-sandbox-metro.cjs`; keine geheimen Werte protokolliert. |
| Frisches Bundle am iPhone öffnen und StoreKit-Provider prüfen | RevenueCat nutzt Apple App Store | Nicht erreicht; Simulator-Sitzung durch widersprüchliche `nh70`-Sperre blockiert. | BLOCKIERT | `agent-device open` meldet DEVICE_IN_USE; Sitzungsabfrage meldet gleichzeitig keine aktive Sitzung. Kein aktuelles App-Log. |
| Plus/KI kaufen, Dienste prüfen und wiederherstellen | Apple-Sandbox-Transaktionen und beide Restores | Nicht ausgelöst. | ABGEBROCHEN | Ohne geladenes Bundle kein StoreKit-Dialog. Keine Ersatzprüfung. |

## 2026-12-23 22:58 UTC · Codex · fam-ruy5.12 · Sitzungssperre weiter aktiv

- Marco wies darauf hin, dass Codex den Simulator zuletzt benutzt hatte. Das stimmt: `nh70` ist die eigene frühere Sitzung dieses Prüflaufs.
- Ich stoppte den agent-device-Daemon kontrolliert und entfernte dessen gehaltene Runner-Ressourcen. Danach meldete die Geräteverwaltung weiterhin eine Live-Sitzung `nh70`, obwohl `session list` keine Sitzungen zeigte.
- Der erneute Start mit erzwungener Sitzungsübernahme wurde ebenfalls abgewiesen. Ich ließ fremde Prozesse und Metro unangetastet.
- Metro 8081 bleibt erreichbar. Der frische Bundle-Store-Provider ist weiterhin nicht beobachtet.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Eigene verwaiste `nh70`-Sperre bereinigen und Simulator neu öffnen | Dieselbe iPhone-Sitzung ist wieder bedienbar | Daemon-Stopp und Runner-Bereinigung liefen; danach blieb die Live-Sperre. Übernahme scheiterte erneut mit `DEVICE_IN_USE`. | BLOCKIERT | `agent-device device status`, `session list`, `daemon stop --clean` und erneuter `open` im Workspace. Keine weitere Geräteaktion möglich. |
| RevenueCat-Store-Provider am frischen Bundle prüfen | Apple App Store statt Test Store | Nicht erreicht. | BLOCKIERT | Es gibt kein aktuelles App-Log vom frischen Bundle. Frühere Test-Store-Logs gehören zu älteren Starts. |

## 2026-12-23 23:10 UTC · Codex · fam-ruy5.12 · Anmeldedaten abgelehnt

- Behebung der Sitzungssperre: Der Daemon `agent-device`-Prozess hielt einen XCTest-Aufruf seit rund 36 Minuten offen. Ich beendete nur diesen Runner samt zugehörigem Daemon. Die Geräteverwaltung meldete danach keine lokale Gerätesperre.
- Scrappy startete aus Metro 8081. Das Bundle kam aus dem zuvor validierten `.env.preview`-Start mit `--no-dev`; der iOS-App-Store-Key war gesetzt und der Test-Store-Key entfernt.
- Eine gespeicherte Scrappy-Sitzung zeigte ein anderes Konto als die vom Nutzer angegebene Adresse. Ich meldete dieses Konto ab und verwendete nur die angegebene Anmeldung. Scrappy lehnte sie mit „E-Mail oder Passwort stimmt nicht“ ab.
- Ich erstellte kein Konto und öffnete kein Demokonto. Der vorhandene Scrappy-Zugang ist damit nicht bestätigt.
- Ein Teilvideo nahm die private Kontoseite und Anmeldeeingabe auf. Ich entfernte diese Aufnahme und ihre Telemetrie-Datei. Das frühere Video `.tmp/fam-ruy5.12-sandbox-preview-2026-12-23.mp4` zeigt nur den Development-Launcher.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Eigene `nh70`-Sitzung lösen | iPhone-12-mini-Simulator ist wieder bedienbar | Hängender XCTest-Runner und sein Daemon beendet; danach keine lokale Gerätesperre. | BESTANDEN | `agent-device device status` vor und nach Bereinigung; danach frische `fam-ruy5-sandbox`-Sitzung. |
| Scrappy-Bundle aus `.env.preview` starten | App lädt mit Apple-Store-Key und Remote-Supabase | App erreichte die vorhandene angemeldete Sitzung; Start aus Metro 8081 gelang. | BESTANDEN | Video wurde wegen privater Kontodaten entfernt. Bundle-Start und späterer Login-Fehler sind im App-Snapshot belegt. StoreKit-Dialog erschien nicht. |
| Erlaubtes Scrappy-Konto bestätigen | Angegebene bestehende Anmeldung funktioniert | Zuvor gespeicherte Sitzung gehörte zu einem anderen Konto. Anmeldung mit den angegebenen Daten wurde abgelehnt. | BLOCKIERT | Login zeigte „E-Mail oder Passwort stimmt nicht“. Keine Kontoerstellung. |
| Deutsche Preise im StoreKit-Dialog prüfen | Plus und KI zeigen DE/EUR-Preise | Paywall nicht geöffnet. | BLOCKIERT | Ohne gültige Scrappy-Anmeldung keine Produktansicht. Die zuvor bestätigten RevenueCat-Preise sind nur Angebotskonfiguration. |
| Plus und KI per Apple Sandbox kaufen und bei RevenueCat/Remote-Supabase prüfen | Beide Sandbox-Transaktionen werden verarbeitet | Nicht ausgelöst. | ABGEBROCHEN | Keine gültige Scrappy-Sitzung und kein StoreKit-Dialog. Keine Ersatzprüfung. |
| Plus und KI wiederherstellen | Beide Sandbox-Abos werden wiederhergestellt | Nicht ausgelöst. | ABGEBROCHEN | Keine Erstkäufe. |

## 2026-12-23 23:30 UTC · Codex · fam-ruy5.12 · Sandbox-Status und Kontokorrektur

- Das vorherige Video vom Launcher war kein brauchbarer Kaufnachweis. Ich habe es nicht als Kaufbeleg bewertet.
- Auf Marcos Hinweis prüfte ich iOS-Einstellungen erneut und zeichnete diese Sichtprüfung auf: `.tmp/fam-ruy5.12-apple-sandbox-status-2026-12-23.mp4`.
- Einstellungen zeigen für den allgemeinen Apple Account „Melde dich an“. Die Suche nach „Developer“ und „Sandbox“ findet keine Ergebnisse. Daraus folgt nicht, dass ein separater Sandbox-Account abgemeldet ist.
- Korrektur zur Kontobehandlung: Ich meldete die vorhandene Scrappy-App-Sitzung ab, weil ihre angezeigte Adresse nicht der angegebenen Adresse entsprach. Ich wusste nicht, ob Marco diese Sitzung als das gewünschte Testkonto meinte. Das war eine falsche Annahme. Der Apple-Sandbox-Account selbst wurde in Einstellungen nicht geändert.
- Die vom Nutzer angegebene Anmeldung wurde von Scrappy abgelehnt. Ich stellte das abgemeldete Scrappy-Konto nicht wieder her und erzeugte kein neues Konto.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Apple-Sandbox-Status in iOS-Einstellungen ansehen | Vorhandenen DEU-Tester am Gerät erkennen | Allgemeiner Apple Account abgemeldet; kein Sandbox- oder Developer-Eintrag sichtbar. | BLOCKIERT | Video `.tmp/fam-ruy5.12-apple-sandbox-status-2026-12-23.mp4`. Kein Kaufversuch, daher kein sichtbarer StoreKit-Sandbox-Eintrag. |
| Vorhandene Scrappy-Sitzung als erlaubtes Konto bestätigen | Nur das erlaubte Nicht-Demo-Konto nutzen | Sitzung abgemeldet, bevor ihre Zuordnung geklärt war. | ABGEBROCHEN | UI zeigte eine Adresse ungleich der angegebenen. Keine Käufe und keine neuen Konten. |
| Apple-Sandbox-Kauf, Transaktionsabgleich und Restore | Plus und KI erfolgreich kaufen und wiederherstellen | Nicht ausgelöst. | BLOCKIERT | Scrappy-Anmeldung abgelehnt. |

## 2026-12-23 23:55 UTC · Codex · fam-ruy5.12 · Sandbox-Einrichtung versucht

- Auf Marcos Auftrag suchte ich in den iPhone-Einstellungen nach „Sandbox“, „Developer“, „App Store“ und „Entwickler“. Jede Suche zeigte keine passenden Einstellungen.
- Der allgemeine Apple Account zeigt weiterhin „Melde dich an“. Es gibt keinen sichtbaren Sandbox-Anmeldepunkt. Ich änderte keine Apple-Account-Einstellung.
- Video: `.tmp/fam-ruy5.12-sandbox-setup-2026-12-23.mp4`. Es zeigt diese Einstellungen-Suche. Es enthält keine Zugangsdaten.
- Eine Apple-Sandbox-Anmeldung kann ich hier nicht einrichten, solange iOS keinen Sandbox-Eintrag zeigt. Der Kaufdialog ist nicht erreichbar, weil Scrappy die einzige vom Nutzer angegebene Anmeldung abgelehnt hat. Der zuvor gespeicherte Scrappy-App-Account wurde abgemeldet.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Sandbox-Zugang in Einstellungen finden | Vorhandenen DEU-Sandbox-Account anmelden oder Status prüfen | Keine Sandbox-/Entwickler-Einstellung bei Suche nach vier Begriffen. | BLOCKIERT | Video `.tmp/fam-ruy5.12-sandbox-setup-2026-12-23.mp4`; Apple-ID wurde nicht geändert. |
| Kaufdialog öffnen und Apple-Sandbox-Zugang verifizieren | StoreKit zeigt bestehenden DEU-Tester | Nicht erreicht. | BLOCKIERT | Scrappy-Anmeldung fehlt; keine App-Paywall erreichbar. |
| Plus/KI kaufen, RevenueCat/Remote-Supabase prüfen und wiederherstellen | Beide Transaktionen verarbeitet und beide Restores erfolgreich | Nicht ausgelöst. | ABGEBROCHEN | Keine Kauftransaktion und kein Restore. |

## 2026-12-24 00:00 bis 00:02 UTC · Codex · fam-ruy5.12 · Apple-Testkonto und App-Start

- Lokaler iPhone-12-mini-Simulator mit iOS 26.2. Prüfung mit Geräteverwaltung, Bildschirmansicht und App Store Connect.
- Scrappy 1.0 (1). Letzte dokumentierte Installation laut [fam-nh70](fam-nh70.md) mit Profil `development-local` und Commit `ab69e1e0`.
- Version und Build am Simulator geprüft. Nativen Commit aus dem Vorlauf übernommen. Kein TestFlight-Build 155.
- Metro 8081, Arbeitsstand `4eec5144`, keine lokalen App-Codeänderungen. Kein separates Update festgestellt.
- Gehostete Supabase und RevenueCat für iOS. Dienstversionen unbekannt. Vorgesehenes Apple-Testkonto für Deutschland.
- Nachtrag zum 23.12., 23:55 UTC. Die Sandbox-Adresse gehört zum Kaufdialog. Die App verlangt eine eigene Sitzung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Simulator mit Agent Device öffnen | Scrappy erscheint | Die frühere Sitzung für die Apple-Einstellungen hält das Gerät. | BLOCKIERT | Werkzeug meldet DEVICE_IN_USE. |
| Öffentliche Werte aus `.env.prod` mit dem ausgelieferten iOS-Paket vergleichen | Apple und gehostete Supabase aktiv | Apple-Schlüssel, öffentliche Supabase-Werte und deaktivierter Entwicklungsmodus bestätigt. | BESTANDEN | Kein Test-Store-Schlüssel im Paket gefunden. Keine Konfigurationsänderung. |
| App über die Geräteverwaltung mit Metro verbinden | Anmeldemaske erscheint | E-Mail und Passwort leer, Schaltfläche „Anmelden“ sichtbar. | BESTANDEN | Direkte Sichtprüfung. Keine Kontodaten eingegeben. |
| Apple-Testkonto mit App Store Connect abgleichen | Vorgegebene Adresse gehört zum deutschen Tester | Adresse stimmt überein. Region DEU, Kaufunterbrechung aus. | BESTANDEN | Keine Aussage zur Anmeldung bei Apple im Simulator. |
| Plus und KI kaufen und wiederherstellen | Beide Angebote erreichbar | Scrappy verlangt zuerst die Anmeldung. | BLOCKIERT | Kein Kaufversuch. KI-Prüfung mit Abo ausstehend. |

## 2026-12-24 00:47 bis 00:48 UTC · Codex · fam-ruy5.12 · Scrappy-Registrierung

- Der iPhone-12-mini-Simulator mit iOS 26.2 zeigte die leere Scrappy-Anmeldung.
- Gleicher Stand wie um 00:02 UTC. Scrappy 1.0 (1), Profil `development-local` laut Vorlauf, Metro auf `4eec5144`.
- Keine lokalen App-Codeänderungen. Separates Update unbekannt. Gehostete Supabase Auth, Dienstversion unbekannt.
- Ich nutzte die vorgegebene Apple-Testadresse für die Registrierung bei Scrappy. Beide Dienste verwalten getrennte Anmeldungen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Konto über den öffentlichen Supabase-Client mit `auth.signUp` registrieren | Neues Scrappy-Konto | Der Dienst meldete ein bestehendes Konto. | BLOCKIERT | HTTP 422, `user_already_exists`. Direkter API-Aufruf wie in [auth/api.ts](../../../../src/features/auth/api.ts). Keine Passwortänderung. |
| Kaufseite und KI-Ablauf erreichen | Angemeldete Sitzung | Die Anmeldung steht aus. | BLOCKIERT | Kein Apple-Kauf, keine Wiederherstellung und kein KI-Aufruf. |

## 2026-12-24 01:18 bis 01:40 UTC · Codex · fam-ruy5.12 · Plus, KI und Wiederherstellung

Scrappy akzeptierte die Anmeldung mit dem bestehenden Testkonto. Apple schloss keinen der beiden Testkäufe ab.

- Lokaler iPhone-12-mini-Simulator, iOS 26.2, Scrappy 1.0 (1). Geräteverwaltung, Agent Device und Device Hub.
- Letzte belegte Installation laut [fam-nh70](fam-nh70.md) mit Profil `development-local` und Commit `ab69e1e0`.
- Metro 8081, Arbeitsstand `4eec5144`, keine lokalen Änderungen am App-Code. Separates Update unbekannt.
- Der Lauf nutzte die öffentlichen Werte aus `.env.prod`. Der Simulator zeigte die Leistungsanzeige und Fehleransicht des Entwicklungsclients.
- Gehostete Supabase, RevenueCat und Apples Sandbox. Dienstversionen unbekannt. Das Testkonto hat einen Haushalt. Keine Live-Zahlung.
- Die iPhone-Prüfung mit Build 155 vom 23.12. bleibt getrennt. Der frühere RevenueCat Test Store liefert keinen Apple-Kaufbeleg.
- Der [frühere Simulatorlauf](fam-ouhz.md) prüfte die Einwilligung am 23.12. mit lokalem Backend. Hier prüfte ich die gehostete Datenbank.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 01:18 bis 01:23. Simulator übernehmen und Scrappy anmelden | Dashboard erscheint | Die vorige Sitzung hielt den Runner. Nach deren Ende misslang die erste Feldeingabe. Die fokussierte Eingabe gelang. | BESTANDEN | Menü und Essensplan sichtbar. Die automatische Anmeldung löste die Sperre von 00:48 UTC. Keine neue Registrierung. |
| 01:23 bis 01:30. Plus-Monatsabo wählen | Apple zeigt die deutsche Testumgebung | Die App zeigte 3,99 US-Dollar monatlich. Apple verlangte eine Anmeldung. XCTest schloss den Dialog mehrfach automatisch. | BLOCKIERT | Das Werkzeug protokollierte die automatische Unterbrechungsbehandlung. Kein Nachweis für Europreise im Simulator. |
| 01:30 bis 01:32. Plus über Device Hub mit geprüftem Testkonto wiederholen | Apple bestätigt den Testkauf | Um 01:32:12 meldete StoreKit eine fehlgeschlagene Sandbox-Anmeldung. RevenueCat meldete einen Abbruch. | BLOCKIERT | AMSErrorDomain 100 mit untergeordnetem Fehler 0. Die Ursache bleibt offen. Video 1. |
| 01:33 bis 01:36. In Einstellungen unter Entwicklung das separate Sandbox-Konto anmelden | Die Testadresse bleibt hinterlegt | Apple zeigte ein optionales Sicherheitsangebot. Ich behielt die bisherigen Einstellungen bei. Danach erschien erneut „Anmelden“. | BLOCKIERT | Nach erneutem Öffnen zeigte der Sandbox-Eintrag keine Adresse. Keine Änderung am allgemeinen Apple-Konto. Video 2. |
| 01:36 bis 01:38. KI-Monatsabo wählen und Apple-Anmeldung absenden | Apple bestätigt den Testkauf | Die App zeigte 7,99 US-Dollar monatlich. Um 01:37:44 scheiterte die Sandbox-Anmeldung erneut. | BLOCKIERT | Gleicher Apple-Fehler wie bei Plus. RevenueCat meldete einen Abbruch. Video 3. |
| 01:38 bis 01:40. Freigaben mit Testkonto lesen | Beide Abos aktiv | RevenueCat listete keine Sandbox-Abos. Supabase meldete beide Haushaltsrechte als inaktiv. | BLOCKIERT | Wiederholte Abfrage desselben Kontos. Kein erfolgreicher Kauf, kein Test von Ablauf und Neukauf. |
| 01:38 bis 01:39. Im Assistenten „Käufe wiederherstellen“ wählen | Apple prüft vorhandene Käufe | Apple verlangte erneut die Anmeldung. Ich brach diesen Dialog ab. Scrappy meldete „Kein aktives KI-Abo gefunden“. | ABGEBROCHEN | Die Meldung belegt keinen erfolgreichen Abgleich mit Apple. Die Entwicklungsansicht zeigte zusätzlich den Abbruch. Video 4. |
| 01:38 bis 01:40. Assistent mit und ohne KI-Zustimmung öffnen | Ohne KI-Abo bleibt der Chat gesperrt | Beide Zustände zeigten die Abo-Auswahl und die Wiederherstellung. | BESTANDEN | [Einwilligung und Grenzen](fam-ruy5.9.md). Keine positive Anbieterantwort. Video 4. |

### Umgang mit Zugangsdaten und Videos

- Vor dem Videostart enthielt das sichtbare Apple-Adressfeld kurz ein Passwort aus der Simulator-Zwischenablage. Ich verwarf den Versuch.
- Die erste Schließaktion löste einen Eingabehinweis aus. Beim erneuten Öffnen war der Feldinhalt noch vorhanden. Ich wählte danach „Abbrechen“.
- Ich entfernte die betroffenen Einzelbilder und überschrieb die Zwischenablage. Die spätere Eingabe nutzte das geprüfte Passwortfeld.
- Zwei lokale Werkzeugprotokolle enthielten Passworttext. Ich entfernte die Treffer. Die Nachprüfung der Textprotokolle dieses Laufs fand keine weiteren Treffer.
- Die Anmeldung bei Scrappy und die ersten Bedienversuche haben keinen Videobeleg. Die vier lokalen Originalvideos beginnen ab 01:30 UTC.
- Die Originale enthalten Kontodaten. Sie bleiben im geschützten Arbeitsordner. Die Übergabefassung verdeckt die Anmeldefelder.
- Lokaler Ordner `.tmp/qa-sandbox-01a2a4ee/`. Originale `sandbox-01.mp4` bis `sandbox-04.mp4`. Keine Aufnahme gehört ins Repository.
- Die lokale Datei `Scrappy-Sandbox-24-12-2026.mp4` enthält vier Kapitel. Die Wiedergabe dauert 09:08 Minuten.
- Kapitel beginnen bei 00:00 für Plus, 02:16 für Einstellungen, 05:29 für KI und 06:45 für den Assistenten.

## 2026-12-24 02:00 bis 02:03 UTC · Codex · fam-ruy5.12 · Ursachenprüfung des Simulatorlaufs

Apple akzeptierte die Anmeldung in AuthKit. Danach scheiterte die Geräteprüfung der Apple-Mediendienste.

- Nachprüfung der drei Versuche von 01:32 bis 01:37 UTC. Kein neuer Kaufversuch.
- iPhone 12 mini, Simulator iOS 26.2, Xcode 27.3. Scrappy 1.0 (1), Entwicklungsversion wie im vorherigen Eintrag.
- Metro auf `4eec5144`, keine lokalen App-Codeänderungen. Separates Update unbekannt. Gehostete Supabase und RevenueCat, Dienstversionen unbekannt.
- Quelle sind die iOS-Systemprotokolle von Einstellungen und App Store. Alle folgenden Zeiten nutzen UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Plus-Kauf prüfen | Apple erlaubt den Testkauf | AuthKit meldete Erfolg um 01:32:10. Die Geräteprüfung scheiterte um 01:32:12. | BLOCKIERT | `AMSAnisetteProvisionTask`, Fehler 5. Video 1. |
| Einstellungen unabhängig von Scrappy prüfen | Das Sandbox-Konto bleibt aktiv | Um 01:35:19 erkannte Apple den Tester. Dieselbe Geräteprüfung scheiterte. | BLOCKIERT | Fehler 5 vor Fehler 0 und 100. Video 2. |
| KI-Kauf prüfen | Apple erlaubt den Testkauf | AuthKit meldete Erfolg um 01:37:43. Um 01:37:44 folgte Fehler 5. | BLOCKIERT | Dieselbe Fehlerfolge. Video 3. |
| Tester, Store und Freigaben erneut lesen | Deutscher Tester und korrekte Produktzuordnung | App Store Connect bestätigte DEU ohne Kaufunterbrechung. RevenueCat ordnete die Monatsprodukte Plus und KI richtig zu. | BESTANDEN | Der Apple-Schlüssel stimmt mit der App überein. Kein aktives Sandbox-Abo. Beide Haushaltsrechte fehlen. KI-Zustimmung aktiv. |

[Apple beschreibt diesen Simulatorfehler](https://developer.apple.com/forums/thread/768966) auch bei abrufbaren Produkten.
[Apple empfiehlt ein echtes Gerät](https://developer.apple.com/forums/thread/833049) für Sandbox-Käufe.
Die Meldung 100 ist ein Folgefehler. Eine Änderung am Scrappy-Passwort löst die Geräteprüfung nicht.

## 2026-12-24 02:03 bis 02:29 UTC · Codex · fam-ruy5.12 · Deutsche Apple-Sandbox auf dem iPhone

Beide monatlichen Testkäufe gelangen auf dem iPhone. Die App zeigte vor dem Kauf andere Preise als Apple.

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Geräteverwaltung, vorhandener signierter XCTest-Runner und direkte Bildschirmaufnahme.
- Installiert laut Geräteverwaltung ist Scrappy 1.0 (155). Profil `production`, Commit `4eec5144` laut [Release-Nachweis](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md).
- Geladenes Update unbekannt. Keine lokalen App-Codeänderungen. Kein neuer App-Build. Gehostete Supabase und deutscher Tester mit eigenem Scrappy-Testhaushalt.
- RevenueCat, Apple Sandbox, `revenuecat-webhook` v46, `revenuecat-entitlement-sync` v18 und `ai-gateway` v143. Alle drei Funktionen waren aktiv.
- Anders als am 23.12. erlaubte der Auftrag jetzt den Testkontowechsel unter „Medien & Käufe“. iCloud blieb unverändert.
- [Apple erläutert den Kontowechsel bei TestFlight](https://developer.apple.com/documentation/storekit/testing-in-app-purchases-with-sandbox).

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 02:03 bis 02:05. Aufnahme vorbereiten | Bildschirm aufzeichnen | Agent Device benötigte eine App-Sitzung. Eine bestehende Sitzung hielt das Gerät. Der automatische Runner-Bau scheiterte am Signierprofil. | BLOCKIERT | Werkzeugproblem vor dem fachlichen Test. Die Geräteverwaltung startete die Aufnahme danach direkt. |
| 02:05 bis 02:10. Bedienung freigeben und anmelden | Das Testkonto öffnet die Übersicht | iOS verlangte den Gerätecode für XCTest. Nach Freigabe und abgebrochener Passwortauswahl gelang die automatische Anmeldung. | BESTANDEN | Aufnahme für die Codeeingabe pausiert. Das System blendete das sichere Feld in der Aufnahme aus. App-Profil mit Testkonto abgeglichen. |
| 02:10 bis 02:18. Nur „Medien & Käufe“ abmelden und deutschen Tester im Entwicklungsteam anmelden | Die Testadresse bleibt hinterlegt | Der persönliche Medienzugang zeigte „Konfigurieren“. Die separate Sandbox-Adresse entsprach dem Tester. | BESTANDEN | Persönliches Passwortfenster geschlossen. Optionales Sicherheitsupgrade übersprungen. Keine Änderung der iCloud-Anmeldung. |
| Beide Monatsangebote mit Apple vergleichen | Währung und Preise stimmen überein | Scrappy zeigte 3,99 und 7,99 US-Dollar. Apple zeigte 4,99 und 8,99 Euro. | FEHLGESCHLAGEN | Beide Dialoge zeigten ausdrücklich den gebührenfreien Test und das richtige Konto. Ursache der App-Anzeige offen. Bead `fam-wgb9`. |
| 02:19:44. Plus monatlich per Seitentaste bestätigen | Nur Plus aktiv | Apple bestätigte den Kauf. Nach Abschluss des Dialogs zeigte Scrappy den Erfolg. Supabase meldete Plus aktiv und KI inaktiv. | BESTANDEN | RevenueCat bestätigte `app_store`, `sandbox`, `DE` und `Plus`. Die erste Abfrage vor Abschluss zeigte noch kein Recht. |
| 02:21:43. KI monatlich per Seitentaste bestätigen | Beide Rechte aktiv | Apple bestätigte den Kauf. Die Ansicht zeigte den Erfolg. Beide Haushaltsrechte waren aktiv. | BESTANDEN | RevenueCat bestätigte beide deutschen Sandbox-Abos. Das KI-Guthaben betrug 100 Credits. Keine Live-Zahlung. |
| 02:24 bis 02:25. In beiden Reitern „Käufe wiederherstellen“ wählen | Die App bestätigt beide Freigaben | Scrappy bestätigte Plus und KI jeweils für den Haushalt. | BESTANDEN | Beide Rechte waren vor der Wiederherstellung aktiv. Keine Neuinstallation. |
| 02:29. Dienste erneut lesen | Status stimmt überein | Beide Sandbox-Abos aktiv und zur Verlängerung vorgesehen. Beide Haushaltsrechte aktiv. | BESTANDEN | Keine Aussage zu späterem Ablauf, Neukauf oder Freigabe für weitere Mitglieder. [Assistent und Guthaben](fam-ruy5.9.md). |

### Lokaler Videonachweis

- Ordner `.tmp/qa-sandbox-01a2a4ee/`. Originale `iphone-155-04.mp4` bis `iphone-155-07.mp4` bleiben geschützt auf dem Testrechner.
- Die Übergabefassung `Scrappy-iPhone-155.mp4` verdeckt Konten, Eingaben und private Ansichten. Die Codefreigabe liegt zwischen den Aufnahmen.
- `Scrappy-Kaeufe-KI-155.mp4` enthält die letzten beiden Kapitelgruppen. Die Videos enthalten keine Serverprotokolle.
- Der persönliche Medienzugang bleibt abgemeldet. Das deutsche Sandbox-Konto und das Scrappy-Testkonto bleiben angemeldet.
- Geprüfte lokale Kopien liegen in `/Volumes/Programme/Scrappy-Testvideos/2026-12-24-Build-155/`.
- Die iPhone-Fassung dauert 23:26 Minuten. Die Fassung ab den Käufen dauert 10:27 Minuten. Der Simulatorfilm dauert 09:08 Minuten.
- Alle drei Dateien ließen sich vollständig dekodieren. Die Kapitelgrenzen sind lückenlos. Die Sichtprüfung der Masken erfolgte stichprobenartig.

## 2026-12-25 08:58 bis 09:00 UTC · Codex · fam-ruy5.12 · Neukauf nach Ablauf

- iPhone 11 Pro Max, iOS 27.0.1, Agent Device. Scrappy 1.0 (155), production, `4eec5144`, aktives Update unbekannt.
- Freigegebenes Scrappy-Testkonto, Apple-Sandbox vorgesehen. Keine lokale Codeübertragung. Gehostete Supabase mit `revenuecat-prices` v3.
- Vorlauf am 24.12. [Ablauf](fam-wgb9.md) und [vier deutsche Preise mit Update](fam-7o32.md). Apple führt alle vier Abos inzwischen unter `WAITING_FOR_REVIEW`.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Haushaltsrechte mit Testkonto lesen | Beide Rechte abgelaufen | Plus und KI inaktiv | BESTANDEN | Reguläre Nutzerabfrage im einzigen sichtbaren Haushalt. |
| Plus öffnen, Preise erneut laden, zur KI wechseln | Vier Europreise | Beide Laufzeiten für beide Gruppen zeigen „Nicht verfügbar“. | FEHLGESCHLAGEN | Gegenprüfung zu [fam-7o32](fam-7o32.md). Siehe `fam-8geed`. |
| Monat und Jahr je Gruppe über die Preisfunktion abfragen | Gültige Beträge in Cent | Beide Abfragen lieferten HTTP 503 mit `prices_unavailable`. | FEHLGESCHLAGEN | Apple meldete separat vier deutsche Preise. Der Server fasst mehrere Fehler zusammen. |
| Nach Ablauf erneut freischalten | Apple-Testdialog und aktive Rechte | Die App bot nur erneutes Laden an. | BLOCKIERT | Kein Kauf, keine Wiederherstellung und keine neue Belastung. |

## 2026-12-25 09:13 bis 09:18 UTC · Codex · fam-ruy5.12 und fam-8geed · Jahreskäufe nach Ablauf

- Echtes iPhone 11 Pro Max, iOS 27.0.1, Agent Device und manuelle Apple-Bestätigung. Scrappy 1.0 (155), production, `4eec5144`.
- Aktives Update unbekannt. Kein lokaler App-Code. Gehostete Supabase mit Preisfunktion v7, Rechteabgleich v19 und Webhook v47.
- Freigegebenes Scrappy-Testkonto und Apple-Sandbox Deutschland. Beide Monatsabos waren vor dem Lauf abgelaufen. Kein Echtgeld.
- Wiederholung nach HTTP 503 um 08:58 UTC. [Ursache und Serveränderung](../../../app-store/SUBSCRIPTIONS.md) betreffen beide Gruppen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach der Serverkorrektur beide Angebote öffnen | Alle vier Preise in Euro | Plus 4,99 und 44,99. KI 8,99 und 74,99. Jahreskauf jeweils verfügbar. | BESTANDEN | Beide Preispaare und vier Einzelabfragen vor Kauf lieferten HTTP 200. |
| Plus jährlich wählen und Apple bestätigen | Plus nach Ablauf erneut aktiv | Kauf um 09:14:25. App meldete Erfolg. Plus aktiv, KI noch inaktiv. | BESTANDEN | RevenueCat meldete `fam_plus_yearly` in der Apple-Sandbox. |
| KI jährlich wählen und Apple bestätigen | KI nach Ablauf erneut aktiv | Kauf um 09:16:09. Nach Apple-Bestätigung meldete Scrappy die Freigabe für den Haushalt. | BESTANDEN | RevenueCat meldete `fam_ai_yearly` in der Apple-Sandbox. |
| Um 09:17:43 beide Rechte vergleichen | Beide Anbieterstände stimmen überein | Testhaushalt und RevenueCat zeigten Plus bis 10:14:25 und KI bis 10:16:09 UTC. | BESTANDEN | Momentaufnahme vor möglicher Verlängerung. Kein weiterer Haushalt geprüft. |

Die Monatskäufe und beide Wiederherstellungen stammen vom 24.12. Siehe oben sowie [Ablauf und Entzug](fam-wgb9.md).
Am 25.12. erfolgte der Neukauf jeweils mit anderer Laufzeit. Dieser Lauf prüfte keine erneute Wiederherstellung der Jahresabos.
