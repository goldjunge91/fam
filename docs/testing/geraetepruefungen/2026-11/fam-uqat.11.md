# Geräteprüfung: iOS-Anmeldung und Passwort-Reset

## 2026-11-18 · UTC-Zeit unbekannt · Agent nicht genannt · fam-uqat.11 · Auth-Journeys

- Methode: Maestro-Einzelflows und manuelle Screenshots auf dem iPhone-12-mini-Simulator. Sitzungsname `luna-uqat4-maestro-mcp` nennt keinen verifizierten Agent.
- OS, App-Version, Build, Profil, Commit und Update: nicht dokumentiert.
- Backend: lokales Supabase und Mailpit. Keine Android-Ausführung.
- Testrolle: lokale synthetische Testkonten. Keine Zugangsdaten oder Codes übernommen.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Falsches Passwort eingeben und absenden. | Sicherer Auth-Hinweis. | `E-Mail oder Passwort stimmt nicht.` erschien. Der Flow lief mit 14 Maestro-Schritten. | BESTANDEN | `fam-uqat.11`, Lauf vom 18.11. |
| Frühe Passwortversuche starten | Eingabe erreichen | Systemdialog oder Linktransport stoppte den Versuch. | ABGEBROCHEN | [Maestro](fam-lt99.md) |
| Früherer Login | Übersicht öffnen | App blieb bei der Anmeldung. | FEHLGESCHLAGEN | [Maestro](fam-lt99.md) |
| Passwort-Reset nach E-Mail-Eingabe starten. Lokale Mailpit-Mail, Code, neues Passwort und Rückkehr zum Dashboard prüfen. | Verifizierter Code führt zu neuem Passwort und Dashboard. | Frühe Läufe stoppten am Systemdialog oder am Link-Transport. Späterer finaler Lauf führte über Recovery-Code, neues Passwort und „Passwort geändert“ zur Übersicht. 26 Commands bestanden. | BESTANDEN | `fam-uqat.11`, Notes vom 18.11. Die genaue OS- und App-Version fehlt. |
| Falsche E-Mail als separaten Flow starten. | Gleiche sichere Fehlerklasse wie falsches Passwort. | Der gemeinsame invalid-login-Subflow wurde geprüft. Die Wrong-email-Variante wurde aus dem vorhandenen Zustand nicht separat gestartet. | BLOCKIERT | `fam-uqat.11`. Kein separater End-to-End-Nachweis. |
| Login mit CLI-Override und Dashboard. | Login endet in Übersicht. | Spätere 32-Command-Sitzung bestätigte Auth HTTP 200, den exakten E-Mail-Wert und Dashboard. Ein früherer Login-Lauf blieb ohne sichtbare Fehlermeldung im Anmeldebildschirm. | BESTANDEN | `fam-uqat.11`, 18.11. Session- und Prozessdetails im Bead. |
| Android-Auth-Flows. | Vergleichbare Android-Prüfung. | Android blieb unangetastet. | BLOCKIERT | `fam-uqat.11`; Android-Folgearbeit ist `fam-uqat.8`. |
