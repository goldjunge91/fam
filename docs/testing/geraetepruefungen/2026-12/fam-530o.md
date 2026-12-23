# fam-530o · Wechsel zum KI-Angebot per Direktlink

## 2026-12-22 · UTC-Zeit unbekannt · Agent nicht genannt · rückwirkend dokumentiert durch Luna

- Bead: `fam-530o`. Der Bead ist geschlossen.
- Methode: manuelle Prüfung mit installiertem Entwicklungsclient im iOS-Simulator.
- Gerät: iPhone 17 Pro Max Simulator. Betriebssystemversion unbekannt.
- App-Version und Build: unbekannt. Der vorhandene Entwicklungsclient wurde genutzt. Laut Bead entstand kein neuer Build.
- Profil, Commit, Update, Backend und Testrolle: unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Auf dem bestehenden Plus-Bildschirm den KI-Direktlink öffnen. | Die Ansicht wechselt zum KI-Angebot. | Auf iPhone 11 Pro Max mit TestFlight 0.0.6 (151) blieb zunächst Plus aktiv. | FEHLGESCHLAGEN | `bd show fam-530o`, Beschreibung. iOS 27.0.1 laut zugehörigem `fam-ruy5.12`. Dies ist der vor der Korrektur beobachtete Fehler. |
| Plus-Ansicht öffnen, KI-Direktlink nutzen, Standardlink öffnen, Reiter manuell wechseln, KI-Link wiederholen und Wechselbutton prüfen. | Der Reiter folgt bei jedem Aufruf und Wechsel dem aktiven Linkparameter. | Der Bead meldet Plus, KI, Standardlink, manuelle Wechsel, wiederholten KI-Link und Wechselbutton als bestätigt. | BESTANDEN | `bd show fam-530o`: Der Fehler wurde mit vorhandenem Dev Client reproduziert und behoben. Ein Test mit altem Verhalten war rot; mit Korrektur grün. 41 Tests, Typecheck, Biome und `git diff --check` bestanden. |

Der spätere Simulatorpass ist getrennt vom vorherigen physischen Fehler. Er beweist nicht das Verhalten des finalen Store-Builds.
