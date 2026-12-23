# Geräteprüfung: Passwortwiederherstellung

## 2026-11-20 · UTC-Zeit unbekannt · Agent nicht genannt · fam-x7rc.6 · Recovery-Code und App-Link

- Methode: echte Mailosaur-Testmail, Agent Device auf iPhone 12 mini, Maestro-Einzelflow und manuelle App-Prüfung. Sitzungsname `luna-uqat4-maestro-mcp` nennt keinen verifizierten Agent.
- iOS-Version, App-Version, Build, Profil, Commit und OTA: nicht angegeben.
- Backend: gehostetes Supabase-Testkonto und Mailosaur. Android war aus dem aktiven Umfang ausgeschlossen.
- Ergebnis: **BESTANDEN** für Recovery-Code und direkten App-Link bis zum Dashboard. Einige Flow-Wiederholungen blieben instabil.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Neue Recovery-Mail anfordern, sechsstelligen Code in Mailosaur lesen, Code prüfen, neues Passwort speichern und Übersicht öffnen. | Codepfad endet nach Passwortänderung im Dashboard. | Vollständiger iPhone-Flow bestätigt Mail, Code, neues Passwort und Übersicht. | BESTANDEN | `fam-x7rc.6`, finale Nachweise vom 20.11. Keine Adresse, OTP oder Passwort übernommen. |
| Neue Mail mit direktem `fam://`-Link anfordern, Link antippen, Passwort ändern und Übersicht öffnen. | Link öffnet die App und beendet Recovery im Dashboard. | Nach Hosted-Redirect- und App-Startup-Fixes führte direkter Link zu „Neues Passwort“, Speichern und Übersicht. | BESTANDEN | `fam-x7rc.6`, finaler End-to-End-Linknachweis vom 20.11. |
| Echter Maestro-Dateiflow für sign-out-and-relaunch ausführen. | Wiederanmeldung und Session sind stabil. | Runner meldete zunächst unerreichbares Gerät; späterer Flow startete, fand aber den Registrierungs-Entry nicht. | FEHLGESCHLAGEN | `fam-x7rc.6`, Notes vom 20.11. Manuelle Recovery-Belege bestanden separat. |
| Android und Produktions-HTTPS testen. | Android-Linkzuordnung und produktive Website sind bereit. | Laut aktuellem Umfang ausgeschlossen. Kein Android-Lauf. | BLOCKIERT | `fam-x7rc.6`, Scope-Klarstellung. |

Der Bead dokumentiert mehrere falsche Link- und Runner-Zustände vor dem finalen erfolgreichen Lauf. Die frühere Historie bleibt im Bead erhalten.
