# Antwortsprache je Anfrage

Eine laufende Anfrage behält ihre Sprache bis zur Speicherung.
Ein Sprachwechsel gilt ab der nächsten Anfrage.

[Modulkarte](CAPABILITY_MAP.md) · `assistant-language` · `fam-usfv.6` · Bezug `fam-hi21` · P2

## Vertrag

- Die [App](../../../src/i18n/index.ts#L163) ermittelt die wirksame Sprache bei jeder neuen Anfrage.
- Eine ausdrückliche Auswahl hat Vorrang. Sonst gilt die unterstützte Gerätesprache. Deutsch ist der Rückfall.
- Verwende diese Sprache für Modellanweisung, Antworttext, Vorschläge, Hinweise, Einheiten, Überschriften und Bestandszeilen.
- Binde die [Entwurfsformatierung](../../../src/features/ai-assistant/data/assistant-api.ts#L317) an die Anfrage. Der globale Sprachzustand kann sich inzwischen ändern.
- Bewahre die Antwortsprache zusammen mit der Nachricht. Frühere Nachrichten behalten ihren Inhalt.
- Eine ausdrücklich erneut gesendete Anfrage nutzt die dann aktuelle Sprache. Interne Wiederholungen behalten die ursprüngliche Sprache.

## Modellantwort

Das [Gateway](../../../supabase/functions/ai-gateway/handler.ts#L2573) unterscheidet den Sprachhinweis des Anbieters vom tatsächlich sichtbaren Text.
Die bisherige Normalisierung überschreibt den Hinweis vor der Prüfung.

- Prüfe zuerst die Antwortstruktur. Beurteile nur sichtbare freie Texte und Vorschläge auf klare Sprachwidersprüche.
- Klammere gespeicherte Namen, Titel, reine Mengen und sprachneutrale Kurzantworten aus.
- Ein falsches Sprachfeld allein entwertet korrekten Text nicht. Eine passende Kennzeichnung allein bestätigt keinen widersprüchlichen Text.
- Verwirf eindeutig anderssprachige Vorschläge. Verwende bei eindeutig falschem Haupttext einen belegten lokalisierten Ersatz oder den bestehenden Fehlerpfad.
- Ohne brauchbare Antwort gilt die reguläre Erstattung. Füge keine zweite Buchung oder unbegrenzte Wiederholungen hinzu.
- Der lokale Modelltest nutzt dieselbe Sprachvorgabe. Seine Diagnose darf die tatsächliche Modellausgabe nicht als übersetzt darstellen.
- `fam-jbqx` behandelt ungültige Werkzeugantworten separat. Freitext darf niemals als Werkzeuganweisung dienen.

## Abnahme

| Fall | Erwartung |
|---|---|
| Englische Anfrage bei deutscher App und umgekehrt | Die eingestellte Sprache bestimmt die Antwort. |
| Englischer Text mit falschem Sprachfeld bei englischer App | Der korrekte Text bleibt erhalten. Der [bestehende Test](../../../supabase/functions/ai-gateway/handler_test.ts#L461) bleibt gültig. |
| Deutscher Freitext mit englischem Sprachfeld bei englischer App | Keine ungeprüfte Ausgabe als englische Antwort. Prüfe auch die Gegenrichtung. |
| Sprachwechsel während eines verzögerten Entwurfs | Alter Entwurf vollständig in der Anfragesprache. Nächste Antwort in der neuen Sprache. |
| Wiederöffnung, Produktname „Kartoffeln“ und Angabe „300 g“ | Gespeicherte Nachrichten und Namen bleiben erhalten. Keine Ablehnung wegen neutraler Daten. |

Die Abnahme belegt definierte Sprachfälle. Sie verspricht keine fehlerfreie automatische Erkennung beliebiger Kurztexte.

## Nachweis

Führe die Befehle im Projektstamm aus.

```sh
bun run test src/i18n/index.test.ts src/features/ai-assistant/data/assistant-api.test.ts src/features/ai-assistant/screens/assistant-screen.test.tsx src/features/ai-assistant/data/assistant-storage.test.ts
bun run test:functions ai-gateway/handler_test.ts
bun run typecheck
bun run check
bun run check:functions
```
