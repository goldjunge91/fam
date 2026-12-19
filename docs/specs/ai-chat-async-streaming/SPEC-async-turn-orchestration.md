# Asynchrone Turn-Orchestrierung und gestaffeltes Streaming

Die Edge Function `ai-gateway` entkoppelt die Annahme einer Chat-Nachricht von der KI-Ausführung und liefert sofort eine Turn-Quittung (`202 Accepted`).
Phasen laufen immer live, während Freitext und Rezeptentwürfe unterschiedliche Sicherheitsgatter vor der Freigabe durchlaufen.

[Modulkarte](CAPABILITY_MAP.md) · `async-turn-orchestration` · `CAP-02` · Abhängigkeit [`CAP-01`](SPEC-server-conversation-turns.md) · Status `specced`

## Begriffe

- **Turn-Quittung:** Die sofortige Server-Antwort mit `turnId`, `conversationId`, `userMessageId`, `assistantMessageId` und Status `'queued'`.
- **Stream-Policy:** Die Server-Regel pro Turn, ob Textdeltas vor Abschluss des Modellaufrufs gestreamt werden (`delta_with_guard` oder `buffered_validated`).
- **Post-Check-Guard:** Die verpflichtende Server-Prüfung auf unerlaubte Rezeptprosa, Essensregeln und Sprachwidersprüche.

## Ablauf und Entscheidungsbaum

```mermaid
sequenceDiagram
  autonumber
  participant App
  participant GW as ai-gateway (Edge Function)
  participant DB as Supabase Postgres
  participant LLM as OpenRouter / Groq
  participant DO as AgentSocketDO (Cloudflare)

  App->>GW: POST fam-assistant (clientMessageId, mode: async_turn)
  GW->>GW: Pruefe JWT, Einkaufswahl (422), Credit-Status (402), Dedup
  alt Turn mit clientMessageId existiert schon
    GW-->>App: 202 Accepted (duplicated: true)
  else Aktiver Turn laeuft bereits
    GW-->>App: 409 TURN_IN_PROGRESS
  else Frei
    GW->>DB: Schreibe user_message + assistant placeholder + turn (queued)
    GW-->>App: 202 Accepted (turnId, status: queued)
    Note over GW: EdgeRuntime.waitUntil(runAssistantTurn)
    GW->>DO: Push agent.turn.progress (loading_context)
    GW->>DB: Lade Haushaltsregeln + buche Credit (request_id)
    GW->>DO: Push agent.turn.progress (calling_tool / writing)
    alt stream_policy == delta_with_guard (Freitext ohne aktive Regeln)
      GW->>LLM: chat/completions (stream: true)
      loop Batch 50-80 ms
        LLM-->>GW: SSE Token-Deltas
        GW->>DO: Push agent.turn.delta (seq++)
      end
      GW->>GW: Post-Check: UnverifiedRecipeProse & LanguageMismatch
      opt Post-Check lehnt Text ab
        GW->>DO: Push agent.part.updated (sicherer Ersatztext)
      end
    else stream_policy == buffered_validated (Rezeptentwurf / aktive Regeln)
      GW->>LLM: Strict JSON Schema / Tool Loop (max 2 Versuche)
      GW->>DO: Push agent.turn.progress (checking_food_rules / retrying_draft)
      GW->>GW: Recheck Regeln + Vorrat (fam-usfv)
      GW->>DO: Push agent.part.updated (gepruefte parts[])
    end
    GW->>DB: Persistiere Message, Turn completed, ai_usage_events
    GW->>DO: Push agent.turn.completed + ggf. conversation.updated
  end
```

## Vorprüfungen vor Buchung (Kostenfrei)

1. **Authentifizierung & Haushalt:** Prüfe JWT, Haushaltsmitgliedschaft und Nachrichtenlänge über [handler.ts](../../../supabase/functions/ai-gateway/handler.ts).
2. **Einkaufswahl-Pflicht ([SPEC-recipe-intent.md](../ai-assistant-reliability/SPEC-recipe-intent.md)):** Erkennt der Vorab-Check einen Kochwunsch ohne `recipeShoppingMode`, antworte sofort mit HTTP `422` (`recipe_shopping_choice_required`) ohne Turn-Anlage und ohne Credit-Buchung.
3. **Credit-Vorprüfung:** Prüfe [get_ai_credit_status](../../../supabase/schemas/03_households.sql). Bei erschöpftem Kontingent antworte sofort mit HTTP `402` (`CREDIT_LIMIT_REACHED`).
4. **Idempotenz (`clientMessageId`):** Existiert bereits ein Turn zur `(conversation_id, user_id, client_message_id)`, liefere denselben Turn-Ack (`duplicated: true`) mit HTTP `202` zurück.
5. **Turn-Sperre:** Blockiere einen weiteren Start bei laufendem Turn in derselben Konversation mit HTTP `409` (`TURN_IN_PROGRESS`).
6. **Annahme:** Lege `user`-Nachricht, leere `assistant`-Nachricht (`parts: []`) und `assistant_turns` (`status: 'queued'`) atomar an, starte `EdgeRuntime.waitUntil(runAssistantTurn(...))` und sende HTTP `202`.

## Gestaffelte Streaming- und Prüfregeln (entschieden)

- **Regel 1 (`agent.turn.progress` immer live):** Jeder Turn sendet sofort Phasenwechsel (`loading_context`, `calling_tool`, `checking_food_rules`, `retrying_draft`, `generating_draft`, `writing`, `validating`) inklusive `toolName` an den WebSocket-Hub.
- **Regel 2 (`delta_with_guard` nur bei Freitext ohne aktive Essensregeln):**
  - Voraussetzung: Intent ist kein neuer Rezeptentwurf, keine gespeicherte Rezeptalternative, und `hasFoodRules(householdFoodRules)` ist `false`.
  - [providers.ts](../../../supabase/functions/ai-gateway/providers.ts) unterstützt einen Streaming-Pfad (`stream: true` mit OpenRouter/Groq SSE-Parser).
  - Das Gateway bündelt eingehende Text-Tokens alle `50` bis `80 ms` in ein `agent.turn.delta`-Event. Jeder Send erhöht `last_event_seq`.
  - Direkt nach Stream-Ende prüft das Gateway den gesamten Text auf unerlaubte Rezeptprosa und Sprachwidersprüche.
  - Schlägt der Post-Check an, überschreibt das Gateway den angezeigten Text sofort per `agent.part.updated`. Bei Totalausfall erstattet es den Credit.
- **Regel 3 (`buffered_validated` bei Rezeptentwürfen und aktiven Essensregeln):**
  - Sobald ein direkter Rezeptentwurf (`json_schema`, `strict: true`), eine Rezeptalternative (`fam-usfv.3`) oder aktive Haushalts-Essensregeln vorliegen, sendet das Gateway keine rohen Modell-Tokens.
  - Das Gateway streamt währenddessen ausschließlich sichere Fortschrittsphasen (`generating_draft`, `checking_food_rules`, `retrying_draft`).
  - Erst nach bestandenem Mengen-, Vorrats- und zweitem Food-Rule-Schnappschuss-Check sendet das Gateway das vollständige `parts[]`-Ergebnis per `agent.part.updated` und `agent.turn.completed`.
  - Keine privaten Essensregeln gelangen in Prompt, Stream oder Fehlerhinweise.

## Abbruch, Timeout und Abrechnung

- **Credit-Buchung genau einmal:** `book_ai_credit` nutzt zwingend `assistant_turns.request_id`. Wiederholungen unter derselben ID buchen niemals doppelt.
- **Shutdown-Schutz (`beforeunload`):** Empfängt Deno das `beforeunload`-Signal (z. B. nahe dem 150s-/400s-Edge-Limit), bricht der Handler offene Provider-Requests ab, ruft idempotent `refund_ai_credit` auf, setzt `assistant_turns.status = 'failed'` (`error_code = 'TURN_TIMEOUT'`) und sendet `agent.turn.failed`.
- **Nutzungs-Logging:** `ai_usage_events` erhält nach Abschluss genau einen Eintrag mit tatsächlichem Modell und Tokenverbrauch.
- **Titel-Erzeugung:** Nach dem ersten erfolgreichen Turn einer Konversation mit `title_source = 'default'` erzeugt das Gateway einen kurzen Kurztitel in `turn.language` und sendet `agent.conversation.updated`.

## Nicht-Ziele und Abgrenzung

- Keine Verlagerung der 6.000+ Zeilen Rezept- und Food-Rule-Logik in den Cloudflare Worker (Free-Plan-CPU-Limit beträgt 10 ms).
- Keine Umstellung von `fam-recipe-import`, `fam-cook-from-inventory` oder `fam-inventory-capture` in v1.

## Tech-Stack-Verankerung

- Laufzeit: Supabase Edge Function `ai-gateway` (Deno 2, `EdgeRuntime.waitUntil`).
- Bestehende Fachmodule in `supabase/functions/ai-gateway/`: `handler.ts`, `providers.ts`, `recipe-intent.ts`, `recipe-result.ts`, `household-food-rule-snapshot.ts`, `food-rule-coverage.ts`, `ingredient-knowledge.ts`, `usage.ts`.
- Signierter Event-Versand an Cloudflare Worker über `AGENT_WS_PUSH_URL` und Secret `AGENT_WS_PUSH_SECRET` (`SUPABASE_SECRET_KEYS`-Muster).

## Erfolgskriterien

1. Der HTTP-Aufruf `POST` für einen normalen Chat-Turn antwortet lokal unter 500 ms mit `202 Accepted`.
2. Freitext ohne aktive Essensregeln liefert messbare `agent.turn.delta`-Events vor `agent.turn.completed`.
3. Bei einem Haushalt mit Allergie-Regel erscheint vor dem positiven Server-Check kein roher Zutatentext im WebSocket-Stream.
4. Ein erzwungener Fehler oder Timeout nach Credit-Buchung erzeugt genau eine Rückerstattung in `ai_credit_refunds` und ein `agent.turn.failed`-Event.

## Offene Punkte

- Abstimmen, ob im `delta_with_guard`-Pfad ein 60-Zeichen-Vorlauf vor dem ersten `turn.delta` als frühe Sprachprüfung genutzt wird, um sichtbare Sprachkorrekturen noch seltener zu machen.
- Prüfen der maximalen Edge-Wall-Clock-Zeit in Staging (Free Plan 150 s vs. Pro 400 s) relativ zum Provider-Timeout in `providers.ts`.

## Nachweis

```sh
bun run check:functions
bun run test:functions ai-gateway/providers_test.ts ai-gateway/handler_test.ts ai-gateway/household-food-rule-handler_test.ts
bun run test:db supabase/tests/20_ai_fair_use.test.sql
```
