# Geräteprüfung: Scrappy Plus und KI-Abos

## 2026-12-22 · UTC-Zeit unbekannt · Codex · fam-ruy5.12 · Abo-Ansicht und Sandbox

- Methode: manuelle Sichtprüfung auf iPhone; separate Test Store- und Simulator-Restore-Notiz.
- Gerät: iPhone 11 Pro Max, iOS 27.0.1. Weitere Simulator-Modell- und OS-Angaben fehlen.
- App auf dem iPhone: `fam` 0.0.6 (151), TestFlight. Build 151 gehört nicht zur App-Version 1.0.
- Backend: RevenueCat Test Store wird in einer getrennten Bead-Notiz genannt. Apple-Sandbox-Account, Testrolle und Storefront für den iPhone-Screenshot nicht dokumentiert.
- Ergebnis: **BESTANDEN** für sichtbare Preise und Haushaltsfreigabe. Der spätere Restore aktiver Rechte bestand. Ein deutscher Erstkauf bleibt unbelegt.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Plus-Reiter auf iPhone öffnen und Monats-/Jahrespreis lesen. | Preise werden angezeigt. | Plus zeigte 3,99 USD pro Monat und 39,99 USD pro Jahr. | BESTANDEN | `fam-ruy5.12`, Notes vom 22.12. |
| Deutsches Storefront-Angebot auf iPhone Build 151 prüfen. | DE-Preise und Währung erscheinen. | Der sichtbare Preis war USD. Ein DE-Preis wurde nicht belegt. | BLOCKIERT | `fam-ruy5.12`. Die Storefront dieses TestFlight-Builds ist nicht als Deutschland bestätigt. |
| KI-Reiter und Haushaltsfreigabe ansehen. | Aktive Freigabe ist sichtbar. | KI-Reiter zeigte aktive Haushaltsfreigabe. | BESTANDEN | `fam-ruy5.12`. Kein Kauf oder Restore am iPhone ausgelöst. |
| KI-Kauf im RevenueCat Test Store und Haushaltsfreigabe prüfen. | Testkauf aktiviert die gewählte Gruppe. | Task-Beschreibung sagt, der Test Store habe KI-Kauf und Freigabe bestätigt. | BESTANDEN | Quelle vom 22.12. Prüfzeit unbekannt.; Gerät, Build, Profil und Einzelablauf nicht angegeben. Keine Live-Zahlung. |
| Apple-Sandbox-Restore im Simulator ausführen. | Bereits aktive Entitlements werden wiederhergestellt. | Apple verlangte bei Restore eine Anmeldung. Kein erfolgreicher Restore dokumentiert. | BLOCKIERT | `fam-ruy5.12`, Task-Beschreibung. Keine neue Transaktion im physischen Lauf. |
| Späteren Restore von bereits aktiven Plus- und KI-Berechtigungen auf physischem iPhone mit TestFlight Build 151 prüfen. | Restore stellt bestehende Berechtigungen ohne Erstkauf wieder her. | Build 151 bestätigte Restore für Plus und KI. Es gab keinen Erstkauf und keine neue Transaktion. | BESTANDEN | [Freigabecheckliste](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md), Abschnitt 16. Modell, OS und genauer Laufzeitpunkt stehen dort nicht. Build 151 enthält nicht den aktuellen Restore-Schutz auf `main`. |
