# fam-87kd · KI-Kurztext und Datenschutzhinweis

## 2026-12-21 · UTC-Zeit unbekannt · Agent nicht genannt · rückwirkend dokumentiert durch Luna

- Bead: `fam-87kd`. Der Bead ist geschlossen.
- Methode: manuelle Prüfung im iOS-Simulator; gezielte App- und Website-Tests.
- Gerät: iOS-Simulator. Modell und Betriebssystemversion unbekannt.
- App-Version, Build, Profil, Commit und Update: unbekannt. Kein neuer Build laut Bead.
- Backend und Testrolle: unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Deutsche und englische KI-Kurztexte in beiden Ansichten prüfen. Den Link zur KI-Erklärung öffnen. | Beide Sprachen erklären KI kurz und verweisen auf `/datenschutz#ki`. | Der Bead meldet Texte und Verweise in Deutsch und Englisch in beiden Ansichten. Die iOS-Simulatoransicht wurde geprüft. | BESTANDEN | `bd show fam-87kd`: 35 App-Tests und sechs Website-Tests bestanden. Der öffentliche Website-Aufruf lieferte HTTP 503; die Live-Zielseite ist daher nicht bestätigt. Modell, OS und App-Build fehlen. |

## Geltungsbereich

Die Prüfung bestätigt Text und Link in der geprüften App-Ansicht. Sie bestätigt nicht, dass die öffentliche Datenschutzseite erreichbar war. Der Bead verweist dafür auf `fam-zrsz`.
