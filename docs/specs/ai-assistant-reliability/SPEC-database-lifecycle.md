# Lebenszyklus der lokalen Datenbank

Der Verbindungsmanager besitzt den veränderbaren Zustand der SQLite-Verbindung.
Die vorhandenen öffentlichen Funktionen behalten ihr Verhalten.

[Modulkarte](CAPABILITY_MAP.md) · `database-lifecycle` · `fam-usfv.7` · Bezug `fam-bfit` · P3

## Grenze

Der [Manager](../../../src/lib/db/local-client.ts#L374) stellt seinen internen Zustand über `managerState` weiteren Modulfunktionen bereit.
Sechs Methoden leiten Aufrufe an diese Funktionen weiter. Der Befund betrifft die Wartbarkeit.

- Halte Zustand und zustandsändernde Abläufe innerhalb derselben Instanz.
- Entferne den veränderbaren Alias und vermeide Aufrufketten vom Modul zum Manager und zurück.
- Belasse unabhängige Berechnungen außerhalb des Managers. Übergib ihnen nur die benötigten Werte.
- Erhalte öffentliche Signaturen, Fehlerverhalten und die Registrierung für den aktiven Account.
- Bewahre die synchronen Sperren vor dem ersten asynchronen Schritt.
- Ändere weder SQLite-Schema noch Verschlüsselungsverfahren, Migrationen oder Supabase-Verträge.

## Abnahme

- Gleichzeitige Öffnungen desselben Kontexts teilen den laufenden Vorgang. Ein fremder Kontext erhält keine Verbindung.
- Ein Kontowechsel verhindert die spätere Veröffentlichung einer veralteten Verbindung.
- Ein verspäteter Abschluss aus dem Hintergrund schließt keine neue Verbindung eines anderen Kontos.
- Fehlgeschlagene Schließvorgänge bleiben für einen erneuten Versuch erreichbar.
- Löschen sperrt neue Öffnungen unmittelbar und wartet laufende Vorgänge ab.
- Die [Lebenszyklustests](../../../src/lib/db/local-client.test.ts) prüfen beobachtbares Verhalten. Vermeide Tests über die Schreibweise privater Felder.

## Nachweis

Führe die Befehle im Projektstamm aus.

```sh
bun run test src/lib/db/local-client.test.ts src/lib/db/local-client.web.test.ts
bun run typecheck
bun run check
```

Diese Prüfung läuft unabhängig von der Geräteabnahme des Assistant.
