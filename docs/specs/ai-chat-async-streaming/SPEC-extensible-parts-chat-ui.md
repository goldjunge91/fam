# Erweiterbares Parts-Modell und Streaming-Chat-UI

Die App ersetzt das starre Antwortobjekt `assistant_reply.v1` durch ein geordnetes `parts[]`-Array nach dem Clemi-Vorbild.
Bestehende `fam`-Vorschläge, Rezeptkarten, die Chef-Koch-Übergabe und `@shopify/flash-list` bleiben vollständig erhalten.

[Modulkarte](CAPABILITY_MAP.md) · `extensible-parts-chat-ui` · `CAP-05` · Abhängigkeit [`CAP-02`](SPEC-async-turn-orchestration.md), [`CAP-04`](SPEC-realtime-client-cache-sync.md) · Status `specced`

## Begriffe

- **Message Part:** Ein einzelner typisierter Inhaltsblock innerhalb einer Assistenten-Nachricht (`text`, `recipe_card`, `proposal`, `suggestions`).
- **Lenient Parser:** Ein Zod-Parser (`parseAgentPartsLenient`), der unbekannte künftige Part-Typen verwirft, statt die Nachricht abstürzen zu lassen.
- **Chef-Koch-Übergabe:** Der Start des Chat-Assistenten mit vorgewählter Kochabsicht aus [chef-koch-screen.tsx](../../../src/features/chef-koch/screens/chef-koch-screen.tsx).

## Datenfluss vom Event zum UI

```mermaid
flowchart LR
  Msg["assistant_messages.parts (jsonb)"] --> Parse["parseAgentPartsLenient (Zod v4)"]
  Delta["WS: agent.turn.delta"] -->|"append text"| PartText["Part: text"]
  Upd["WS: agent.part.updated"] -->|"upsert validated"| PartCard["Part: recipe_card / proposal"]
  Parse --> List["FlashList v2 (AssistantScreen)"]
  TurnProg["WS: agent.turn.progress"] --> Banner["Phasen-Anzeige unter Stream"]
  PartCard --> Actions["use-assistant-proposal-actions.ts"]
```

## Erweiterbares `parts[]`-Vertragsschema (v1)

1. **Aktive Part-Typen in v1 (`src/features/ai-assistant/types.ts`):**
   - `text`: `{ id: string, type: 'text', text: string }` für gestreamte oder geprüfte Textantworten.
   - `recipe_card`: `{ id: string, type: 'recipe_card', recipeReference: AssistantRecipeReference }` bzw. geprüfte Entwürfe (`recipe_proposal.v1`).
   - `proposal`: `{ id: string, type: 'proposal', proposal: AssistantProposal, status: 'pending' | 'accepted' | 'declined' | 'stale' }` für die bestehenden `fam`-Vorschläge `meal_plan_proposal.v1`, `shopping_list_item_proposal.v1`, `shopping_list_proposal.v1` und `ingredient_swap_proposal.v1`.
   - `suggestions`: `{ id: string, type: 'suggestions', items: string[] }` für klickbare Anschlussfragen unter einer Antwort.
2. **Legacy-Adapter:**
   - Ein reiner Mapper wandelt ältere `assistant_threads`-Nachrichten im `assistant_reply.v1`-Format einmalig in `[text, ...recipe_card, ...proposal, suggestions]` um.
   - Ältere Tests und gespeicherte Verläufe bleiben dadurch lesbar.
3. **Resilientes Parsing (`parseAgentPartsLenient`):**
   - Jeder Eintrag in `parts[]` durchläuft `safeParse` mit `.catch(...)` bzw. diskriminierter Typprüfung.
   - Unbekannte Part-Typen fallen leise heraus, ohne eine bestehende Nachricht zu verbergen.

## UI-Anforderungen (Streaming, Barrierefreiheit und `fam`-Designregeln)

- **Virtualisierte Liste:** [assistant-screen.tsx](../../../src/features/ai-assistant/screens/assistant-screen.tsx) nutzt ausschließlich `@shopify/flash-list` v2 (`AGENTS.md`: kein `FlatList`, keine gemischten List-Bibliotheken).
- **Reihenfolge-Logik:** Sortier- und Sichtbarkeitslogik für Nachrichten und Parts liegt in reinen Funktionen außerhalb des JSX für direkte Unit-Tests.
- **Phasen-Anzeige (`TurnProgressBanner`):**
  - Zeigt bei aktivem `activeTurn` eine kompakte einzeilige Statuszeile (`Wird vorbereitet...`, `Bestand wird geprüft...`, `Essensregeln werden geprüft...`, `Schreibt...`).
  - Bei `delta_with_guard`-Freitext erscheinen Tokens fließend oberhalb dieser Statuszeile ohne springende Karten.
  - Bei `buffered_validated` (Rezeptentwurf / aktive Essensregeln) bleibt der Textbereich leer mit sichtbarer Prüfphase, bis `part.updated` den geprüften Inhalt liefert.
- **Unistyles v3 & Design-Disziplin:**
  - Styling nutzt ausschließlich `StyleSheet.create((theme, rt) => ...)` aus `react-native-unistyles` sowie Tokens aus [index.ts](../../../src/components/theme/index.ts) und Primitiven aus [ui.tsx](../../../src/constants/ui.tsx).
  - Keine dekorierten Zusatz-Kartenrahmen, keine grauen Untertitel-Zeilen über Sektionen und keine Em-Dashes in UI-Texten.
  - Für Animationen gilt ausschließlich `react-native-reanimated` bzw. [motion.ts](../../../src/constants/motion.ts).
- **Erhaltene App-Verträge:**
  - `requestRecipeShoppingMode` aus [recipe-shopping-mode.ts](../../../src/features/ai-assistant/recipe-shopping-mode.ts) öffnet den Modus-Dialog weiter kostenfrei vor dem Async-Submit.
  - [assistant-proposal-card.tsx](../../../src/features/ai-assistant/components/assistant-proposal-card.tsx) und [use-assistant-proposal-actions.ts](../../../src/features/ai-assistant/hooks/use-assistant-proposal-actions.ts) behalten ihre Validierung (`fam-assistant-proposal-validation`) und Rückgängig-Pfade unverändert.
  - Die Übergabe aus [chef-koch-screen.tsx](../../../src/features/chef-koch/screens/chef-koch-screen.tsx) nach `/assistant` startet weiterhin nahtlos den passenden Turn.

## Erweiterbarkeit für Phase 2

Das `parts[]`-Schema reserviert bereits saubere Erweiterungspunkte für Phase 2 (`CAP-06`, noch `deferred`), ohne v1-Komponenten zu bauen:

- `choice_card` (Rückfragen mit Auswahl-Buttons + `/choices/:id/select|dismiss`).
- `proposal` Teil-Annahme (`itemIds` pro Tag oder Einzelposition statt nur Gesamtannahme).
- `write_receipt` mit serverseitigem `undo` (`/writes/:id/undo`).
- `follow_up` Aktions-Chips (`prompt` und `open_sheet`).
- `device_action` (`start_timer`) mit lokaler Timer-Benachrichtigung.
- `nutrition_card` und Nachrichten-Bewertung (`/messages/:id/vote`).

## Tech-Stack-Verankerung

- Expo SDK 57, React Native 0.86, React 19.2, `@shopify/flash-list` `2.0.2`, `react-native-unistyles` `3.9.1`, `react-native-reanimated` `4.5.1`.
- RNTL-Komponententests nach Vorgaben in `.agents/rules/react-native-testing-library.md` ohne natives Modul-Chaos.

## Erfolgskriterien

1. Während eines laufenden `delta_with_guard`-Turns aktualisiert sich die Textblase sichtbar vor `agent.turn.completed`, während `Send` blockiert bleibt (`turn_in_progress`).
2. Bei einem Rezeptentwurf erscheinen Phasenhinweise live, aber kein ungeprüfter Rezepttext vor Abschluss des Food-Rule-Checks.
3. Ein gespeicherter Legacy-Thread mit `assistant_reply.v1` rendert inklusive `AssistantProposalCard` fehlerfrei im neuen UI.
4. Eine Testnachricht mit einem unbekannten Phase-2-Part-Typ (`type: 'write_receipt'`) bringt weder Parser noch Liste zum Absturz.

## Offene Punkte

- Für die Streaming-Fortschrittszeile vor der Umsetzung bei Marco anfragen, ob statische Mockups gewünscht sind ([AGENTS.md](../../../AGENTS.md)).

## Nachweis

```sh
bun run test src/features/ai-assistant/screens/assistant-screen.test.tsx src/features/ai-assistant/types.test.ts src/features/ai-assistant/recipe-shopping-mode.test.ts src/features/chef-koch/screens/chef-koch-screen.test.tsx
bun run test test/conventions/unistyles-entry-convention.test.ts test/conventions/flashlist-convention.test.ts
bun run typecheck
bun run check
```
