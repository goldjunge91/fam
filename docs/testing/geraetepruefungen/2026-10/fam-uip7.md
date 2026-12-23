# Offline-Einkauf auf zwei Geräten · fam-uip7

Codex hat den historischen Nachweis am 23.12.2026 unter `fam-lt99` erfasst. Es gab keinen neuen Test.
Quelle ist die Bead-Akte `bd show fam-uip7` mit den verfügbaren Notizen, Kommentaren und Abschlussgründen.
Das Datum der Akte ersetzt keine unbekannte Prüfzeit. Weitere Verweise auf denselben Ablauf zählen nicht als neue Läufe.

## Aktenstand 2026-10-05 · UTC-Prüfzeit unbekannt · fam-uip7 · Offline-Einkauf auf zwei Geräten

- Nutzerprüfung auf zwei Geräten und separater Protokollbefund.
- Ohne ausdrückliche Angabe bleiben Prüfdatum, Prüfer, Methode, Gerät, Betriebssystem, App-Version, Build, Profil und Commit unbekannt.
- Das gilt auch für Updates, lokale Änderungen, Testrolle und Backend.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zweites Gerät trennen, Artikel anlegen, Einkauf abschließen, Haltbarkeitsdatum setzen und wieder verbinden | Änderungen erscheinen auf Gerät zwei | Der Nutzer bestätigte die übertragenen Änderungen. | BESTANDEN | fam-uip7 · Kein Nachweis einer Zustellung an PostHog |
| Lokale Ereigniserfassung ohne Netz prüfen | Lokale Erfassung bleibt nutzbar | Die App rief die Erfassung auf. Die Aufnahme zeigte keine Fehlereinblendung. | BESTANDEN | fam-uip7 · Kein Nachweis einer Zustellung an PostHog |
