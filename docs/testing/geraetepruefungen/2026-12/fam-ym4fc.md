# Scrappy 1.0 für die App-Prüfung

Apple führt Version 1.0 mit Build 162 seit dem 26.12. in der Warteschlange. Sie ersetzt die Einreichung mit 155 vom 24.12.

## 2026-12-26 20:44 bis 20:52 UTC · Codex · fam-ym4fc · Ausgangsstand

- [GitHub Actions](https://github.com/goldjunge91/fam/actions/runs/52006159272), main `cb0a6ee1`, production. EAS vergab 162 für Version 1.0.
- iPhone 11 Pro Max, iOS 27.0.1, USB und XCTest. Installiert war TestFlight 1.0 (161), production, `dae8d4ca`. Aktives Update unbekannt.
- Lokale Prüfskripte und Dokumentation. Gehostete Supabase, Webhook 48, RevenueCat und Apple-Sandbox. Weitere Dienstversionen unbekannt.
- Vorläufe am 26.12. [Kündigungen](fam-x6w7o.md), [Haushalt](fam-47a7r.md) und [Netzwerk](fam-ruy5.11.md).
- [Galerie C2](fam-66ev.md) vom 24.12. enthält zehn iPhone-Motive je Sprache. Die bisherige Einreichung enthält sechs.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Produktionskonfiguration und Apple-Status prüfen | Richtige Version und sieben Positionen | Version 1.0, Build 155, manuell. Beide Gruppen und vier Abos warten mit der App. | BESTANDEN | `check:ios-release` und App Store Connect. Alle 18 bisherigen Bilder sowie vier Abo-Prüfbilder vollständig. |
| 20:47 Zugang aus den Prüfdetails testen | Anmeldung mit Demohaushalt | Drei Einkaufsartikel und zwei Vorräte. Beide Abos und KI-Zustimmung aus. | BESTANDEN | Serveranmeldung und Abmeldung der eigenen Sitzung. |
| 20:48 Testhaushalt mit RevenueCat vergleichen | Nur KI aktiv | Plus lief um 19:42:55 aus. Der Haushalt meldete Plus noch aktiv. | FEHLGESCHLAGEN | Erste Abfrage mit `scripts/qa/household-live.mjs`. Ursache der Verzögerung ungeklärt. |
| 20:49:48 App über XCTest öffnen | Bedienbare Oberfläche | Zeitüberschreitung beim Start des Testdienstes. | BLOCKIERT | USB meldete weiterhin 161. Kein belegter App-Fehler. |
| 20:50:54 Beide Testrollen erneut abfragen | Nur KI aktiv | Plus aus, KI bis 27.12. 01:51:03 UTC aktiv. | BESTANDEN | Server aktualisierte Plus um 20:48:26. Kein manueller Rechtewechsel und kein Kauf. |

## 2026-12-26 20:52 bis 20:53 UTC · Codex · fam-ym4fc · TestFlight und Galerie

Gleicher Teststand wie um 20:49 UTC. TestFlight zeigte das installierte Paket nach dem zweiten Start.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| TestFlight über XCTest öffnen und Version mit USB vergleichen | Scrappy zugänglich | Beide melden 1.0 (161). TestFlight zeigt „Öffnen“. | BESTANDEN | Kein neuer Download in diesem Lauf. |
| [C2](../../../../screenshots/app-store/gallery-c2/) mit main und lokalen Originalen vergleichen | Vollständiger Satz ohne Transparenz | 20 iPhone-Bilder mit 1320 × 2868 Pixeln und vier Watch-Bilder mit 416 × 496 Pixeln. Alle 24 identisch zur Quelle. | BESTANDEN | Drei deutsche und ein englisches Watch-Motiv entsprechen bereits Apple. Zwei ältere englische Motive enthalten deutsche Bedienelemente. |

## 2026-12-26 21:25 bis 21:29 UTC · Codex · fam-ym4fc · Paketprüfung

GitHub schloss den [Produktionslauf](https://github.com/goldjunge91/fam/actions/runs/52006159272) erfolgreich ab. Apple bestätigte den Upload für 21:25:10 UTC.

- Scrappy 1.0 (162), `production`, `cb0a6ee1`, iPhoneOS SDK 27.1 und watchOS SDK 27.0.
- GitHub-Artefakt `ios-build-production-72`. SHA-256 der IPA `a46e48550839707d70ba42ad2b46b010e85a7e3973cb3cfecc3a8993834d0888`.
- Archivvergleich mit 161. Kein Backendzugriff für den Vergleich. TestFlight zeigte am bisherigen iPhone um 21:26 noch 161.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Archiv vor Abschluss des GitHub-Laufs prüfen | Erfolgreicher Lauf | Abschluss ausstehend | BLOCKIERT | Prüfer brach um 21:27 vor dem Download ab. |
| Um 21:28:28 Prüfsumme, Pakete und Kanal vergleichen | Ein einheitlicher Produktionsstand | GitHub-Prüfsumme korrekt. App, Watch, Siri und Widgets tragen 1.0 (162). Kanal production. | BESTANDEN | Direkter Vergleich der ausgelieferten Eigenschaftslisten. |
| Datenschutzdateien und relevante Konfiguration mit 161 vergleichen | Keine Änderung | Alle 42 Dateien inhaltlich identisch. Keine Tracking-Abfrage im Hauptpaket. | BESTANDEN | [Netzwerkvergleich](fam-ruy5.11.md) auf 161. Seitdem änderten sich Prüfskripte, Dokumentation und der separat bereitgestellte Webhook. |
| Upload mit App Store Connect abgleichen | 1.0 (162) eingetroffen | Ein Upload. Um 21:28:53 UTC noch `PROCESSING`. | BESTANDEN | Keine gemeldeten Fehler oder Warnungen. |

## 2026-12-26 21:29 bis 21:31 UTC · Codex · fam-ym4fc · Geräteabnahme

Apple bestätigte 162 als `VALID` und `IN_BETA_TESTING`. Das Update auf dem iPhone gelang mit dem bestehenden Testkonto.

- iPhone 11 Pro Max, iOS 27.0.1, USB, TestFlight, XCTest und App-Links. Wechsel von Scrappy 1.0 (161) auf 1.0 (162).
- `production`, `cb0a6ee1`, geladenes Update unbekannt. Kein lokaler App-Code. Gehostete Supabase, Preisfunktion 7, Webhook 48, RevenueCat und Apple-Sandbox.
- Käufer des Testhaushalts. Serverabfrage für beide Rollen. Kein Kauf und keine Änderung der Einwilligungen.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| TestFlight-Liste und Detail öffnen | 162 sichtbar | Zunächst 161. Nach Neustart von TestFlight erschien „Aktualisieren“ für 162. | BESTANDEN | Apple um 21:29:21 ohne Fehler oder Warnung. |
| Aktualisieren und installierte Version über USB lesen | 1.0 (162) | Erst 161 während des Downloads. Um 21:30 meldeten TestFlight und USB 162. | BESTANDEN | `scripts/qa/household-device.py` |
| „Öffnen“ in TestFlight wählen | Startseite | Der erste Abruf zeigte weiter TestFlight. | BLOCKIERT | Kein Absturznachweis. |
| Scrappy über die App-Kennung starten | Angemeldete Startseite | Menü, Profil und Essensplan sichtbar. | BESTANDEN | Zweiter Startweg um 21:30:21. |
| Plus und KI öffnen und mit beiden Serverrollen vergleichen | Plus abgelaufen, KI aktiv | Plus 4,99 € monatlich und 44,99 € jährlich. „KI ist aktiv“ mit Haushaltsfreigabe. | BESTANDEN | Serverabgleich um 21:30:31 bestätigt beide Rollen. Keine erneute Kaufprüfung. |
| Datenschutz durchsehen und zur Startseite zurückkehren | Getrennte Schalter und Hinweise | KI-Schalter, „Datenschutz bei KI“, „PostHog deaktivieren“ und Rechtstexte sichtbar. Startseite um 21:31:14 erreichbar. | BESTANDEN | Keine neue Messung des Datenverkehrs. |

## 2026-12-26 21:31 bis 21:35 UTC · Codex · fam-ym4fc · Erneute Einreichung

Apple nahm die gemeinsame Einreichung um 21:34:51 UTC entgegen. Die Kontrolle um 21:35:00 UTC bestätigte alle sieben Positionen.

- [App Store Connect](https://appstoreconnect.apple.com/apps/6803078545/distribution/ios/version/inflight), Version 1.0, production, `cb0a6ee1`, Build 162.
- Serverprüfung nach dem iPhone-Test. Kein weiterer Gerätelauf. Die Veröffentlichung bleibt manuell.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 155 zurückziehen und Wechsel prüfen | Vorherige Prüfung beendet | Um 21:31:54 noch `CANCELING`. Werkzeug wartete mit der Änderung. | BLOCKIERT | Apple hatte die Positionen schon aus der bisherigen Einreichung entfernt. |
| Nach Abschluss 162 zuordnen und Hinweise ergänzen | Richtiger Build und unveränderter Testzugang | Um 21:32 alle sieben bisherigen Positionen zurückgezogen. Neue Hinweise zu Haushaltsrechten, persönlicher Zustimmung, PostHog und Sentry gespeichert. | BESTANDEN | Kontaktfelder vollständig. Zugangsdaten unverändert. |
| [Galerie C2](../../../../screenshots/app-store/gallery-c2/) übertragen und zurücklesen | Genau die 24 ausgewählten Dateien | Je zehn neue iPhone-Motive. Drei deutsche und ein englisches Watch-Motiv beibehalten. | BESTANDEN | Apple bestätigt jeweils Prüfsumme, Abmessungen, Reihenfolge und `COMPLETE`. Zwei ältere englische Watch-Bilder entfernt. |
| Entwurf prüfen und einreichen | Version, zwei Gruppen und vier Abos | Um 21:34:29 alle sieben bereit. Um 21:35 alle sieben Versionen in `WAITING_FOR_REVIEW`. | BESTANDEN | Beide Sprachen, vier Abo-Prüfbilder und aktualisierte Hinweise bestätigt. Apple hat noch keine Freigabe erteilt. |

## 2026-12-26 21:35:36 bis 21:35:38 UTC · Codex · fam-ym4fc · Preise nach der Einreichung

Codex prüfte die gehostete Preisfunktion v7 mit einer neuen Sitzung des Testkontos. Der Servertest löste keinen Kauf aus.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Statuswechsel beide Produktpaare abfragen | Vier deutsche Preise verfügbar | Plus 4,99 und 44,99 €. KI 8,99 und 74,99 €. | BESTANDEN | Zweimal HTTP 200 mit `checkout=false`. Kein Gerät beteiligt. |

### Apple-Quellen vom 26.12.2026 für den Ablauf und die Prüfung

- [Richtlinien](https://developer.apple.com/app-store/review/guidelines/), [Vorbereitung](https://developer.apple.com/app-store/submitting/), [App Store Connect](https://developer.apple.com/help/app-store-connect/).
- [Produktseite](https://developer.apple.com/app-store/product-page/), [Bildgrößen](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).
- [Rücknahme](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/remove-a-submission-from-review/), [Buildauswahl](https://developer.apple.com/help/app-store-connect/manage-builds/choose-a-build-to-submit/), [Einreichen](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/).
