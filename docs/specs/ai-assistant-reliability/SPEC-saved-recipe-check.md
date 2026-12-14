# Bestandsauskunft zum ausgewählten Rezept

Eine Bestandsfrage zeigt immer das zulässige Original mit seinen belegbaren Mengen.
Eine geprüfte Alternative kann diese Auskunft ergänzen.

[Modulkarte](CAPABILITY_MAP.md) · `saved-recipe-check` · `fam-usfv.3` · Bezug `fam-x3ld`, `fam-kmk9` · P1

Voraussetzungen sind [Anfrageart](SPEC-recipe-intent.md) und [Vorratsabdeckung](SPEC-inventory-coverage.md).
Das [interaktive Beispiel](bestandsauskunft.html) erläutert die Entscheidung für eine einzelne Zutat.

## Auswahl und Auskunft

- Die Anfrage bezieht sich ausdrücklich auf das geöffnete Haushaltsrezept und dessen Bestand.
- Das Gateway bestätigt Mitgliedschaft, Seitenbezug, Rezeptidentität, vollständige Positionen und anwendbare Lebensmittelregeln.
- Eine fremde, gesperrte oder strukturell unvollständige Quelle darf keine Rezeptdaten offenlegen.
- Verwende ausschließlich die gespeicherten Zutaten und Originalmengen. Übernimm keine Ersatzmengen aus Modelltext.
- Zeige pro Position Bedarf, vergleichbaren Vorrat, belegte Fehlmenge oder den konkreten Grund für Unsicherheit.
- Behalte Positionen ohne Menge oder belegte Umrechnung. Ein fehlender Produktlink allein entwertet zulässige [Importpositionen](SPEC-recipe-component-contract.md) nicht.
- Beide Einkaufsmodi erlauben die Auskunft. Im Vorratsmodus benennt sie Fehlmengen sachlich und fordert keinen Einkauf.
- Eine neue Empfehlung im Vorratsmodus benötigt weiterhin ausreichende Nachweise für alle Zutaten.

## Alternative

Bei fehlendem oder unsicherem Vorrat darf eine passende Alternative aus derselben Anfrage folgen.
Sie darf aus einem erlaubten gespeicherten Rezept oder einem geprüften neuen Entwurf stammen.

- Prüfe jeden Kandidaten gegen den freigegebenen Vorrat, seine Mengen, Einheiten, Ausschlüsse und die geltenden Lebensmittelregeln.
- Alle Zutaten benötigen ausreichende Mengen. Bei aktiven Regeln genügt ein allgemeiner Warnhinweis nicht als Freigabe.
- Die Ausgabe mit Hinweis bei ungeklärter Unverträglichkeit gilt nur für direkte Neuentwürfe. Sie gilt weder für Original noch Alternative.
- Bei aktiven Regeln kommen nur vollständig geprüfte gespeicherte Alternativen infrage.
- Ohne aktive Regeln prüfe erzeugte Alternativen wie [Vorratsentwürfe](SPEC-recipe-quality.md). Die einmalige Korrektur gilt ausschließlich für direkte Neuentwürfe.
- „Alternative nur aus Eiern und Butter“ beschränkt die Alternative. Die Bestandsauskunft zum Original bleibt erhalten.
- Prüfe einfache „nur aus“-Listen gegen die Zutatenliste, wenn alle genannten Produkte eindeutig im Vorrat stehen.
- Verwirf unbelegte Kandidaten und Modellprosa. Eine unbrauchbare Alternative entwertet die zulässige Originalauskunft nicht.
- Verwende keinen zusätzlichen Anbieteraufruf allein für die Alternative. Speichere oder übernimm keine fachliche Änderung.
- Behalte den Originaltreffer an erster Stelle. Kennzeichne den Zusatz eindeutig als Alternative.
- Prüfe die Reihenfolge auch nach erneutem Öffnen. Ältere Clients müssen mindestens die vollständige Originalauskunft erhalten.

## Abrechnung und Fehler

| Ergebnis | Erwartung |
|---|---|
| Prüfbares Original mit ausreichendem Bestand | Erfolg mit einer regulären Buchung |
| Original mit Fehlmenge oder Unsicherheit und geprüfter Alternative | Erfolg mit derselben einzelnen Buchung |
| Original mit Fehlmenge oder Unsicherheit ohne zulässige Alternative | Erfolg mit einer regulären Buchung, keine Erstattung |
| Neuer Rezeptwunsch ohne geeigneten Vorrat | Weiterhin keine ungeprüfte Empfehlung. Bereits erfolgte Buchung gemäß Fehlerpfad erstatten. |
| Fremdes oder nicht verfügbares Original vor der Buchung | Bestehende Ablehnung ohne Anbieteraufruf oder Buchung |
| Echter Fehler nach Buchung ohne nutzbare Antwort | Bestehende Fehlerbehandlung mit einmaliger Erstattung |

Die Anfrage-ID verbindet Buchung und Erstattung.
Interne Wiederholungen dürfen keine zweite Buchung erzeugen.
Eine geänderte Regelgrundlage darf keine veraltete Antwort freigeben.

## Abnahme

- Teile den bisherigen [Test zur Rezeptseite](../../../supabase/functions/ai-gateway/handler_test.ts#L2479) nach Absicht.
- Ersetze die erwartete Ablehnung nur bei der ausdrücklichen Auskunft zum gewählten Rezept.
- Erhalte die Ablehnung ungeeigneter Empfehlungen, fremder Rezepte und widersprüchlicher Zutatenwünsche.
- Belege 300 g Bedarf, 125 g Vorrat und 175 g Fehlmenge in beiden Modi.
- Öffne den Auflauf und frage „What ingredients are still missing for this casserole?“. Prüfe die Mengen dieses Rezepts nach der Einkaufswahl.
- Frage auf derselben Rezeptseite „Habe ich genug Kartoffelsalat im Vorrat?“. Prüfe die Kartoffelsalatmenge ohne Einkaufswahl und Auflaufkarte.
- Wiederhole die Produktprüfung mit „How many eggs are in the pantry?“ und „Is there milk in stock?“.
- Prüfe fehlende Gewürzmengen und Stück gegenüber Kilogramm ohne belegte Umrechnung.
- Prüfe gespeicherte, erzeugte, fehlende und regelwidrige Alternativen. Vergleiche Original, Anbieteraufrufe und Buchungen.
- Die [App](../../../src/features/ai-assistant/data/assistant-api.ts) darf einen Entwurf nicht anstelle der Bestandsauskunft formatieren.

## Nachweis

Führe die Befehle im Projektstamm aus.

```sh
bun run test:functions ai-gateway/handler_test.ts ai-gateway/context-loader_test.ts
bun run test src/features/ai-assistant/data/assistant-api.test.ts src/features/ai-assistant/screens/assistant-screen.test.tsx
bun run typecheck
bun run check
bun run check:functions
```

Bei Änderungen an Buchungen prüfe zusätzlich lokal mit `bun run test:db supabase/tests/20_ai_fair_use.test.sql`.
Der Plan setzt keine Änderung der [Buchungsfunktionen](../../../supabase/schemas/03_households.sql) voraus.
