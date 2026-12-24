# Preise vor dem Apple-Kauf

Build 155 zeigte bei deutschen Testkäufen US-Dollar. Das iPhone hat die Preiskorrektur per OTA geladen und gestartet.

## 2026-12-24 02:19 bis 02:22 UTC · Codex · fam-wgb9 · Ausgangslage aus fam-ruy5.12

- [Originalprotokoll](fam-ruy5.12.md) vom 24.12.2026. iPhone 11 Pro Max, iOS 27.0.1, Scrappy 1.0 (155).
- Profil `production`, Commit `4eec5144`, damaliges Update unbekannt. Keine lokalen Änderungen am App-Code.
- Deutsche Apple-Sandbox und Scrappy-Testhaushalt. RevenueCat bestätigte beide monatlichen Käufe für Deutschland.
- Frühere Aufnahmen von Build 151 belegten keine deutsche Store-Region. Die Simulatorprüfung scheiterte bei Apples Geräteprüfung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Kontowechsel die Preise vor dem Kauf mit Apple vergleichen | Monatlich 4,99 € für Plus und 8,99 € für KI | Scrappy zeigte 3,99 und 7,99 US-Dollar. Apple zeigte die korrekten Europreise. | FEHLGESCHLAGEN | Der Vorlauf enthielt keine Aufzeichnung der internen StoreKit-Daten. |

Die App übernahm den Preistext aus dem RevenueCat-Angebot. Beim Wechsel in den Vordergrund fehlte ein neuer Abgleich.
Die [Angebotsabfrage](../../../../src/lib/backend/revenuecat.ts) liest nun die Produkte anhand ihrer Kennungen.
Die [Abo-Seite](../../../../src/features/premium/use-paywall.ts) aktualisiert das Angebot nach der Rückkehr aus den Einstellungen.
Bei abweichendem Preis oder geänderter Währung öffnet Scrappy den Kaufdialog nicht.
Welcher Zwischenspeicher im früheren Lauf die Dollarwerte lieferte, lässt sich rückwirkend nicht belegen.

## 2026-12-24 02:52 bis 02:54 UTC · Codex · fam-wgb9 · OTA-Start und aktive Abos

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Geräteverwaltung, Agent Device, Video und lokale Expo-Startstatistik.
- Scrappy 1.0 (155), Profil `production`. Basis `4eec5144` mit lokaler Preiskorrektur. Keine native Änderung.
- iOS-Kanal `production`, Laufzeit 1.0, [Update-Gruppe](https://expo.dev/accounts/goldjunge91/projects/fam/updates/ae1323db-50ea-460a-bb30-13e104aa83a1).
- Update `01a2a5f7-18e8-7e87-b8e9-1f2d6740354c`. Testkonto aus dem Vorlauf mit deutscher Apple-Sandbox.
- Gehostete Supabase und RevenueCat. Dienstversionen nicht erneut geprüft. Kein neuer Kauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| OTA für iOS veröffentlichen und Manifest abrufen | Richtige Laufzeit und Update-ID | Der Server lieferte beide Werte mit HTTP 200. | BESTANDEN | Produktionskonfiguration und exportiertes Paket vorab geprüft. |
| App zweimal starten und Expo-Startstatistik prüfen | Das iPhone startet die Korrektur | Expo registrierte für diese Update-ID einen erfolgreichen Start und keinen Fehlstart. | BESTANDEN | Die erste Ordnersuche unter Documents schlug fehl. Expo nutzte Application Support. |
| Im Testkonto beide Abo-Reiter öffnen | Kaufpreise vor dem Kauf prüfen | Beide Abos waren aktiv. Die Ansicht bot die Verwaltung an. | BLOCKIERT | Lokale Aufnahme `.tmp/wgb9-fix-155/prices-01.mp4`. Keine Preisfreigabe aus der Verwaltungsansicht. |

## 2026-12-24 02:55 bis 02:58 UTC · Codex · fam-wgb9 · Neustart und Preisvergleich

- Agent Device, Video und Expo-Startstatistik auf dem iPhone 11 Pro Max mit iOS 27.0.1.
- Scrappy 1.0 (155), Profil `production`, Basis `4eec5144` mit lokaler Korrektur. Dasselbe iOS-Update wie um 02:52 UTC.
- Deutsche Apple-Sandbox und Scrappy-Testhaushalt. Gehostete Supabase und RevenueCat. Dienstversionen nicht erneut geprüft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Scrappy erneut öffnen und Startzähler lesen | Update bleibt aktiv | Zwei erfolgreiche Starts, kein Fehlstart | BESTANDEN | Lokale Expo-Datenbank |
| Unter Einstellungen die Abos öffnen | Preise vor dem Kauf sichtbar | Beide Abos liefen weiter. Plus lief mindestens bis 02:59:44 UTC, KI bis 02:56:43 UTC. | BLOCKIERT | Lokale Aufnahme `.tmp/wgb9-fix-155/prices-02.mp4`. Keine neue Transaktion ausgelöst. |
| Aktuelle Preise je Land aus App Store Connect lesen | Sollwerte für alle vier Produkte | Deutschland monatlich und jährlich für Plus 4,99 € und 44,99 €. KI 8,99 € und 74,99 €. | BESTANDEN | Die US-Preise lagen bei 3,99 und 39,99 USD sowie 7,99 und 69,99 USD. |

## 2026-12-24 03:16 bis 03:20 UTC · Codex · fam-wgb9 · Sandbox-Verlängerungen

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Agent Device und Bildschirmaufnahme.
- Scrappy 1.0 (155), Profil `production`, Basis `4eec5144` mit lokaler Korrektur. OTA `01a2a5f7-18e8-7e87-b8e9-1f2d6740354c`.
- Deutsche Apple-Sandbox und Scrappy-Testhaushalt. Gehostete Supabase und RevenueCat. Dienstversionen nicht erneut geprüft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Unter Entwicklungsteam das Sandbox-Konto prüfen und Verwaltung öffnen | Nur Verlängerungen dieser zwei Testabos beenden | Das Testkonto stimmte. Face ID sperrte die Verwaltung. Keine manuelle Änderung. | BLOCKIERT | Lokale Aufnahme `.tmp/wgb9-fix-155/prices-03.mp4`. Kein Eingriff in die Gerätesicherheit. |
| Beide Abos in RevenueCat einzeln prüfen | Keine weiteren Verlängerungen | Beide meldeten `will_not_renew`. Plus endete um 03:19:44 UTC. KI lief noch bis 03:21:43 UTC. | BESTANDEN | RevenueCat bestätigte den automatischen Ablauf von Plus. Keine Live-Zahlung. |
| Scrappy erneut starten | Korrektur bleibt aktiv | Drei erfolgreiche Starts, kein Fehlstart | BESTANDEN | Expo-Startstatistik. Kaufseite in diesem Lauf noch nicht erneut geprüft. |

## 2026-12-24 03:22 bis 03:23 UTC · Codex · fam-wgb9 · Preise nach Ablauf

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Agent Device und Bildschirmaufnahme.
- Scrappy 1.0 (155), Profil `production`, Basis `4eec5144` mit lokaler Korrektur. OTA `01a2a5f7-18e8-7e87-b8e9-1f2d6740354c`.
- Deutsche Apple-Sandbox und Scrappy-Testhaushalt. Gehostete Supabase und RevenueCat. Dienstversionen nicht erneut geprüft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Abos in RevenueCat und im Testhaushalt prüfen | Beide inaktiv | RevenueCat bestätigte beide Abläufe. Supabase meldete um 03:22:06 UTC beide Rechte inaktiv. | BESTANDEN | Keine manuelle Kündigung. |
| Scrappy starten, beide Reiter öffnen und jeweils Preise erneut laden | Vier deutsche Preise und Kaufbuttons | Beide Laufzeiten meldeten auf beiden Reitern „Nicht verfügbar“. Der Button bot nur das Neuladen an. | FEHLGESCHLAGEN | Vierter erfolgreicher OTA-Start. Lokale Aufnahme `.tmp/wgb9-fix-155/prices-04.mp4`. Kein Kauf. |

### Abgleich der Preisquellen

Ein [Apple-Ingenieur](https://developer.apple.com/forums/thread/845478) bestätigt einen bekannten Fehler bei TestFlight.
StoreKit kann US-Preise liefern, obwohl der deutsche Kaufdialog Europreise anzeigt.

- Die erste OTA-Korrektur blendet unpassende Preise aus. Sie enthält keine fest hinterlegten Europreise.
- Am 24.12. um 03:24 UTC bestätigte die RevenueCat-Preisabfrage beide deutschen Angebote.
- Die Beträge stimmen mit dem Abruf aus App Store Connect um 02:58 UTC überein.
- Der erste Gerätelauf erfasste keine internen StoreKit-Rückgaben. Die fehlenden Preise allein belegen keine bestimmte Rückgabe.

| Quelle | Plus monatlich | Plus jährlich | KI monatlich | KI jährlich |
|---|---:|---:|---:|---:|
| App Store Connect, Deutschland | 4,99 € | 44,99 € | 8,99 € | 74,99 € |
| RevenueCat, Deutschland | 4,99 € | 44,99 € | 8,99 € | 74,99 € |
| Apple-Kaufdialog im Vorlauf | 4,99 € | ungeprüft | 8,99 € | ungeprüft |
| App Store Connect, USA | 3,99 USD | 39,99 USD | 7,99 USD | 69,99 USD |

Die bereinigten Belege liegen lokal in `/Volumes/Programme/Scrappy-Testvideos/2026-12-24-Build-155/`.
Das Video `Scrappy-OTA-Prueflaeufe-155.mp4` zeigt alle vier Läufe bis 03:23 UTC.
Der vierte Lauf beginnt bei 04:49. `Preisvergleich.html` vergleicht die beiden Länderkataloge.

```mermaid
flowchart LR
    A[App Store Connect] --> B[Deutscher Katalog in Euro]
    B --> C[Apple-Kaufdialog im Vorlauf]
    D[TestFlight liefert US-Preise] --> E[Alte Anzeige in Dollar]
    D --> F[Erste OTA prüft Store und Währung]
    F --> G[Kein passender Preis verfügbar]
```

## 2026-12-24 03:31 bis 03:33 UTC · Codex · fam-wgb9 · Deutsche Preise vor dem Kauf

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Agent Device und Bildschirmaufnahme.
- Scrappy 1.0 (155), Profil `production`, Basis `4eec5144` mit lokaler Korrektur. OTA `01a2a61a-a44b-70d3-8c9f-5658cfe259a8`.
- Deutsche Apple-Sandbox und Scrappy-Testhaushalt. Gehostete Supabase und RevenueCat. Dienstversionen nicht erneut geprüft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| [iOS-Update](https://expo.dev/accounts/goldjunge91/projects/fam/updates/e8fa8fb4-6572-4d36-a5a0-95d397f7b5e4) abrufen und zweimal starten | Richtige Version auf dem iPhone | Manifest HTTP 200. Expo meldete zunächst den Download, danach einen erfolgreichen Start ohne Fehler. | BESTANDEN | Produktionskanal, Laufzeit 1.0, kein neuer Build. |
| Plus öffnen und von Jahr auf Monat wechseln | Karte und Kaufbutton stimmen mit Apple überein | 44,99 € jährlich, 3,75 € anteilig pro Monat, 25 % Ersparnis. Monatlich 4,99 €. | BESTANDEN | Beide Kaufbuttons und Karten per Bildschirm und Bedienungshilfen geprüft. |
| KI öffnen, Jahr auswählen und zurück auf Monat wechseln | Karte und Kaufbutton stimmen mit Apple überein | 74,99 € jährlich, 6,25 € anteilig pro Monat, 30 % Ersparnis. Monatlich 8,99 €. | BESTANDEN | Beide Kaufbuttons und Karten per Bildschirm und Bedienungshilfen geprüft. |
| App verlassen, wieder öffnen und zu Plus wechseln | Europreise und Monatsauswahl bleiben erhalten | KI 8,99 €, Plus 4,99 €. Jahresbeträge ebenfalls unverändert. | BESTANDEN | Lokale Aufnahme `.tmp/wgb9-fix-155/prices-05.mp4`. Kein erneuter Kauf. |

Die Monatsbeträge stimmen mit den deutschen Kaufdialogen aus dem Vorlauf überein. Für die Jahresbeträge gilt der Katalogvergleich.
Die Bildschirmaufnahme unterscheidet den nativen Europreis und den befristeten Ersatzwert nicht.
Die bereinigte Aufnahme `Scrappy-Preise-155.mp4` zeigt ab 00:40 alle vier Beträge.
`Scrappy-OTA-Preise-155.mp4` enthält alle fünf Läufe. Der letzte Lauf beginnt bei 05:44. Beide Dateien liegen im oben genannten lokalen Ordner.
Die damalige Preisregel sperrte nach sieben Tagen widersprüchliche Produkte. Der [Folgelauf](fam-rimn.md) bestätigt die Aufhebung dieser Frist.
Die englische Einkaufsliste verwendet ein Euro-Beispiel. 81 gezielte Tests, Typprüfung, Biome und iOS-Umgebungsprüfung bestanden.
Ohne die zweite Korrektur scheiterten vier gezielte Tests.

## 2026-12-24 03:35 bis 03:36 UTC · Codex · fam-wgb9 · Prüfbilder für alle Laufzeiten

- Physisches iPhone 11 Pro Max, iOS 27.0.1. Agent Device und Bildschirmaufnahme.
- Scrappy 1.0 (155), Profil `production`, Basis `4eec5144` mit lokaler Korrektur. OTA `01a2a61a-a44b-70d3-8c9f-5658cfe259a8`.
- Deutsche Apple-Sandbox und Scrappy-Testhaushalt. Gehostete Supabase und RevenueCat. Dienstversionen nicht erneut geprüft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Reiter öffnen und jede Laufzeit auswählen | Alle vier Bilder zeigen den passenden Kaufbutton in Euro | Plus 4,99 € und 44,99 €. KI 8,99 € und 74,99 €. Alle Aufnahmen haben 1242 × 2688 Pixel. | BESTANDEN | Vier [Originalaufnahmen](../../../../screenshots/app-store/review/subscriptions/) aus der App. Sichtkontrolle und Texterkennung bestanden. Keine Zahlung. |

Die lokale Aufnahme `Scrappy-Europreise-155.mp4` zeigt alle vier Auswahlen.
`Scrappy-Preispruefung-Komplett-155.mp4` enthält alle sechs Läufe. Der letzte Abschnitt beginnt bei 07:24.

## 2026-12-24 03:39 bis 03:42 UTC · Codex · fam-wgb9 · Abgleich der Apple-Anhänge

Die App Store Connect API bestätigte alle vier Aufnahmen aus dem Lauf um 03:35 UTC.
Dieser Abgleich erfolgte serverseitig ohne weitere Gerätebedienung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anhang im Entwurf direkt austauschen | Eurobild hinterlegen | Apple sperrte Löschen und Hochladen mit HTTP 409. | BLOCKIERT | Bestehende Bilder unverändert. |
| Pro Abo die Version aus dem Entwurf lösen, Bild ersetzen und dieselbe Version erneut zuordnen | Alle vier Bilder entsprechen den lokalen Aufnahmen | Alle vier Prüfsummen stimmen überein. Apple meldete viermal `COMPLETE`. | BESTANDEN | [Prüfbilder](../../../app-store/SUBSCRIPTIONS.md). Keine Änderung der Kaufpreise. |
| Nach jedem Bild und abschließend die Versionen prüfen | Alle sieben Einträge und keine Einreichung | Alle sieben Versionen auf `READY_FOR_REVIEW`, `submittedDate` leer | BESTANDEN | Apple bestätigte jede Abo-Version erneut. |
