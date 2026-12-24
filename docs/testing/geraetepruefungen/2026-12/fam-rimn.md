# Deutsche Abo-Preise ohne Wochenfrist

Scrappy verwendet den geprüften deutschen Ersatzkatalog ohne regelmäßige Erneuerung.
Der Katalog greift nur bei einer falschen Dollarantwort im deutschen Apple Store.

## 2026-12-24 03:45 bis 03:49 UTC · Codex · fam-rimn · Gültigkeit und Abo-Anzeige

- [Vorlauf fam-wgb9](fam-wgb9.md) am 24.12.2026 bis 03:36 UTC. Vier Europreise und Kaufbuttons bestanden mit einer Wochenfrist.
- Die neue Regel entfernt die Frist. Die erneute Geräteprüfung bestätigt das Update und die Beträge.
- Physisches iPhone 11 Pro Max, iOS 27.0.1. Agent Device, Video, Texterkennung und lokale Expo-Startstatistik.
- Scrappy 1.0 (155), Profil `production`, Basis `4eec5144` mit den lokalen Preisänderungen. Keine native Änderung.
- [iOS-Update](https://expo.dev/accounts/goldjunge91/projects/fam/updates/caa6f39b-2cb7-41ed-83d9-b94482015258) `01a2a62a-0935-7a25-8108-75d53fd5b325`, Kanal `production`, Laufzeit 1.0.
- Deutsche Apple-Sandbox und Scrappy-Testhaushalt mit abgelaufenen Abos. RevenueCat und gehostete Supabase. Dienstversionen nicht erneut geprüft.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| App Store Connect mit beiden RevenueCat-Angeboten und hinterlegten Beträgen vergleichen | Alle vier Preise stimmen überein | Plus 4,99 € und 44,99 €. KI 8,99 € und 74,99 €. | BESTANDEN | Kein neuer Preis in den abgerufenen deutschen Preisdaten. |
| Die vorherige Logik mit den neuen Tests prüfen | Tests erkennen die Wochenfrist | Zwei Zeitprüfungen schlugen mit der alten Logik erwartungsgemäß fehl. | BESTANDEN | Isolierte Gegenprobe mit Jest. |
| Sieben Tage und ein Jahr simulieren. Geplanten Preiswechsel vor Kauf simulieren. | Unveränderte Preise bleiben gültig. Ab dem Wechsel sperrt der alte Betrag den Kauf. | Beide Zeitprüfungen und alle weiteren Tests bestanden. | BESTANDEN | 85 Tests, sechs Suiten. Kein Verstellen der Gerätezeit. |
| App zweimal starten, Update prüfen | Download und erfolgreicher Start | HTTP 200, danach ein erfolgreicher Start der neuen Update-ID. Kein Fehlstart. | BESTANDEN | Expo-Startstatistik auf dem iPhone. |
| Plus und KI öffnen. Jeweils Jahr und Monat auswählen. | Nur Eurobeträge auf Karten und Kaufbuttons | Alle vier Beträge stimmen mit dem Apple-Katalog überein. Rabatte von 25 % und 30 %. | BESTANDEN | Kein neuer Kauf. Die Anzeige allein belegt die interne Preisquelle nicht. |

Die [Preisregel](../../../app-store/SUBSCRIPTIONS.md) verwendet native Europreise bevorzugt. Der Ersatzkatalog übernimmt spätere Apple-Änderungen nicht selbstständig.
Bei einer tatsächlichen Preisänderung muss der hinterlegte Betrag mit Apple übereinstimmen.

Lokale Belege unter `/Volumes/Programme/Scrappy-Testvideos/2026-12-24-Build-155/` sind `Scrappy-Preisregel-155.mp4` und `Preisregel.html`.
Das Video zeigt die Beträge ab 00:39. Die interaktive Simulation verwendet die geprüfte Preisfunktion.
