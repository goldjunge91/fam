# Geräteprüfung: KI-Abo nach Kaltstart

## 2026-11-09 · UTC-Zeit unbekannt · Bead-Befund · fam-d5rn.17 · RevenueCat-Entitlement

- Methode: iPhone-12-mini-Simulator; echte Assistant-Anfrage und Kaltstart.
- iOS-Version, App-Version, Build, Profil, Commit und Update: nicht genannt.
- Backend: RevenueCat-Entitlement und Assistant-Gateway; Dienstversionen nicht genannt.
- Testrolle: Testkonto und Testhaushalt; Teststore oder Sandbox-Angabe fehlt.
- Ergebnis: **FEHLGESCHLAGEN** vor dem Fix; spätere Bead-Schließung bestätigt die Kaltstartkorrektur, aber keinen neuen detaillierten Geräteablauf.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Aktives KI-Abo nutzen und Anfrage senden. | Assistant-Zugang ist aktiv. | Zugriff mit 98 Credits; echte Anfrage funktionierte. | BESTANDEN | `fam-d5rn.17`, Live-Simulatorbefund 09.11. |
| App kalt starten und denselben Haushalt öffnen. | Aktives Entitlement bleibt ohne manuelles Restore verfügbar. | App zeigte „AI-Abo erforderlich“. | FEHLGESCHLAGEN | `fam-d5rn.17`. Dies war der ursprüngliche Produktfehler. |
| Käufe manuell wiederherstellen und Assistant öffnen. | Aktive Berechtigung wird bestätigt. | Manuelle Wiederherstellung öffnete Assistant mit 97 Credits. | BESTANDEN | `fam-d5rn.17`. Spätere Close-Begründung sagt, Kaltstart funktioniere; kein neuer Lauf mit Builddaten im Bead. |
