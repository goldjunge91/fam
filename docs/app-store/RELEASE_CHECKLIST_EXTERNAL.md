# Scrappy für iOS veröffentlichen

Apple hat Scrappy 1.0 mit Produktionsbuild 155 zur Prüfung angenommen.
Die Veröffentlichung bleibt manuell.

Stand 24. Dezember 2026, 14:55 UTC · [App Store Connect](https://appstoreconnect.apple.com/apps/6803078545) · `com.goldjunge91.fam1`

[Version 1.0](https://appstoreconnect.apple.com/apps/6803078545/distribution/ios/version/inflight), beide Abo-Gruppen und alle vier Abos stehen auf `WAITING_FOR_REVIEW`.
Apple hat die Version noch nicht genehmigt.

### Einreichung am 24.12.2026

- 14:54:55 UTC · Codex · `fam-mp88`. [PR 391](https://github.com/goldjunge91/fam/pull/391) erreichte `main` mit Commit `8d252de4`.
- Die [CI](https://github.com/goldjunge91/fam/actions/runs/51601995501) und der [TestFlight-Lauf](https://github.com/goldjunge91/fam/actions/runs/51601995670) bestanden. Der Preview-Build blieb getrennt von Build 155.
- Die Projektprüfung für die Produktionsumgebung bestand. Der EAS-Abruf lieferte keinen verwendbaren Metadatenblock.
- Die direkte Prüfung mit Apples Daten bestätigte beide Sprachfassungen, die Anmeldefelder und alle vier Prüfbilder. Die Demoanmeldung gelang.
- 14:55:18 UTC · Apple bestätigte den Versand des [gemeinsamen Entwurfs](#gemeinsamer-prüfentwurf) nach ausdrücklicher Freigabe.
- Die Nachkontrolle bestätigte alle sieben Versionen in der Warteschlange. Die Zuordnungseinträge selbst zeigten weiterhin `READY_FOR_REVIEW`.
- Quellen vom 24.12.2026 sind [Apples Einreichungsablauf](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/) und [die gemeinsame Abo-Einreichung](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/).

## Aktuelle Release-Gates

Am 24.12. bestand Build 155 die deutschen Apple-Testkäufe und die [KI-Prüfung](#ki-prüfung-mit-einem-getrennten-qa-konto).
Die [Preisprüfung vor dem Kauf](../testing/geraetepruefungen/2026-12/fam-wgb9.md) bestand auch [ohne Wochenfrist](../testing/geraetepruefungen/2026-12/fam-rimn.md) auf Build 155.
Seit dem [RevenueCat-Update](../testing/geraetepruefungen/2026-12/fam-7o32.md) bestätigt Build 155 alle vier Europreise ohne manuelle Beträge.

| Gate | Stand am 23.12.2026 | Folge |
| --- | --- | --- |
| App Store Connect | [Release Please](https://github.com/goldjunge91/fam/actions/runs/51392508585) übertrug 1.0 (155). Apple meldet `VALID` und `APP_STORE_ELIGIBLE`. | Zuordnung zu 1.0 bestätigt. Keine Geräteprüfung mit 155 in diesem Lauf. |
| Apple Watch | Apple bestätigt die [Texte und je drei Aufnahmen für DE und EN](APP_STORE_METADATA_DRAFT.md#apple-watch-series-11-46-mm). | [Upload geprüft](#watch-upload-und-freigabestand). [Geräteprotokoll](../testing/geraetepruefungen/2026-12/fam-rvzb.2.2.md). |
| GitHub CI | [Lauf 51388557205](https://github.com/goldjunge91/fam/actions/runs/51388557205) für `4eec5144` bestand einschließlich `Unit-Coverage`. | Beim ersten Versuch fehlte das erste Vorratsereignis nach fünf Sekunden. Beim zweiten Versuch bestanden alle 336 Integrationstests ohne Codeänderung. |
| Simulator | [Lauf 51335817320](https://github.com/goldjunge91/fam/actions/runs/51335817320) lieferte `development-local` 1.0 (1). Nach dem Update gelangen beide Starts bis zur Anmeldung. | [Start mit Altbestand](../testing/geraetepruefungen/2026-12/fam-nh70.md). Die [sechs Fachprüfungen](../testing/geraetepruefungen/2026-12/fam-ouhz.md) betreffen `c43482ad`. |
| Supabase und Gateway | Produktion und `c43482ad` enthalten die Freigabe der Rezeptbilder mit Migration `20261223090042`. | Die Abnahme der Store-Version bleibt offen. |
| Nutzungsregeln und Kontakt | AGB und Support zeigen die Regeln und den Meldeweg laut aktuellem Live-Read. | Die Sichtbarkeit ist bestätigt. Die praktische Betreiberprobe und iOS-Abnahme bleiben offen. |

Codex prüfte die externen Systeme am 23.12.2026. Die Zuordnung von Build 155 erfolgte um 18:22 UTC.

- 07:52 UTC · Erste Prüfung von Apple, EAS, Supabase und GitHub.
- 08:18 UTC · RevenueCat bestätigte vier passende iOS-Produkte. Die Angebote `plus` und `ai` enthalten jeweils zwei Pakete.
- 08:23 UTC · Früherer Stand vor den neuen Builds. Beide Sprachfassungen haben je sechs verarbeitete Bilder.
- Die Prüfungen `bun run check:ios-release` und `bun run check:ios-release:store` bestanden. Sie prüfen keinen installierten Build.

### Lokaler Gegencheck vom 23.12.2026 · Codex · `fam-8utp`

Der Abgleich lädt die nativen Speicher erst bei bestätigtem Rechteverlust. Dieser Zwischenstand enthielt noch die Bildsperre. Die Freigabe unter `fam-ebd5` folgte danach.

- Alle 14 Integrationstests der acht betroffenen Dateien bestanden mit lokalem Supabase.
- Die gezielte Prüfung aller sechs geänderten Produktivdateien erreichte mindestens 70 % je Messwert.
- Bei `use-recipe-catalog.ts` stieg die Abdeckung der Anweisungen von 68,69 % auf 78,03 %. Die Zweigabdeckung stieg von 54,46 % auf 71,48 %.
- Bei `household-recipe-images.ts` stieg die Zweigabdeckung von 57,14 % auf 85,71 %.
- Die lokale Prüfung ersetzt weder den vollständigen GitHub-Lauf noch die Geräteabnahme.

### Rezeptbilder vom 23.12.2026 · 09:04 UTC · Codex · `fam-ebd5`

Produktion erlaubt Haushaltsmitgliedern wieder das Hochladen und Ersetzen von Titelbildern und Schrittbildern. Der lokale App-Code enthält die passenden Bildaktionen.

- Die [Migration](../../supabase/migrations/20261223090042_declarative_sync.sql) und die Rechteprüfung auf Produktion bestanden. Der Probelauf meldete keine offene Migration.
- Lokal bestanden 87 App-Tests und 159 Datenbanktests. Alle fünf geänderten Rezeptmodule erreichten mindestens 70 % je Messwert.
- Die Zweigabdeckung beträgt jetzt 71,12 % im Rezeptkatalog und 83,33 % bei Haushaltsbildern.
- Ein [Integrationstest](../../src/features/recipes/data/household-recipe-images.integration.test.ts) nutzte zwei Konten mit lokalem Supabase. Nach der Haushaltssperre scheiterten neue Abrufe, Uploads und Ersetzungen mit derselben Sitzung.
- Der Test prüfte direkte Speicherzugriffe. Bereits ausgestellte Bildlinks und lokale Kopien brauchen eine gesonderte Prüfung.

## Korrekturen nach TestFlight 154

Die [Gerätebefunde](../testing/geraetepruefungen/2026-12/fam-ouhz.md) betreffen den früheren Simulatorstand.
Die folgenden Änderungen haben automatische Tests, bisher keine erneute Geräteabnahme.

- `fam-xevd` aktualisiert die aktive Haushaltsliste bei Rechteverlust. Die Rezeptansicht blendet fremde oder nicht verfügbare Daten aus.
- `fam-17d5` lädt private Rezeptbilder über die angemeldete Sitzung. Alte Links können bis zum Ablauf funktionieren.
- `fam-j587` prüft Produkt, Rezept und Chat vor dem Speichern oder Senden. Betroffene Eingaben bleiben bearbeitbar.
- `fam-gfic` beschreibt auf Deutsch und Englisch die verschlüsselte Sitzung und den getrennt geschützten Schlüssel.

## Vor der manuellen Veröffentlichung

1. Prüfe den Zugang zu Plus und KI über Apples Testkauf. Die Anmeldung funktioniert, beide Abos sind im Demohaushalt inaktiv.
2. Prüfe Apples Rückmeldung. Veröffentliche nach Genehmigung erst mit gesonderter Freigabe.

### Interne Abnahme

- Prüfe den Start mit Altbestand auf einem iPhone. Der Simulatorlauf zu `fam-nh70` bestand.
- Prüfe die vier Korrekturen und gleiche die Datenschutzangaben mit den tatsächlich aktiven Diensten ab.
- Prüfe den [automatischen Preisabruf](SUBSCRIPTIONS.md) mit allen vier Apple-Produkten. Beachte den [Verteilungsstand](../testing/geraetepruefungen/2026-12/fam-7o32.md).

Diese Nachweise dienen der Qualitätssicherung. Apple fordert dafür keine eigenen Geräteprotokolle als Store-Felder.

```mermaid
flowchart LR
    A[Projektprüfungen] --> B[Store-Build 1.0]
    B --> C[Watch-Bilder und Beschreibung bestätigt]
    B --> D[Abos und KI]
    C --> E[Gemeinsamer Prüfentwurf vollständig]
    D --> E
    E --> H[Zur Prüfung eingereicht]
    H --> F[Apple-Prüfung]
    F --> G[Manuelle Freigabe]
```

## Simulatorergebnisse für c43482ad

Das [Simulatorprotokoll vom 23. Dezember](../testing/geraetepruefungen/2026-12/fam-ouhz.md) umfasst sechs Bereiche. Die Ergebnisse stammen aus dem Entwicklungsprofil mit lokaler Supabase.

| Bereich | Ergebnis und Grenze |
|---|---|
| Plus und KI | Testkäufe erkannt. KI-Freigabe und Wiederherstellung erfolgreich. Plus-Freigabe lokal offen. Keine Apple-Sandbox. |
| KI-Einwilligung | Ablehnung, Zustimmung und Widerruf bestätigt. Dem lokalen Gateway fehlte ein Anbieter für die positive Antwort. |
| Rezeptbilder | Titelbild und Schrittbild ersetzt, erneut geöffnet und mit zwei Konten abgerufen. |
| Meldungen | Sechs Ziele korrekt. Lokale Antwort und Produktentfernung bestätigt. Drei gesperrte Texte erzeugten unzureichende Rückmeldungen (fam-j587). |
| Haushaltssperre | Direkte Zugriffe und Einladungen gesperrt. Foto und Titel blieben in der laufenden App sichtbar (fam-xevd). Alte Links blieben abrufbar (fam-17d5). |
| Datenschutz | Support und Erklärung erreichbar. Speicherbeschreibung ungenau (fam-gfic). Der Abgleich des tatsächlichen Store-Datenverkehrs fehlt. |

Die [Wiederholung mit Remote-Datenbank](../testing/geraetepruefungen/2026-12/fam-nh70.md) bestätigte den Startfehler auf dem ursprünglichen Simulator am 23. Dezember um 11:45 UTC.
OrbStack war gestoppt. Die App meldete beim Wiederherstellen der Sitzung `CryptoKitError 3`.
Der zweite Simulator startete zuvor mit frischen Daten und abweichender Konfiguration.
Für TestFlight 153 liegt daraus kein Fehlernachweis vor. Dieser Build enthält die lokale Reparatur noch nicht.
Am 23. Dezember erreichte derselbe Simulator mit der Reparatur zweimal die Anmeldung. Der zweite Lauf endete um 11:58 UTC.
Datenbank, lokaler Kontospeicher und Sitzungsdateien blieben bytegleich. Die Prüfung endete vor der Anmeldung mit dem ursprünglichen Konto.

## Start nach dem Update auf `ab69e1e0`

Am 23. Dezember 2026 ersetzte das neue GitHub-Paket die App auf dem ursprünglichen iPhone-12-mini-Simulator.
Alle 139 erfassten Dateien blieben bei der Installation bytegleich.

- Um 13:22 und 13:23 UTC gelang der Start bis zur Anmeldung. OrbStack blieb aus.
- Nach beiden Starts waren alle 139 Pfade vorhanden. Alle acht geprüften Dateien für Konto, Datenbank und Sitzung blieben bytegleich.
- Der [Prüfbericht](../testing/geraetepruefungen/2026-12/fam-nh70.md) trennt Dateivergleich, Kontozugriff und TestFlight. Die Anmeldung mit dem ursprünglichen Konto bleibt ungeprüft.

### 23. Dezember 2026, 13:40:22 UTC · Codex · fam-rvzb.2 · TestFlight 154

- Methode und Stand. GitHub Actions, Prüfung der exportierten IPA und Lesezugriff auf App Store Connect. Keine TestFlight-Geräteprüfung.
- Profil `preview-testflight`, Commit `ab69e1e07e03d9b3f5f19d7540f162c94a20ac9c`. Der Simulator nutzte denselben Commit mit eigenem Profil.
- Der [vorige TestFlight-Lauf](https://github.com/goldjunge91/fam/actions/runs/51300839269) lieferte Build 153 ohne die Startreparatur.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abschluss und Upload prüfen | Erfolgreicher Upload | EAS erhöhte von 153 auf 154 und bestätigte die Übermittlung um 13:35:38 UTC. | BESTANDEN | [GitHub-Protokoll](https://github.com/goldjunge91/fam/actions/runs/51335812232/job/158594304189). |
| Xcode-Warnung zu abweichender Buildnummer prüfen | Einheitliche Versionen im exportierten Paket | Xcode warnte vor 1 statt 154. Haupt-App, Watch-App und Widget tragen in der IPA jeweils 1.0 (154). | BESTANDEN | SHA-256 des GitHub-Archivs `17666463906` geprüft. Versionsfelder der drei Info.plist-Dateien verglichen. |
| Apple-Verarbeitung prüfen | Build 154 gültig | Um 13:36 UTC war erst 153 sichtbar. Apple nennt 13:37:04 UTC als Uploadzeit. Um 13:40:22 UTC war 154 gültig und nicht abgelaufen. | BESTANDEN | App Store Connect meldet `VALID`. Keine Änderung an der Store-Zuordnung. |

### 23. Dezember 2026, 18:02:35 UTC · Codex · fam-fxak und fam-rvzb.2 · Produktion 155

- Methode und Stand. GitHub Actions, Prüfung des exportierten iOS-Pakets und Lesezugriff auf App Store Connect. Keine Geräteprüfung.
- Profil `production`, Commit `4eec514438280158c92c074434158d02d77de2f1`, Version 1.0 (155), iOS ab 17.0, SDK 27.1.
- [GitHub-Protokoll](https://github.com/goldjunge91/fam/actions/runs/51392508585/job/158790687467) und [EAS-Upload](https://expo.dev/accounts/goldjunge91/projects/fam/submissions/46852b7c-015f-4c50-b755-1a3d2d64aada).

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| CI und Plattformauswahl prüfen | Erfolgreiche CI, nur iOS | Der Workflow prüfte den Commit und übersprang Android. | BESTANDEN | Direkter Build von `main` ohne neuen GitHub-Release. |
| Paket und Versionsfelder prüfen | Einheitliche Versionen | Xcode warnte vor 1 statt 155. Die exportierte Haupt-App, Watch-App und das Widget tragen jeweils 1.0 (155). | BESTANDEN | SHA-256 des GitHub-Archivs `17689938553` geprüft. |
| Konfiguration abgleichen | Produktionsdienste | Update-Kanal und Push-Profil nutzen `production`. Supabase-Projekt und RevenueCat-Schlüssel stimmen mit der iOS-Produktion überein. | BESTANDEN | Statischer Abgleich. Keine Kauftransaktion. |
| Übertragung prüfen | Apple bestätigt Eingang | Apple nennt 17:57:36 UTC als Uploadzeit. EAS bestätigte den Upload um 17:57:41 UTC. | BESTANDEN | Um 18:02:35 UTC meldete Apple `PROCESSING` ohne Fehler oder Warnungen. Die Bestätigung `VALID` stand noch aus. |

### 23. Dezember 2026, 18:22 bis 18:27 UTC · Codex · fam-rvzb.2 · Store-Zuordnung und Prüfung

- Marco beauftragte die Zuordnung von Build 155 zur iOS-Version 1.0. Keine Einreichung, Preisänderung oder Veröffentlichung.
- App Store Connect API, EAS-Konfiguration und Demoanmeldung am gehosteten Supabase-Projekt. Keine Geräteprüfung.
- Produktionsprofil, Commit `4eec5144`, gleiche Paketprüfung wie im vorherigen Abschnitt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Verarbeitung um 18:21:32 UTC lesen | Gültiger Store-Build | Apple meldet `COMPLETE` ohne Warnung und `VALID`. | BESTANDEN | `APP_STORE_ELIGIBLE`, interne TestFlight-Tests verfügbar. |
| Build zuordnen und zurücklesen | Version 1.0 enthält 155 | Vorher leer. Apple bestätigte die Änderung mit HTTP 204. Beide Lesewege zeigten um 18:22:25 UTC Build 155. | BESTANDEN | `PREPARE_FOR_SUBMISSION`, `MANUAL`. Keine Prüfentwürfe. |
| Produktionskonfiguration und Store-Texte prüfen | Beide Sprachen und Links vorhanden | Beide Projektprüfungen bestanden. Jede Sprache enthält sechs verarbeitete iPhone-Bilder. | BESTANDEN | Beide Beschreibungen enthalten AGB und Datenschutz. Nur Deutschland ist freigeschaltet, Grundpreis 0,00 EUR. |
| Watch-Informationen prüfen | Beschreibung und Bilder vorhanden | Um 18:25:40 UTC enthielten beide Fassungen nur `APP_IPHONE_67`. Keine Beschreibung erwähnt die Watch. | FEHLGESCHLAGEN | Apple meldet für App und Watch jeweils Icons mit 1024 × 1024 Pixeln. |
| Abos, deutsche Preise und Prüfaufnahmen lesen | Vier vorbereitete Produkte | Plus 4,99 / 44,99 EUR. AI 8,99 / 74,99 EUR. Jeweils Monat / Jahr. | BESTANDEN | Alle vier `READY_TO_SUBMIT`, jeweils zwei Sprachen und Prüfbild, Deutschland verfügbar. Kein Kauf. |
| Hinterlegte Anmeldedaten abgleichen und Demoanmeldung prüfen | Anmelden und Beispielhaushalt öffnen | Zugang stimmt überein. Anmeldung, drei Einkaufspositionen und zwei Vorratspositionen bestätigt. | BESTANDEN | Kein aktives Plus- oder KI-Abo. Keine aktive KI-Zustimmung. Sitzung anschließend lokal abgemeldet. |

Um 18:27:11 UTC lieferte Apple für Build 155 keine eingereichten TestFlight-Absturzberichte. Das belegt keine Absturzfreiheit.

Die [Watch-App](../../targets/watch/content.swift) unterstützt die Marktauswahl und das Abhaken der Einkaufsliste.
[Apple verlangt Watch-Aufnahmen und Funktionsangaben](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-watchos-app-information).

### 23. Dezember 2026, 18:29 bis 18:39 UTC · Codex · fam-rvzb.2.2 · Watch-Medien

- Die EAS-Abfrage bestätigte die Zuordnung von Build 155 zu Version 1.0 erneut.
- Beide lokalen Beschreibungen entsprechen den Apple-Texten mit je einem zusätzlichen Watch-Abschnitt.
- Die deutsche Fassung umfasst 1.481 Zeichen. Die englische Fassung umfasst 1.293 Zeichen und nennt die deutsche Bedienung.
- Der [Simulatorlauf](../testing/geraetepruefungen/2026-12/fam-rvzb.2.2.md) lieferte sechs PNG-Dateien mit 416 × 496 Pixeln ohne Alphakanal.
- Die Marktauswahl stammt aus dem GitHub-Simulatorbuild. Für Liste und Fortschritt setzte eine lokale Testkopie den Startzustand.
- Codex änderte keine Apple-Daten und startete keine Einreichung.
[Die Bildgröße muss über die Sprachfassungen hinweg gleich bleiben](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).
[Erste Abos und Gruppen gehören in den gemeinsamen Entwurf](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/).
[Apple verlangt vollständigen Prüfzugang](https://developer.apple.com/app-store/review/guidelines/).
Abruf aller vier Quellen am 23.12.2026.

### Watch-Upload und Freigabestand

23.12.2026, 20:06 bis 20:08 UTC · Codex · `fam-rvzb.2.2` und `fam-rvzb.2`.
Codex nutzte die EAS-Anmeldung und die App Store Connect API für Scrappy 1.0 (155), Profil `production`, Commit `4eec5144`.
Dieser Lauf prüfte Serverdaten. Es gab keinen Gerätetest, Kauf oder Versand an App Review.

| Prüfung | Ergebnis | Beleg und Grenzen |
|---|---|---|
| Beschreibung und Watch-Galerie für de-DE | BESTANDEN | 1.481 Zeichen. Liste, Fortschritt und Marktauswahl vollständig verarbeitet. |
| Beschreibung und Watch-Galerie für en-US | BESTANDEN | 1.293 Zeichen. Gleiche Motive und Reihenfolge. Die Bedienelemente bleiben deutsch. |
| Abgleich ab 20:06:59 UTC | BESTANDEN | Beide Texte stimmen exakt. Apple bestätigt sechs Prüfsummen, 416 × 496 Pixel und jeweils `COMPLETE` ohne Fehler. |
| iPhone-Galerien schützen | BESTANDEN | Reihenfolge, Kennungen und Prüfsummen der sechs Bilder je Sprache blieben gleich. |
| Metadaten und Links | BESTANDEN | `bun run check:ios-release:store` bestand. Startseite, Support, Datenschutz und AGB antworteten mit HTTP 200. |
| Store-Zuordnung | BESTANDEN | 155 ist gültig und zugeordnet. Apple meldet App- und Watch-Icons mit 1024 × 1024 Pixeln. Nur Deutschland, Grundpreis 0 €. |
| Prüfanmeldung | BESTANDEN | Die Zugangsdaten bei Apple stimmen mit dem Anmeldungstest überein. Der Demohaushalt enthält drei Einkaufsartikel und zwei Vorräte. |
| Kostenpflichtiger Zugang | Offen | Plus und KI sind inaktiv. Die Prüfhinweise erklären den Kauf. Ein erfolgreicher Testkauf mit 155 ist nicht belegt. |
| Erste Abos | Vorbereitet | Vier Produkte mit Prüfabbildungen und je zwei Sprachen stehen auf `READY_TO_SUBMIT`. Beide Gruppen stehen zur Einreichung bereit. |
| Einreichung | Offen | Keine Entwürfe. Apple meldet `PREPARE_FOR_SUBMISSION` und manuelle Veröffentlichung. Die abschließende Apple-Prüfung steht aus. |

Apple lehnte einzelne Abfrageparameter für Icons und Abo-Länder mit HTTP 400 ab.
Getrennte Abrufe bestätigten beide Icons und ausschließlich Deutschland für alle vier Abos.
Die Altersvorgabe steht in beiden Feldern auf 16+. Das Feld `appStoreAgeRating` liefert separat `SEVENTEEN_PLUS`.
Codex änderte keine Altersangaben.

### Gemeinsamer Prüfentwurf

23.12.2026, 20:12:42 bis 20:13:47 UTC · Codex · `fam-rvzb.2` · EAS-Anmeldung und App Store Connect API.
Marco beauftragte die Vorbereitung und schloss die Einreichung ausdrücklich aus.

- Vorher gab es keinen Entwurf. Codex erstellte genau einen iOS-Entwurf mit der Kennung `a471ac96-1353-4133-a540-ca7b46b2622c`.
- App Store Connect akzeptierte Scrappy 1.0 mit Build 155, Profil `production`, Commit `4eec5144`.
- Die Gruppen `ai` und `plus` enthalten jeweils das Monatsabo und das Jahresabo.
- Die vier Produkte heißen `fam_ai_monthly`, `fam_ai_yearly`, `fam_plus_monthly` und `fam_plus_yearly`.
- Ein zweiter Abruf bestätigte sieben Einträge mit `READY_FOR_REVIEW`. Apple meldete beim Hinzufügen keine Fehler.
- Der Entwurf meldet `submittedDate: null`. Die Veröffentlichung bleibt manuell. Keine Geräteprüfung oder Einreichung in diesem Lauf.
- [Apple trennt Vorbereitung und Versand](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/). Prüfungen beim Versand und die fachliche Prüfung stehen aus.

### Abo-Prüfbilder vom 24.12.2026

Codex ersetzte mit Marcos Freigabe die vier Abo-Prüfbilder durch [Euro-Aufnahmen von Build 155](SUBSCRIPTIONS.md).
Am 24.12. um 03:42 UTC bestätigte Apple alle vier Prüfsummen und den Status `COMPLETE`.

- Apple sperrte die direkte Änderung im Entwurf. Codex löste jeweils nur eine Abo-Version und fügte sie danach wieder hinzu.
- Alle sieben ursprünglichen Versionen stehen auf `READY_FOR_REVIEW`. `submittedDate` bleibt leer.
- Der Wechsel betraf ausschließlich die internen Abo-Prüfbilder. Keine App-Einreichung und keine Änderung der Kaufpreise.

### Prüfzugang für Apple

23.12.2026, 21:05 bis 21:07 UTC · Codex · `fam-rvzb.2` · Scrappy 1.0 (155), `production`, `4eec5144`.
Codex prüfte die Serverdaten und die Projekteinstellungen. Dieser Lauf umfasste keinen Gerätetest und keinen Kauf.

- Die Anmeldung am gehosteten Dienst gelang. Der Demohaushalt enthält drei Einkaufsartikel und zwei Vorräte.
- Plus und KI sind inaktiv. Das Konto hat keine aktive KI-Einwilligung.
- Die Kundensuche bei RevenueCat lieferte keinen Treffer zur Benutzer-ID. Die Projekteinstellung entscheidet über den Testzugang.
- Das [RevenueCat-Dashboard](https://app.revenuecat.com/projects/ca17095c/settings) zeigte unter „Sandbox testing access“ den Wert `Anybody`.
- Damit umfasst die bestehende Freigabe das Prüfkonto. Codex änderte keine RevenueCat-Einstellung und gewährte keine Abos.
- Das Projekt sieht vor der Veröffentlichung eine [Beschränkung auf bekannte Tester](../revenuecat/revenuecat-webhook.md) vor. Der aktuelle Modus erlaubt alle Testkonten.
- Bei einem Wechsel müssen die Freigaben das Apple-Prüfkonto und alle weiterhin benötigten Testkonten einschließen.
- Apple speicherte um 21:06:39 UTC die [englischen Prüfhinweise](../architecture/PRIVACY_LABELS.md#prüfhinweise-für-apple) zum deutschen Store, beiden Testkäufen und der KI-Einwilligung.
- Der Vergleich bestätigte den vollständigen Text und unveränderte Kontakt- und Anmeldefelder. Alle sieben Einträge blieben auf `READY_FOR_REVIEW`.
- Kein Versand an App Review. Der praktische Nachweis für beide Käufe mit Build 155 steht weiterhin aus.

### 23. Dezember 2026 · Build 155 auf dem iPhone

Scrappy 1.0 (155) startete auf dem iPhone 11 Pro Max mit iOS 27.0.1.
Das persönliche Konto zeigte bereits Plus und KI als aktiv.

- App Store Connect bestätigte einen deutschen Sandbox-Tester. Das Scrappy-Prüfkonto nutzt eine andere Adresse.
- Um 21:50 UTC verhinderte die Gerätesperre den Abgleich mit dem aktiven Apple-Konto.
- Gegen 21:54 UTC gelang die separate Anmeldung am gehosteten Dienst. Im Demohaushalt waren beide Abos inaktiv.
- RevenueCat fand weiterhin keinen Kunden zur Benutzer-ID des Prüfkontos. Diese Serverabfragen belegen keine Anmeldung am iPhone.
- Nach dem Entsperren erreichte Luna die Entwickleransicht. Die Aufnahme bestätigte das angemeldete Apple-Konto nicht.
- Um 21:56 UTC endete die Prüfung am echten iPhone vor dem Kauf. Der Auftrag wechselte zum Simulator.
- Beide Erstkäufe blieben offen. Das [Geräteprotokoll](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md) enthält die einzelnen Versuche.

### 24. Dezember 2026 · Apple-Sandbox im Simulator

Die Anmeldung bei Scrappy gelang. Apple schloss weder den Plus-Kauf noch den KI-Kauf ab.

- Der iPhone-12-mini-Simulator nutzte iOS 26.2 und Scrappy 1.0 (1) mit Metro auf `4eec5144`.
- Beide Monatsangebote zeigten US-Dollar. Die [Apple-Anmeldung](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md) scheiterte mit `AMSErrorDomain 100`.
- RevenueCat zeigte keine Sandbox-Abos. Dem Testhaushalt fehlten beide Freigaben. Der Wiederherstellungsversuch endete am Apple-Dialog.
- [Widerruf und erneute Zustimmung](../testing/geraetepruefungen/2026-12/fam-ruy5.9.md) gelangen mit gehosteter Supabase. Der Assistent zeigte die Abo-Sperre.
- Diese Simulatorprüfung lieferte keinen Kaufbeleg. Der folgende iPhone-Lauf ergänzt die fehlenden Nachweise.

### 24. Dezember 2026 · Build 155 auf dem iPhone mit deutschem Tester

Beide gebührenfreien Monatskäufe und beide Wiederherstellungen gelangen am iPhone 11 Pro Max mit iOS 27.0.1.
Der Assistent prüfte die Einwilligung auch nach einem Widerruf aus einer zweiten Sitzung.

- [Kaufprotokoll](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md) vom 24.12., 02:03 bis 02:29 UTC. RevenueCat bestätigte zweimal die deutsche Apple-Sandbox.
- Der Haushalt erhielt zuerst Plus und danach auch KI. Die App bestätigte beide Wiederherstellungen einzeln.
- Beim Erstkauf zeigte Scrappy monatlich 3,99 und 7,99 US-Dollar. Apple zeigte 4,99 und 8,99 Euro.
- Um 03:33 UTC stimmten die Monatsbeträge nach der OTA-Korrektur überein. Beide Jahrespreise entsprachen dem deutschen Apple-Katalog.
- [KI-Protokoll](../testing/geraetepruefungen/2026-12/fam-ruy5.9.md) mit Gateway v143. Vier Anfragen an Groq verbrauchten vier Credits. Die Ablehnung verbrauchte keinen Credit.
- Das getrennte Testkonto belegt den Ablauf auf Build 155. Der Demohaushalt für App Review bleibt separat zu prüfen.

## Gerätequellen

Die [Quellenübersicht](../testing/geraetepruefungen/README.md) und das [vollständige Verzeichnis](../testing/geraetepruefungen/VERZEICHNIS.md) führen die historischen Prüfungen mit Grenzen.

- [Physische iPhone-Prüfung von Plus und KI](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md): Build 151 zeigte US-Dollar. Das belegt keine deutsche Storefront. Ein späterer Restore stellte vorhandene Plus- und KI-Berechtigungen wieder her. Es gab keinen Erstkauf oder neue Transaktion.
- [Einwilligung und sichtbare Beschriftung](../testing/geraetepruefungen/2026-12/fam-z6xs.md), [Beschriftungskorrektur](../testing/geraetepruefungen/2026-12/fam-h4vw.md) und [KI-Datenschutzhinweis](../testing/geraetepruefungen/2026-12/fam-87kd.md): lokale Einwilligungs- und Linkabläufe bestanden. Sie belegen keinen Store-Build oder Produktionszustand.
- [Direktlink zum KI-Angebot](../testing/geraetepruefungen/2026-12/fam-530o.md): der spätere iPhone-17-Pro-Max-Simulatorstand bestand. Er ist kein physischer Store-Build.
- [Gemeinsame iOS-Abnahme](../testing/geraetepruefungen/2026-12/fam-omom.md): mehrere Einkaufs-, Vorrats-, Rezept- und Bonabläufe bestanden auf iPhone 12 mini unter `b69f5e33`. Der Gerätetyp ist nicht belegt. Das ist kein aktueller 1.0-Build.
- [Offenes Guideline-1.2-Gate](../testing/geraetepruefungen/2026-12/fam-rvzb.2.1.md): aktuelle iOS-Abnahme fehlt.
- [Offline-Abgleich mit zwei Geräten](../testing/geraetepruefungen/2026-10/fam-uip7.md), [Bonbild löschen](../testing/geraetepruefungen/2026-09/fam-qgxy.1.md) und [90 Sekunden Flugmodus](../testing/geraetepruefungen/2026-09/fam-3bzj.2.md): historische lokale Belege. Beim Flugmodus-Lauf wichen die Positionssummen vom Bonbetrag ab.
- [Abmelden und Relaunch](../testing/geraetepruefungen/2026-09/fam-uqat.12.md) sowie [12/12 Planungsflächen](../testing/geraetepruefungen/2026-10/fam-arl3.md): ältere Funktionsprüfungen, keine aktuelle Store-Abnahme.
- Weitere historische Ansichten: [Tastenzustände](../testing/geraetepruefungen/2026-10/fam-epoa.md), [Vorratssuche](../testing/geraetepruefungen/2026-10/fam-sp58.md), [fam-ho6e](../testing/geraetepruefungen/2026-10/fam-ho6e.md) und [Bonablauf](../testing/geraetepruefungen/2026-10/fam-3bzj.3.md). Die jeweiligen Protokolle enthalten genaue Grenzen.
- [Gateway v134](../testing/geraetepruefungen/2026-12/fam-lt99.md) bestätigt frühere erfolgreiche Groq-Aufrufe. Der kombinierte Ablauf mit Einwilligung und aktivem Abo auf v143 bleibt offen.

- [Zwei aktive Offline-Installationen](../testing/geraetepruefungen/2026-12/fam-3ukk.md) bestanden H5 und E3a am 19. Dezember. VoiceOver auf einem physischen iPhone bleibt gesondert offen.
- [Passwortwiederherstellung](../testing/geraetepruefungen/2026-11/fam-x7rc.md) gelang am echten iPhone mit Code und direktem App-Link.

Die alten Prüfungen bleiben für ihre beschriebenen Schritte gültig. Der neue Rechteentzug betrifft den lokalen Datenbestand und die Synchronisierung.
Prüfe dort gezielt Rechteverlust, Offline-Zugriff und erneute Verbindung. Wiederhole die übrigen Fälle nur bei konkreten Änderungen.

## Geprüfter Stand

| Bereich | Ergebnis | Nachweis |
| --- | --- | --- |
| Website | Erreichbar | [Startseite](https://scrappy.tozzi-test.de/), [Datenschutz](https://scrappy.tozzi-test.de/datenschutz#ki), [AGB](https://scrappy.tozzi-test.de/agb), [Support](https://scrappy.tozzi-test.de/support) und [Impressum](https://scrappy.tozzi-test.de/impressum) antworten mit HTTP 200. Ein Cache-freier Abruf bestätigt Groq als einzigen genannten KI-Anbieter. |
| Betreiber | Hinterlegt | Cloudflare stellt die Betreiberangaben bereit. Seiten mit Anschrift senden `noindex`. |
| Produktionskonfiguration | Geprüft | Beide `check:ios-release`-Prüfungen bestanden. EAS Production zeigte die richtige Remote-Supabase-URL, gültige öffentliche Schlüsseltypen sowie Anzeigen und Entwicklertools aus. `FAM_HARNESS_UI=0` und `FAM_UPDATE_CHANNEL=production` gelten im Profil. Diese Prüfungen erzeugen keinen Build. `package.json` und `bun.lock` stimmen bei 104 Laufzeit- und 41 Entwicklungsabhängigkeiten überein. `bun install --ignore-scripts --frozen-lockfile` bestand ohne Lifecycle-Skripte. Zod, Sharp und weitere vorhandene Pakete erhielten nur Updates innerhalb bestehender Bereiche. Es kam kein neues natives Modul hinzu. Der read-only OSV-Abgleich steht unten. |
| Datenbank | Aktiv | Migration `20261221025317` in Produktion. Zeilenschutz für `ai_consents` aktiv. Der Rechtecheck besteht. |
| KI-Gateway | Aktiv | Version 143 mit `verify_jwt=true`. Der Remote-Quellstand wurde gegen den Stand auf `main` geprüft. |
| App-Name | Gespeichert | Scrappy auf Deutsch und Scrappy Pantry & Meals in der englischen Store-Lokalisierung. Die en-US-Lokalisierung bedeutet keine USA-Verfügbarkeit. |
| Abos | Bereit zur Einreichung | Apple zeigte zuletzt vier iOS-Produkte auf „Bereit zur Einreichung“. Der heutige RevenueCat-Read zeigt aktive `Plus`- und `AI`-Entitlements. `fam_plus_monthly` und `fam_plus_yearly` liefern `Plus`; `fam_ai_monthly` und `fam_ai_yearly` liefern `AI`. Die App wählt beide Angebote nach Entitlement. `Plus` ist das Standardangebot; `AI` bleibt ein aktives, getrenntes Angebot. |
| Drittinhalte | Bestätigt | Der Betreiber bestätigt die [Rechte](CONTENT_RIGHTS.md). Apple hat die Erklärung gespeichert. Die USA sind für den aktuellen Rollout nicht verfügbar. |
| Grundpreis | Kostenlos | Deutschland 0,00 EUR. Die USA sind für den deutschen Start nicht verfügbar. |
| Verfügbarkeit | DE-only | Der heutige ASC-Read zeigt Deutschland verfügbar, USA nicht verfügbar. Vorbestellungen und automatische Erweiterung sind aus. |
| Werbung | Deaktiviert | Der EAS-Read meldet Ads aus. `getAdsEnabled()` verlangt zusätzlich `__DEV__`; Produktionscode startet daher keine Anzeigen. Die Consent- und ATT-Abfrage startet nur nach aktivierten Anzeigen. |
| Entwicklerwerkzeuge und Logs | Deaktiviert | EAS meldet `EXPO_PUBLIC_DEV_TOOLS=false`. `env.devTools` und `debug-log.ts` verlangen zusätzlich `__DEV__`. Der Production-Channel schaltet den Tracking-Permission-Text in `app.config.ts` aus. Der env-only-Check beweist keine Eigenschaften eines gebauten Archivs. |
| Anzeigenanbieter | Hinterlegt | [app-ads.txt](https://scrappy.tozzi-test.de/app-ads.txt) enthält die Google-Publisher-ID. Die App fordert keine Anzeigen an. |
| Prüfkontakt | Vollständig | Name, E-Mail und Telefonnummer in den internen Apple-Feldern geprüft. |
| Icon | Geprüft | Die PNG-Quelle enthält Transparenz. Das bereits erzeugte iOS-Icon hat 1024 × 1024 Pixel ohne Alphakanal. |
| Datenschutz | Veröffentlicht | Apple bestätigt die Veröffentlichung mit 17 Datentypen. „Advertising Data“ bleibt nicht erhoben; Tracking ist aus. Crash Data, Performance Data, Other Diagnostic Data, Device ID und Search History sind als verknüpft markiert. Search History ist für Diagnose der App-Funktionalität verknüpft und wird nicht für Tracking verwendet. Produktsuche sendet `q` an Open Food Facts; das Sentry-iOS-SDK kann `q` unredigiert in HTTP-Breadcrumbs übernehmen. Die Datenschutzerklärung wurde isoliert aktualisiert und per GET geprüft. |
| Store-Texte | Gespeichert | [Deutsch und Englisch](APP_STORE_METADATA_DRAFT.md) mit je sechs iPhone-Bildern und drei Watch-Bildern. Beide Beschreibungen enthalten die Watch-Funktionen. |
| Prüfkonto | Anmeldung bestätigt | Der Demohaushalt ist erreichbar. Der Zugriff auf Plus und KI über Apples Kaufablauf bleibt ungeprüft. |
| Prüfhinweise | Gespeichert | [Anmeldung, deutscher Store, Plus, KI, Widerruf, Wiederherstellung und Kontolöschung](../architecture/PRIVACY_LABELS.md#prüfhinweise-für-apple). |
| App-Version | Aktueller Upload | Apple führt 1.0 (155) als gültig und zugeordnet. [Build 151](https://github.com/goldjunge91/fam/actions/runs/50687039954) belegt nur den früheren Stand 0.0.6. |
| Verträge und Händlerstatus | Live geprüft | Die ASC-Geschäftsansicht zeigt kostenlose und kostenpflichtige Verträge sowie Bank- und Steuerstatus als aktiv. Die DSA-Zeile zeigt „Aktiv“ für 27 EU-Länder/Regionen, zuletzt aktualisiert am 19. Aug. 2026. Keine Erklärungsdaten wurden geöffnet oder geändert. |
| Apple Sandbox | DEU | Ein vorhandener Sandbox-Testender ist Deutschland zugeordnet. Das belegt keine tatsächliche Storefront in der App. Es gab keinen neuen Kauf. |

### KI-Prüfung mit einem getrennten QA-Konto

Dem Prüfkonto fehlen aktuell das KI-Abo und die Zustimmung. Ein Apple-Sandbox-Tester ersetzt keinen Supabase-App-Login und keine KI-Einwilligung.

1. Melde dich mit einem getrennten, autorisierten QA-App-Konto an.
2. Nutze eine App-Version mit dem aktuellen Einwilligungsbildschirm.
3. Erteile im App-Dialog die echte Zustimmung zur KI-Verarbeitung.
4. Aktiviere ein gültiges `AI`-Entitlement über den DE-TestFlight-Sandbox-Kauf.
5. Prüfe nur mit einem neutralen Testtext, dass das Gateway Groq antwortet.
6. Widerrufe danach die Zustimmung. Prüfe, dass eine weitere KI-Anfrage vor dem Anbieteraufruf abgelehnt wird.
7. Stelle den Kauf wieder her. Prüfe `AI` und `Plus` getrennt und prüfe keinen Ablauf durch künstliche Freischaltung.

Am 24.12. bestand das getrennte Testkonto den [Ablauf auf Build 155](../testing/geraetepruefungen/2026-12/fam-ruy5.9.md).
Apple und Supabase verwalten ihre Anmeldungen getrennt.

### Store-Felder erneut prüfen

- Starte `bun run check:ios-release:store` mit angemeldeter EAS CLI.
- Der Befehl liest beide Sprachen bei Apple und prüft Name, Beschreibung, Suchbegriffe, Support-URL und Datenschutz-URL.
- Vergleiche optionale Werbetexte und Bilder mit der [Textvorlage](APP_STORE_METADATA_DRAFT.md).
- Prüfe nach jeder Änderung erneut. Sende beim Aktualisieren nur die betroffenen Felder.

## Freigabe für KI

Alle 262 gezielten Tests für Gateway und Anbieter bestanden. Fünf Prüfungen am produktiven Gateway bestätigten folgende Sperren.

| Anfrage | Antwort |
| --- | --- |
| Fehlende Anmeldung | 401 `missing_authorization` |
| Ungültige Eingabe | 400 `invalid_request` |
| Fremder Haushalt | 403 `household_forbidden` |
| Assistent ohne KI-Abo | 403 `ai_entitlement_missing` |
| Interner Modelltest auf Produktion | 403 `model_testing_unavailable` |

Die Live-Prüfung verwendete das separate Prüfkonto. Sie löste keinen kostenpflichtigen Anbieteraufruf aus.
Der [Gateway-Einstieg](../../supabase/functions/ai-gateway/index.ts) erlaubt den Modelltest nur auf einer lokalen Supabase-Instanz.
Dort muss zusätzlich `AI_ALLOW_LOCAL_MODEL_TESTS=true` gelten. Die Freigabe für Sandbox-Käufe hat darauf keinen Einfluss.

Zwei getrennte lokale Sitzungen bestätigten Ablehnung, Zustimmung, Widerruf und erneute Zustimmung.
Nach dem Löschen des lokalen Testkontos blieb kein Einwilligungsdatensatz zurück.
Die Tests für Anmeldung, Offline-Einkauf und erneute Synchronisierung bestanden gegen die lokale Datenbank.

## Gezielte Remote-Prüfung vom 23. Dezember 2026

Die folgende Tabelle beschreibt den früheren Stand. Der [iPhone-Lauf vom 24.12.](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md) ergänzt die Punkte 11, 12 und 16.

Am 23. Dezember 2026 um 07:52 UTC bestätigte ein Metadaten-Read das aktive Projekt. Produktion und `main` enthielten damals dieselben 218 Migrations-IDs bis `20261223054124`. Die Freigabe der Rezeptbilder folgte um 09:04 UTC. Ein Geräte-Build oder die Wirksamkeit jeder Richtlinie folgt daraus nicht.

Der heutige Status-Read zeigt `ai-gateway` v143 aktiv mit JWT-Prüfung, `revenuecat-entitlement-sync` v18 aktiv mit JWT-Prüfung und `revenuecat-webhook` v46 aktiv ohne JWT-Prüfung. Es gab keinen Funktionsaufruf oder Deploy.

| Punkt | Ergebnis | Nachweis und Grenze |
| --- | --- | --- |
| 11–12. Einwilligungsfluss und Review-KI | BLOCKIERT | Build 151 enthält den aktuellen Einwilligungsfluss nicht. Das bestehende Prüfkonto hat kein `AI`-Abo und keine aktive KI-Einwilligung. Für einen aktuellen Review-Ablauf fehlt ein separates, freigegebenes QA-Konto mit echter Zustimmung und aktivem `AI`-Entitlement. Der Versuch, den vorhandenen iPhone-Client zu öffnen, startete unerwartet einen XCTest-Runner-Build und scheiterte vor Installation. Es gab keinen aktuellen Groq-Aufruf. |
| Früherer Groq-Aufruf mit Gateway v134 | BESTANDEN für den damaligen Stand | Am 15. Dezember bestanden zwei Simulatoranfragen mit HTTP 200 und Modell `openai/gpt-oss-120b`: Frittata nur aus Vorrat und englisches Omelett mit Einkauf. Gerät: iPhone 12 mini Simulator, iOS 26.2. Das war vor dem neuen Einwilligungsmodul. Der Stand belegt keine aktuelle Anfrage nach Zustimmung oder Widerruf. Siehe [fam-e6gk](../testing/geraetepruefungen/2026-12/fam-e6gk.md) und [fam-lt99](../testing/geraetepruefungen/2026-12/fam-lt99.md). |
| Erfolgreicher Groq-Aufruf auf aktuellem Stand | Offen | Gateway v143 mit `verify_jwt=true` ist aktiv. Produktionscode wählt Groq als Standard und sperrt Anbieter- sowie Modellüberschreibungen. Fünf Remote-Negativprüfungen liefen erfolgreich: 401 `missing_authorization`, 400 `invalid_request`, 403 `household_forbidden`, 403 `ai_entitlement_missing` und 403 `model_testing_unavailable`. Eine erfolgreiche Antwort nach gültiger Einwilligung und aktivem `AI`-Entitlement ist nicht belegt. |
| 16. Apple-Sandbox-Kauf und Wiederherstellung | BESTANDEN für Restore vorhandener Entitlements; weitere Kaufpfade offen | Auf dem physischen iPhone bestätigte TestFlight Build 151 die Wiederherstellung bereits aktiver Plus- und KI-Berechtigungen. Es gab keinen Erstkauf und keine neue Transaktion. Der Build ist Version 0.0.6 und enthält nicht den aktuellen Restore-Schutz auf `main`; diese UI-Prüfung belegt daher nicht dessen Verhalten. Gezielte Tests des aktuellen Restore-Hooks und Screens liefen mit 33 Erfolgen. Ein späterer ASC-Read zeigte einen vorhandenen deutschen Sandbox-Tester. Für die deutsche Apple-Testumgebung fehlen Belege zu Haushaltsfreigabe, Ablauf, Neukauf und erneuter Freischaltung. Siehe [fam-ruy5.12](../testing/geraetepruefungen/2026-12/fam-ruy5.12.md). |
| 17. Support-Testmail | Bestätigt | Der Betreiber bestätigt den Eingang von „Scrappy Supporttest EQT5“. Der vorgelegte Screenshot zeigt den Betreff und 14:40 Uhr. Das genaue Datum wird daraus nicht abgeleitet. |
| 18. Endgültige Produktionsversion am Gerät | Ausstehend | Erst nach Freigabe und mit der endgültigen Produktionsversion prüfen. Es erfolgte keine neue Geräteprüfung. |

Die fünf Gateway-Ablehnungen wurden ohne Anbieteraufruf geprüft. Es gab keine Einwilligungsänderung, Aboänderung, Berechtigungsänderung oder Veröffentlichung.
Der öffentliche Datenschutzhinweis wurde korrigiert und live geprüft. Er nennt Groq als KI-Anbieter. Die Apple-Prüfhinweise nennen ebenfalls Groq.

Gezielte, datenbankfreie Tests für Anmeldung, Registrierung und Kontolöschoberfläche bestanden: 19 Jest-Tests in zwei Dateien. Der isolierte Edge-Handler für Kontolöschung bestand 16 Tests. Es gab keinen produktiven Login, keine Löschung und keinen Datenbankzugriff.

Folgende Prüfungen stehen für die Store-Version aus.

1. Ältere App-Versionen können keine Einwilligung speichern. Informiere die Testgruppe vor weiteren KI-Tests.
2. Wiederhole die Prüfung auf zwei Geräten. Der Lauf vom 24.12. nutzte zwei Sitzungen und ein iPhone.
3. Prüfe die Erstattung bereits gebuchter Guthaben. Die Ablehnung am 24.12. erfolgte vor der Buchung.
4. Prüfe, dass strukturierte Webseitenrezepte ohne externe KI funktionieren. Teste danach die erneute Zustimmung.
5. Prüfe den Export nach Zustimmung und Widerruf sowie die Kontolöschung mit einem separaten Testkonto.

## Vor der Einreichung prüfen

Apple hat die Vertragsannahme bestätigt. Der Betreiber hat die DAC7-Angabe aktualisiert.
Der Betreiber bestätigt den Eingang der Testmail „Scrappy Supporttest EQT5“ im Support-Postfach. Der vorgelegte Bildnachweis zeigt den Betreff und 14:40 Uhr; ein genaues Datum wird daraus nicht abgeleitet.

### Export von Verschlüsselung

Der Betreiber hat die Exportfrage am 23.12.2026 für Version 1.0 als geklärt bestätigt.
Der Vertrieb beschränkt sich auf Deutschland und schließt die USA aus.

- [SQLCipher](../../src/lib/db/local-database-encryption.ts) schützt die lokale Datenbank.
- MMKV verschlüsselt [Kontodaten](../../src/lib/storage/local-account-storage.ts) und [Feedback](../../src/lib/storage/installation-feedback-store.ts).
- Die [Sitzungsverwaltung](../../src/lib/storage/local-supabase-session-storage.ts) nutzt AES-256-GCM. SecureStore schützt den Schlüssel.
- Die iOS-App nutzt SQLCipher, MMKV, Expo Crypto, SecureStore und HTTPS.
- Der Betreiber belässt `ITSAppUsesNonExemptEncryption` in `app.json` bei `false`.
- Diese Notiz dokumentiert die Betreiberentscheidung. Sie ist kein behördlicher Bescheid.

### Produktionsupload über GitHub

Der Workflow [Release Please](../../.github/workflows/release-please.yml) trennt die Plattformen.
Jeder Produktionsbuild benötigt eine erfolgreiche CI für genau diesen Commit auf `main`.

1. Wähle als Quelle `main` für einen direkten Build ohne neue Versionsnummer im Repository.
2. Wähle alternativ `release-please` für den Versionsablauf. Nur ein neu erzeugtes Release startet dort die ausgewählten Builds.
3. Wähle `ios`, `android` oder `both`. Bestätige den Build mit `approve_rebuild`.

| Ziel | Übergabe |
|---|---|
| iOS | EAS-Profil `production`, Store-Signatur, Produktionskanal, Upload nach App Store Connect. Keine automatische Einreichung zur Prüfung. |
| Android | EAS-Profil `production`, Android App Bundle als interner Google-Play-Entwurf. Der Upload benötigt `PLAY_CONSOLE_SERVICE_ACCOUNT_JSON`. |
| Beide | Zwei unabhängige Aufträge nach derselben CI-Prüfung. |

```mermaid
flowchart LR
  A[main oder neues Release] --> B{Freigabe und CI erfolgreich?}
  B -->|Ja| C{Plattform}
  B -->|Nein| D[Kein Build]
  C -->|ios oder both| E[App Store Connect]
  C -->|android oder both| F[Google Play intern]
```

### Abhängigkeitsprüfung

Am 23. Dezember 2026 wurde der Abgleich mit der [öffentlichen OSV-Datenbank](https://osv.dev/list?ecosystem=npm) vor und nach den Updates ausgeführt. Beide Scans nutzten dieselbe Lockfile-Traversierung und dieselben öffentlichen npm-Metadaten.

- Produktionsgraph vorher: 831 Paketversionen, 27 betroffene Versionen und 69 Advisory-IDs. Es gab 34 eindeutige High-Advisories, 37 Paket/Advisory-Paare und zwei kritische Treffer.
- Produktionsgraph nachher: 830 Paketversionen, zwölf betroffene Versionen und 32 Advisory-IDs. Es gibt 17 eindeutige High-Advisories und 17 Paket/Advisory-Paare. Kritische Treffer gibt es keine.
- Vollständiger Graph vorher: 1.752 Paketversionen, 53 betroffene Versionen und 175 Advisory-IDs. Es gab 78 eindeutige High-Advisories, 88 Paket/Advisory-Paare und sechs kritische Treffer.
- Vollständiger Graph nachher: 1.779 Paketversionen, 21 betroffene Versionen und 85 Advisory-IDs. Es gibt 52 eindeutige High-Advisories und 52 Paket/Advisory-Paare. Kritische Treffer gibt es keine.
- Die frühere Scan-Zusammenfassung gruppierte die High-Treffer nach vier Paketnamen. Das sind keine vier eindeutigen Paketversionen: Die aktuelle Lockdatei enthält zusätzlich mehrere `@xmldom/xmldom`-Versionen.
- Das direkte Zod wurde von `4.4.3` auf `4.6.7` aktualisiert. Die Registry bestätigt Version `4.6.7`. Die betroffene Zod-4-Lücke beginnt vor `4.6.6`. `zod@3.25.76` bleibt in Entwicklungswerkzeugen, die Zod 3 verlangen.
- `shell-quote` steht auf `1.12.0` und `cross-spawn` auf `7.1.2`. Beide beseitigen die zuvor gemeldeten kritischen Versionen innerhalb bestehender Abhängigkeitsbereiche.
- `domutils@3.2.2` liegt unter `css-select@5.2.2` und `react-native-svg`. SVG-CSS-Selektoren nutzen diesen Laufzeitpfad. Die betroffene Suche braucht tief geschachtelte Dokumente; die App-Eingabegrenze dafür bleibt zu prüfen. `css-select` fordert `domutils` aus dem inkompatiblen 3.x-Bereich.
- `decode-uri-component@0.2.2` liegt unter `query-string@7.1.3`. Expo Router nutzt `query-string.parse` für Route-Parameter. Der Codepfad ist Laufzeitcode; die Grenzen für eingehende Deeplink-Parameter bleiben zu prüfen. `query-string` pinnt die Abhängigkeit auf einen 0.2.x-Bereich.
- `plist@3.1.1` liegt unter `simple-plist@1.3.1` und `xcode@4.0.0` in den Expo-Konfigurationswerkzeugen. Der untersuchte Import verarbeitet Xcode-Projektdateien und ist kein bestätigter App-Laufzeitpfad. Die Elternbereiche erlauben kein belegtes Upgrade auf die aktuelle Major-Version.
- `@xmldom/xmldom` erscheint in der Lockdatei mit `0.7.13`, `0.8.15` und `0.9.12`. `0.7.13` liegt unter `@bacons/xcode` und `@expo/plist`; `0.8.15` liegt unter Expo-Plist und Konfigurationswerkzeugen. Das sind Werkzeugpfade. Ohne finales Archiv ist eine Auslieferung im App-Bundle nicht belegt. Ein Elternupdate wurde nicht freigegeben.
- Der aktuelle öffentliche npm-Registry-Read ergab: `react-native-svg` 15.16.2 bleibt bei `css-select ^5.1.0`, das weiter auf `domutils ^3.0.1` begrenzt. `domutils 3.2.2` ist der letzte 3.x-Stand; die fehlerbehebende 4.x liegt außerhalb dieses Elternbereichs. `query-string` 7.1.3 bleibt bei `decode-uri-component ^0.2.2`; 0.2.2 ist der letzte Patch in diesem Bereich, die korrigierte 0.5.x liegt außerhalb. Das neuere `query-string` 10.x ändert seine API und wird von Expo Router 57 nicht angefordert.
- `simple-plist` 1.4.0 ist verfügbar und liegt im Bereich `^1.3.1`, den `xcode` 4.0.0 anfordert. Diese Version fordert weiter `plist ^3.0.5`; sie würde den `plist`-Bereich daher nicht ändern. `plist` 3.1.1 ist der letzte 3.x-Stand und 6.x ist nicht kompatibel. `xcode` 4.0.0 ist weiterhin der jüngste stabile Stand.
- `@expo/plist` 0.10.3 ist verfügbar, aber der geprüfte Elternbereich `@bacons/xcode ^0.0.18` erlaubt dieses Update nicht. `@xmldom/xmldom` 0.7.13 ist das letzte 0.7.x und 0.8.15 das letzte 0.8.x. Für diese Elternbereiche gibt es keinen sicheren Patch innerhalb der vorhandenen Bereiche.
- `@xmldom/xmldom` 0.9.12 ist die aktuelle Version. Die gelockten 0.7.13- und 0.8.15-Elternbereiche bleiben davon getrennt. Es wurde nichts installiert, überschrieben oder geändert. Diese Registry-Prüfung ist eine aktuelle Versions- und Bereichskontrolle, kein neuer OSV-Nachscan.
- Es gab in diesem Audit keine Paketänderungen, Overrides oder Major-Upgrades. Die vorhandenen Scan-Zahlen sind der protokollierte OSV-Abgleich vom 23. Dezember; es gab keinen neuen Scan.
- Der vollständige Graph meldet außerdem Entwicklungswerkzeuge wie Miniflare mit festgelegten älteren `ws`, `undici` und `sharp` Versionen. Eine erzwungene Auflösung wäre nicht kompatibel belegt.

Der Scan belegt weder, dass betroffene Funktionen in der App erreichbar sind, noch dass sich ein Befund ausnutzen lässt. Die verbleibenden Treffer brauchen eine spätere Prüfung mit kompatiblen Elternversionen. Dieser Scan ersetzt keine Codeanalyse.

### Apple Review: KI und geteilte Inhalte

Apple Guideline 1.2 nennt ausdrücklich Apps zur KI-Inhaltserstellung. Sie verlangt Inhaltsfilter, Meldungen mit zügiger Bearbeitung, Nutzersperren und Kontaktangaben. Die App erzeugt KI-Rezepte und teilt Haushaltsinhalte mit Mitgliedern. Der Stand auf `main` enthält Meldeaktionen und Haushaltssperren. Der lokale App-Code und Supabase erlauben wieder Rezeptbilder im eigenen Haushalt. Der [Abgleich](CONTENT_SAFETY_1_2.md) nennt alle geprüften Wege und offenen Gates.

Der Textfilter bleibt aktiv. Supabase prüft die Schreibrechte für Rezeptbilder. Eine automatische Bildprüfung findet nicht statt. AGB und Support zeigen laut Live-Read die Regeln und den Meldeweg. Die praktische Betreiberprobe, die Wirksamkeit der breiteren Textprüfung und die iOS-Abnahme mit aktuellem Build bleiben offen. Das Release bleibt bis zu dieser Abnahme blockiert.

Guideline 1.2.1 betrifft eine kuratierte Creator-Community mit Werkzeugen zum Veröffentlichen und Monetarisieren von Creator-Erfahrungen. Der aktuelle Code belegt keine solche Community. Eine Pflicht nach 1.2.1 wird daher nicht allein aus KI oder privater Haushaltsfreigabe abgeleitet.

Guideline 5.1.2 verlangt vor Weitergabe personenbezogener Daten an Drittanbieter-KI klare Information und ausdrückliche Zustimmung. Der aktuelle App-Stand enthält eine KI-Einwilligung mit Widerruf. Build 151 enthält diesen Fluss nicht. Vor Einreichung muss die endgültige Version Zustimmung, Widerruf und Ablehnung nach Widerruf zeigen.

### DSA-Händlerstatus für Deutschland

Apple verlangt eine Händlererklärung für EU-Vertrieb und kann den Händlerstatus nicht selbst bestimmen. Die angemeldete ASC-Geschäftsansicht zeigt den DSA-Status als „Aktiv“ für 27 EU-Länder/Regionen, zuletzt aktualisiert am 19. Aug. 2026. Der öffentliche ASC-API-Read für DE meldet `CANNOT_SELL` und `AVAILABLE_FOR_SALE_UNRELEASED_APP`; die Version 1.0 ist noch nicht veröffentlicht. Der API-Status beschreibt daher die noch nicht veröffentlichte App und ersetzt nicht den sichtbaren Business-Status. Vor dem Einreichen die DSA-Zeile erneut lesen.

### Abschließende Prüfungen

- [ ] Gleiche die installierte App mit dem Store-Eintrag und den Abo-Texten ab.
- [ ] Prüfe Speicherfristen, Dienstleister und tatsächlich aktive Datenflüsse.
- [ ] Prüfe auf dem Gerät, ob Anzeigenanfragen und die Tracking-Abfrage ausbleiben.
- [ ] Gleiche die Datenschutzantworten mit dem tatsächlichen Verhalten der App und aller eingebundenen Dienste ab.
- [x] Prüfe Vertrags-, Bank- und Steuerstatus. Der letzte sichtbare Read zeigte diese Statuswerte aktiv.
- [x] Lies den DSA-Händlerstatus in App Store Connect. Er steht auf „Aktiv“ für 27 EU-Länder/Regionen; zuletzt aktualisiert am 19. Aug. 2026. Vor dem Einreichen erneut kontrollieren.
- [ ] Halte Nachweise zu den bestätigten Rechten bereit. Die Altersfreigabe beträgt 16+.
- [ ] Prüfe Plus und KI in RevenueCat und bei Apple. Teste Kauf, Wiederherstellung und Haushaltsfreigabe über Apples Testumgebung.
- [ ] Vergleiche die Prüfbilder mit der Store-Version.
- [x] App-Version, beide Abogruppen und vier Produkte im selben Entwurf geprüft.
- [x] Prüfe die Icons für App und Watch. Apple meldet je 1024 × 1024 Pixel.
- [ ] Vergleiche die deutschen und englischen Aufnahmen mit der Store-Version.
- [x] Prüfe die hinterlegten Zugangsdaten und die Anmeldung beim gehosteten Dienst. Die kostenpflichtigen Funktionen bleiben separat zu prüfen.
- [ ] Prüfe den freigegebenen Produktionsstand auf einem iPhone. Teste Anmeldung, Offline-Synchronisation, Berechtigungen und Pflichtlinks.
- [x] Prüfe Apples Verarbeitungsstatus, eingereichte TestFlight-Absturzmeldungen und die Zuordnung des Builds.
- [ ] Bestimme den Veröffentlichungszeitpunkt. Hole getrennte Freigaben für Einreichung und Veröffentlichung ein.

## Apple-Quellen

Am 23. Dezember 2026 geprüft.

- [Produktseite](https://developer.apple.com/app-store/product-page/)
- [Bildgrößen](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [Altersfreigaben](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)
- [Vorgaben zur Einreichung](https://developer.apple.com/app-store/submitting/)

- [App Review und Zugriff für Prüfende](https://developer.apple.com/app-store/review/guidelines/)
- [Datentypen und eingesetzte Dienste](https://developer.apple.com/app-store/app-privacy-details/)
- [Store-Felder und Zeichenlimits](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)
- [Einreichung einer App](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app)
- [Erste In-App-Käufe und Abos](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase)
- [App-Privacy-Angaben](https://developer.apple.com/app-store/app-privacy-details/)
- [Export-Compliance-Überblick](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/)
- [Apples Tabelle für Verschlüsselungsnachweise](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption/)
- [Apple: Verschlüsselungsnachweise einreichen](https://developer.apple.com/help/app-store-connect/manage-app-information/determine-and-upload-app-encryption-documentation/)
- [Apple-Schlüssel für nicht ausgenommene Verschlüsselung](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption)
- [BIS-Verschlüsselungs-FAQ](https://www.bis.gov/media/documents/encryption-faqs)
- [BIS-Regel für Massenmarkt-Verschlüsselung](https://www.bis.gov/learn-support/encryption-controls/mass-market)
- [BIS: Verschlüsselungsartikel, die nicht dem EAR unterliegen](https://media.bis.gov/learn-support/encryption-controls/encryption-items-not-subject-to-ear)
- [Apple: Händlerstatus nach dem EU-DSA](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
