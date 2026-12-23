# Geräteprüfung: lokale Registrierung mit Mailpit

## 2026-11-17 · UTC-Zeit unbekannt · Agent nicht genannt · fam-uqat.10 · Registrierung

- Methode: Maestro auf freigegebenem iPhone-12-mini-Simulator; lokaler Dev-Client, lokales Supabase und Mailpit. Sitzungsname `luna-uqat10-runtime` nennt keinen verifizierten Agent.
- OS: in diesem Eintrag nicht genannt.
- App-Version, Build, Profil, Commit und Update: nicht erfasst. Metro 8081 aktiv.
- Backend: lokales Supabase; Auth und Mailpit antworteten mit HTTP 200. Der genaue Supabase-Stand ist nicht genannt.
- Testrolle: lokale synthetische Registrierungsadresse; keine Zugangsdaten protokolliert.
- Ergebnis: **BESTANDEN** für Registrierung, Bestätigung und Dashboard.

| Fall und Schritte | Soll | Beobachtet | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Registrierungslink öffnen | Formular absenden | Zeitüberschreitung vor dem Absenden. | BLOCKIERT | Lauf 064401 in [Maestro](fam-lt99.md) |
| Lokale URL und Mailpit vor Submit prüfen. Formular absenden, E-Mail-Code lesen und eingeben. | Nur lokales Ziel; genau eine passende Bestätigungsmail; Session und Dashboard erscheinen. | URL, Publishable-Key-Präfix und lokaler Status stimmten. Mailpit fand genau eine Nachricht an die exakte Empfängeradresse und einen gelabelten sechsstelligen Code. Lauf 064401 blockierte vor Submit am Link-Timeout. Lauf 064603 war erfolgreich. | BESTANDEN | `fam-uqat.10`, Notes vom 17.11.; `.agents/maestro/2026-11-17_064401`, `_064603`, `_070116`. Ordnerzeiten sind lokale Uhrzeiten. |
| Session und Bestätigung prüfen. | Bestätigter Account mit gültiger lokaler Session und Dashboard. | Genau ein passender Nutzer mit `confirmed`- und `last_sign_in`-Werten. Dashboard-Assertion für „Übersicht“ oder „Overview“ bestand. | BESTANDEN | `fam-uqat.10`. Roh-OTP und Adresse gehören nicht ins Protokoll und wurden ausgelassen. |
