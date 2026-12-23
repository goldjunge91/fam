# fam-h4vw · Sichtbare Beschriftung für KI-Einwilligung

## 2026-12-21 · UTC-Zeit unbekannt · Agent nicht genannt · rückwirkend dokumentiert durch Luna

- Bead: `fam-h4vw`. Der Bead ist geschlossen.
- Methode: manuelle iOS-Simulator-Prüfung sowie gezielte App-Tests.
- Gerät: iPhone 12 mini. Betriebssystemversion unbekannt. Simulator ist aus dem Bead-Kontext ableitbar.
- App-Version, Build, Profil, Commit und Update: unbekannt. Der Bead sagt, es gab keinen neuen Build.
- Backend: lokale Datenbank. Testrolle: lokales Testkonto.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Einwilligung im Onboarding, Schritt 6, und unter Einstellungen › Datenschutz öffnen. Zustimmung und Widerruf bedienen. | KI-Schalter hat eine sichtbare und zugängliche Beschriftung. Die lokale Einwilligung speichert Zustimmung und Widerruf. | Die Beschriftung erschien neben dem Schalter. Zustimmung und Widerruf wurden in der lokalen Datenbank bestätigt. | BESTANDEN | `bd show fam-h4vw`: iPhone 12 mini mit bestehendem Client. Zwei Tests waren vor der Korrektur rot; danach waren 23 Tests grün. Typecheck und Biome bestanden. Exakter Laufzeitpunkt und OS fehlen. |

## Geltungsbereich

Der Bead belegt lokale Beschriftung und Datenbankverhalten. Er belegt keinen Produktionsstand oder Store-Build. Der Bead `fam-z6xs` enthält den vorigen Ablauf und dessen ersten erfolglosen Direktaufruf.
