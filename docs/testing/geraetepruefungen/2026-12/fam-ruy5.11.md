# Geräteprüfung: Datenschutzansicht

## 2026-12-22 · UTC-Zeit unbekannt · Codex · fam-ruy5.11 · Datenschutz und Tracking-Ansicht

- Methode: manuelle Sichtprüfung der installierten App.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1.
- App: `fam` 0.0.6 (151), TestFlight-Client. Der Client stammt laut Bead von `c23adc98`; er enthält nicht die nachfolgend genannten Änderungen aus `main` `8a312c6e`.
- Backend: nicht geprüft. Testrolle: angemeldeter Testnutzer; keine Einwilligung geändert.
- Ergebnis: **BESTANDEN** für Sichtbarkeit der bestehenden Einstellungen; **BLOCKIERT** für Datenflussprüfung der Version 1.0.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Datenschutz-Einstellungen, Werbeoptionen und Rechtstext-Links öffnen. | Angaben sind sichtbar und verständlich. | PostHog-Einstellung, Werbeoptionen und Links erschienen. | BESTANDEN | `fam-ruy5.11`, Notes vom 22.12. Keine Änderung an Einwilligung. |
| Netzwerkziele mit und ohne Tracking auf dem Release-Kandidaten vergleichen. | Tatsächliche Datenflüsse entsprechen Apple-Angaben. | Kein Netzwerkvergleich für Version 1.0. | BLOCKIERT | `fam-ruy5.11`; installierter Build 151 enthält den neuen KI-Schalter und Manifest-Änderungen von `main` nicht. |
