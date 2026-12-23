# fam-z6xs · iOS-KI-Einwilligung

## 2026-12-21 · UTC-Zeit unbekannt · Agent nicht genannt · rückwirkend dokumentiert durch Luna

- Bead: `fam-z6xs`. Der Bead ist geschlossen.
- Methode: manuelle Prüfung mit vorhandenem iOS-Client und lokalem Testkonto.
- Gerät: iPhone 12 mini. Betriebssystemversion unbekannt.
- App-Version, Build, Profil, Commit und geladenes Update: unbekannt. Es entstand kein neuer Build.
- Backend: lokale Datenbank. Testrolle: lokales Testkonto. Weitere Dienstversionen unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Erster Direktaufruf | Ansicht öffnen | Der erste Aufruf reagierte nicht. | FEHLGESCHLAGEN | `fam-z6xs`. Ursache unbekannt. |
| Nach Neustart Einwilligungszustand „Standard“ öffnen, zustimmen, widerrufen, ohne Zustimmung fortfahren, Einstellungen prüfen und App neu starten. | Jede Wahl bleibt sichtbar und der Widerruf sperrt den KI-Zugriff. | Standard, Zustimmung, Widerruf, Fortfahren ohne Zustimmung, Einstellungen und Neustart wurden laut Bead geprüft. Der erste Direktaufruf reagierte nicht. Nach einem Neustart funktionierte der Ablauf mehrfach. | BESTANDEN | `bd show fam-z6xs` nennt lokalen Teststand und Ablauf. Der Bead verweist auf fehlende sichtbare Beschriftung in `fam-h4vw`. Es liegt kein Laufzeitprotokoll mit genauer UTC-Zeit vor. |

## Geltungsbereich

Diese Prüfung belegt den Ablauf auf dem lokalen Testkonto. Sie belegt keine Produktionsdatenbank, keinen Store-Build und keinen Anbieteraufruf. Der Bead nennt eine noch nötige Produktionsmigration. Details stehen in der Bead-Historie.
