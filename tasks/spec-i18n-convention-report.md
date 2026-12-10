# Spec: i18n-Hardcode-Diagnose ohne Rauschen

## Objective

Der i18n-Konventionstest blockiert sichtbare hartcodierte UI-Texte im gesamten
Produktionscode. Wenn ein Fund auftritt, fasst der Diagnoseformatter die Befunde
kompakt und deterministisch zusammen. Maintainer können mit
`I18N_CONVENTION_VERBOSE=1` Einzelbefunde für die Fehlerbehebung anzeigen.

## Commands

- Fokustest: `bun run test test/conventions/i18n-convention.test.ts`
- Formatprüfung: `bun run check`
- Typecheck: `bun run typecheck`

## Project Structure

- `test/conventions/i18n-convention.test.ts` — Verhalten und Ausgabe des
  Konventionstests
- `test/conventions/i18n-convention-support.ts` — AST-Auswertung,
  Validierung und Report-Formatierung
- `tasks/spec-i18n-convention-report.md` — diese fachliche Vereinbarung

## Code Style

Der Report bleibt eine reine Funktion über bereits ermittelte Befunde. Die
Standardausgabe sortiert Kategorien und Pfade stabil; Aggregation erhält keine
nebenläufigen oder globalen Zustände.

```ts
formatHardcodedUiTextReport(references, { detailed: true });
```

## Testing Strategy

- Fixture-artige Formatter-Tests prüfen Gesamtzahl, Kategorien, stabile
  Pfad-Sortierung und die begrenzte Standardausgabe.
- Ein Detailmodus-Test stellt sicher, dass Einzelbefunde lokal weiterhin
  verfügbar sind.
- Bestehende Tests für fehlende Übersetzungen, Placeholder und untestbare
  dynamische Keys bleiben unverändert und müssen weiterhin fehlschlagen, wenn
  der Vertrag verletzt wird.

## Boundaries

- Always: Der vollständige Produktionsscan bleibt blockierend; Diagnoseausgabe
  deterministisch sortieren; fokussierte Jest-Tests ausführen.
- Ask first: Änderungen an Locale-Katalogen, CI-Konfiguration oder der
  Bedeutung harter Validierungsfehler.
- Never: Statische UI-Funde als Warnungen behandeln; bestehende harte Fehler
  abschwächen; vollständige Suite nur für diese Ausgabeänderung starten.

## Success Criteria

- Der normale Testlauf gibt keine Einzelbefunde in großer Zahl aus.
- Die Standardausgabe enthält Gesamtzahl, jede Kategorie und einen stabilen,
  begrenzten Pfadüberblick.
- `I18N_CONVENTION_VERBOSE=1` gibt Einzelbefunde für lokale Diagnose aus.
- Fehlende Übersetzungen, Placeholder-Mismatches, untestbare dynamische Keys
  und statische UI-Funde bleiben testkritisch.
- Fokus-Test, Biome und Typecheck sind grün.

## Open Questions

- Keine; die maximale Anzahl angezeigter Pfade ist eine Diagnosegrenze und kein
  Teil der fachlichen i18n-Validierung.
