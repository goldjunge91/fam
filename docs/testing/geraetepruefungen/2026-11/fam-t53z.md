# Geräteprüfung: iOS-Hintergrundbeendigung

## 2026-11-13 · UTC-Zeit unbekannt · TestFlight-Nutzerereignisse · fam-t53z · 0xdead10cc

- Methode: Analyse zweier physischer TestFlight-Absturzberichte. Keine erzwungene Abnahme dieses Fixes.
- Gerät: iPhone12,5; iOS 27.0.1.
- Installierte App: 0.0.6, Build 112 und 113. Build 112 stammt aus GitHub-Lauf 43341533344 und SHA-Kurzform `706ae0a`.
- Profil: TestFlight (`preview-testflight` im späteren Buildlauf). Backend und Testrolle: keine App-Backendprüfung dokumentiert.
- Ergebnis: **FEHLGESCHLAGEN** für Hintergrundstabilität auf Build 112 und 113. Die spätere manuelle Abnahme laut Marco bestätigte den Fix, aber dieser Bericht enthält keinen Geräte-Build oder Testablauf.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| App starten und im Hintergrund bleiben lassen, laut TestFlight-Incident vom 13.11. | App hält Datenbank und Synchronisation stabil. | Build 112 wurde nach rund 99 Sekunden mit `0xdead10cc` beendet. | FEHLGESCHLAGEN | `fam-t53z`, Incident-Metadaten. Thread-Dumps identifizierten den Lock-Owner nicht. |
| Zweites physisches Ereignis unter Build 113. | Gleicher Hintergrundfluss bleibt stabil. | Beendigung nach rund 34 Sekunden mit `0xdead10cc`. | FEHLGESCHLAGEN | `fam-t53z`, Incident vom 13.11. Keine aktive SQLite- oder MMKV-Frame-Ursache identifiziert. |
| Nach Source-Fixes: nativen Build und forcierte Suspend-/Accountwechsel-/Outbox-Fälle prüfen. | Kein erneuter Lockabbruch und keine verlorenen Outbox-Änderungen. | Der Bead vermerkt später: Marco bestätigte manuelle physische Abnahme. Konkrete Build-ID, OS, Ablauf und Messwerte fehlen. | BESTANDEN | `fam-t53z`, letzte Notes. Der Bead nennt weiterhin Anforderungen für Release-Beobachtung. |
