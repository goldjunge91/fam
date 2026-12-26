# Hinweise zur gespeicherten Sitzung

Die App trennt im Hinweis die verschlüsselte Sitzung vom geschützten Schlüssel. Beide Sprachfassungen beschreiben die Ablage richtig.

## 2026-12-26 04:51 bis 04:52 UTC · Codex · fam-gfic · Datenschutz in beiden Sprachen

- Agent Device, iPhone 12 mini im Simulator, iOS 26.2. Scrappy 1.0 (1), development-local.
- Metro mit `8f348e26`, lokalen Änderungen einschließlich KI-Schalter, PostHog und Abo-Abgleich. Nativer Commit unbekannt. Kein veröffentlichtes Update.
- Gehostete Supabase, separates Testmitglied. Keine Änderung der Einwilligung. Keine Transaktion.
- Vorbefund vom 23.12. um 11:09 UTC in [fam-ouhz](fam-ouhz.md). Am 23.12. prüfte Codex beide Texte automatisiert auf `4eec5144`.
- Am 25.12. bestätigte [Build 155](fam-ruy5.11.md) die deutsche Fassung. Die lokale Sitzung nutzt [diesen Speicher](../../../../src/lib/storage/local-supabase-session-storage.ts).

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einstellungen und Datenschutz auf Deutsch öffnen | Geschützte Ablage verständlich | Die App nennt eine verschlüsselte Sitzung auf dem Gerät. Sie nennt den geschützten Schlüsselspeicher für den Schlüssel. | BESTANDEN | Direkte Prüfung der Textansicht. |
| App-Sprache auf Englisch stellen und Datenschutz öffnen | Gleiche Unterscheidung | „The app encrypts your session on this device. The device stores the key in secure storage.“ | BESTANDEN | Geprüft am Simulator. Kein neuer englischer Test auf 155. |
| Ursprüngliche Auswahl Deutsch wiederherstellen und Datenschutz öffnen | Deutsche Fassung wieder sichtbar | Beide Erläuterungen erschienen wieder auf Deutsch. | BESTANDEN | Der Sprachtest in `permissions-privacy-screen.test.tsx` bestand ebenfalls. |
