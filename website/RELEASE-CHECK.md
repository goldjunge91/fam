# iOS-Veröffentlichung

Die vier Pflichtseiten antworteten am 22. Dezember 2026 mit HTTP 200. Der Betreiber bestätigte den Eingang der Supportmail.

## Website prüfen

- Starte `bun run check:ios-release`. Der Befehl prüft die Produktionskonfiguration und die vier Pflichtseiten ohne Build.
- Prüfe [Datenschutz](https://scrappy.tozzi-test.de/datenschutz#ki), [AGB](https://scrappy.tozzi-test.de/agb), [Support](https://scrappy.tozzi-test.de/support) und [Impressum](https://scrappy.tozzi-test.de/impressum).
- Der KI-Abschnitt hat genau ein Sprungziel. Datenschutz, AGB und Impressum senden `noindex`.
- Behalte beim nächsten Deployment die `LEGAL_*`-Variablen in Cloudflare bei. Liefere [Worker](worker.ts) und [Datenschutzseite](datenschutz.html) zusammen aus.
- Fehlende Betreiberangaben führen zu HTTP 503. Prüfe dann Name, Straße, Postleitzahl mit Ort und E-Mail-Adresse.
- Prüfe Speicherfristen und [Datenflüsse](../docs/architecture/PRIVACY_LABELS.md) der tatsächlich eingesetzten Dienste. Gateway 141 prüft die KI-Einwilligung.

## Store-Texte prüfen

- Melde dich in der EAS CLI an. Starte `bun run check:ios-release:store` im Projektordner.
- Das Skript ruft `eas metadata:pull` für das Produktionsprofil auf. Es ändert bei Apple nichts.
- Es prüft Namen, Beschreibung, Suchbegriffe und HTTPS-Adressen für Support und Datenschutz in Deutsch und Englisch.
- Es prüft höchstens 100 Byte für Suchbegriffe. Der Werbetext bleibt optional.
- Der Abruf nutzt einen privaten temporären Ordner. Das Skript entfernt ihn anschließend und gibt keine Feldinhalte aus.

Die [Release-Checkliste](../docs/app-store/RELEASE_CHECKLIST_EXTERNAL.md) enthält den Prüfstand und die offenen Freigaben.
Apple führt Version 1.0 im Entwurf. Kein Build ist zugeordnet.
