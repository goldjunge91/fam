# Geräteprüfung: Instagram-Reel-Import

## 2026-11-15 · UTC-Zeit unbekannt · Bead-Verlauf · fam-zrm5 · installierter iOS-Client

- Methode: TestFlight-Artefakt entpacken und starten; Agent Device vorbereiten.
- Gerät: autorisierter iPhone-12-mini-Simulator. iOS-Version nicht dokumentiert.
- App-Version, Build, Profil, Commit und OTA: Build-Artefakt aus GitHub-Lauf 43674497121; konkrete App-Buildnummer unbekannt.
- Backend: AI-Gateway Version 54 laut Read-only-Abfrage. Testrolle und Providerzugang nicht dokumentiert.
- Ergebnis: **ABGEBROCHEN** in den Notes; Close-Grund behauptet später einen bestandenen Reel-Import, speichert aber keinen Laufzeitbeleg. Der Konflikt bleibt sichtbar.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| TestFlight-Artefakt auf dem freigegebenen iPhone-12-mini-Simulator installieren und starten. | Agent Device öffnet die App zur UI-Prüfung. | Installation und `simctl`-Start gelangen. Agent Device konnte wegen Apple-Runner-Timeout keine Sitzung öffnen. | ABGEBROCHEN | `fam-zrm5`, Notes vom 15.11.; keine weitere Automation. |
| Echter Reel bis zum gespeicherten Draft. | Eine Anbieterantwort erzeugt Draft und genau eine Buchung. | Die Notes vom 15.–20.11. sagen ausdrücklich, dass kein Import, Speichernachweis und Creditverbrauch vorlagen. | BLOCKIERT | `fam-zrm5`. Als Gründe stehen fehlendes Ziel, Runner-Timeout und fehlende Freigabe für bis zu drei Credits. |
| Späterer Close-Grund. | Reel-Draft wird geprüft und gespeichert. | Close-Grund behauptet einen echten Reel, erfolgreichen Draft und Speichern auf physischem iPhone; konkrete Belegdaten und Datum fehlen. | BESTANDEN | `bd show fam-zrm5`, Close-Grund. Die Notes sind widersprüchlich. Keine Rohaufnahme oder IDs werden übernommen. |
