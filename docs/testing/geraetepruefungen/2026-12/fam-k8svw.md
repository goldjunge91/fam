# Produktionsupdate auf dem physischen iPhone

## 2026-12-30 06:36 bis 06:38 UTC · Codex · fam-k8svw · Installation und Update

- CoreDevice und Expo-Startzähler, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Scrappy 1.0 (167), preview-testflight, da8cc954 laut [GitHub-Lauf](https://github.com/goldjunge91/fam/actions/runs/52672627145).
- Ziel ist das [Produktionsupdate](https://expo.dev/accounts/goldjunge91/projects/fam/updates/81b99166-5482-46d7-a350-accdd4244fa1) für iOS 1.0.
- Basis 307bfe0d mit vier lokalen Telemetriedateien aus 7ac33b34. [Simulator und Serverstand](fam-i3l3a.md).
- Nur Metadaten. Keine App-Anmeldung, keine Supabase-Aktion und kein Kauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Installation und Sperrstatus abfragen | Bekanntes Gerät erreichbar | Entsperrt, Build 167 | BESTANDEN | CoreDevice, erneut um 06:38 UTC |
| Expo-Startzähler abgleichen | 01a2c547-65e5-7911-be58-08ffba79092f gestartet | Letzter Eintrag 01a2c4d9-78b6-7f31-be1f-cb35ace66fa6 mit einem Erfolg und null Fehlern | BLOCKIERT | Der Eintrag stammt von 02:48 UTC. GitHub erzeugte Build 167 erst danach. |

Korrektur zum [vorigen Lauf](fam-i3l3a.md) und zur ersten Zuordnung des Zählers.
Das lokale Bonprotokoll fam-1vbpa vom 30.12. ordnet den früheren Start Build 166 zu.
Der GitHub-Lauf belegt das Profil von Build 167 separat.
[Build 162 startete am 28.12. ein früheres Produktionsupdate](fam-og8pi.md). Der aktuelle Start bleibt offen.

## 2026-12-30 06:39 bis 06:43 UTC · Codex · fam-k8svw · TestFlight und Paketvergleich

- Physisches iPhone 11 Pro Max, iOS 27.0.1, USB, Scrappy 1.0 (167), preview-testflight, da8cc954.
- Agent Device mit XCTest, CoreDevice und App Store Connect. Keine App-Anmeldung und kein Kauf.
- EAS production, Runtime 1.0, gleicher Quellstand wie um 06:36 UTC. Keine Serveränderung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| TestFlight öffnen und Oberfläche auslesen | Liste der Builds sichtbar | XCTest brach zweimal ab | BLOCKIERT | Kein Startfehler von Scrappy. Beide Signaturen der Testautomatisierung sind gültig. |
| TestFlight direkt öffnen | Apple-App läuft | Nach Korrektur der Argumentreihenfolge erfolgreich | BESTANDEN | CoreDevice bestätigte den Prozess. Kein Zugriff auf die Liste. |
| Buildstatus bei Apple lesen | 162 und 167 für interne Tests verfügbar | Beide gültig, nicht abgelaufen, IN_BETA_TESTING | BESTANDEN | App Store Connect. Die Berechtigung des konkreten Geräts bleibt offen. |
| Produktionspaket über EAS abrufen und vergleichen | Exakte Übereinstimmung | HTTP 200, alle 18.271.453 Bytes identisch | BESTANDEN | Vergleich auf dem Mac mit dem lokalen iOS-Export. Kein Startnachweis auf dem iPhone. |

## 2026-12-30 06:44 bis 06:45 UTC · Codex · fam-k8svw · Build 167 beibehalten

- Physisches iPhone 11 Pro Max, iOS 27.0.1, USB, Scrappy 1.0 (167), preview-testflight, da8cc954.
- Wiederholung mit Agent Device 0.20.10, TestFlight und CoreDevice. Kein Start von Scrappy.
- Gleiches Produktionsziel wie um 06:36 UTC. Keine Anmeldung, keine Backend-Aktion und kein Kauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| TestFlight öffnen und Scrappy auswählen | Installierte Version sichtbar | TestFlight zeigt Version 1.0 und Build 167 | BESTANDEN | Zugriff nach den beiden Abbrüchen möglich. |
| Lokale Zuordnung vor einer möglichen App-Prüfung prüfen | Sitzung und Haushalt eindeutig | Dateiname passt zu buyer. Aktive Sitzung und Haushalt bleiben ungeprüft. | ABGEBROCHEN | Nur Dateinamen verglichen. Kein Zugriff auf Kontoinhalte. |
| Build 167 beibehalten und Installation erneut abfragen | Keine Änderung | CoreDevice meldet um 06:45 UTC weiterhin 1.0 (167) | BESTANDEN | Prüfsitzung beendet. Kein Wechsel auf 162, kein Kanalwechsel. |
| Start des Produktionsupdates auf dem iPhone bestätigen | Erfolgreicher Start des Zielpakets | Build 167 bezieht ausschließlich die Vorschau | BLOCKIERT | Der Nutzer behält 167. Der Nachweis erfordert einen Produktionsbuild mit Runtime 1.0. |
