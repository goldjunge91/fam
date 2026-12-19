# KI-Chat: Asynchron und WebSocket-Streaming

Dieser Plan beschreibt den Umbau des `fam`-Assistenten (`fam-assistant`) auf asynchrone Server-Turns mit WebSocket-Streaming nach dem Clemi-Muster.
Cloudflare Durable Objects liefern den persistenten `/ws`-Hub, während Supabase Postgres den führenden Gesprächs- und Sicherheitszustand hält.

## Verbindliche Rahmenbedingungen

- **Umfang v1:** Diese Modulkarte deckt nur den Chat-Assistenten (`fam-assistant`) ab. Import (`fam-recipe-import`), `fam-cook-from-inventory` und `fam-inventory-capture` bleiben synchron.
- **Transport:** Ein Cloudflare Worker mit `AgentSocketDO` (SQLite Storage Backend, Free Plan) betreibt `/ws` über die WebSocket Hibernation API.
- **Sicherheit vor Geschwindigkeit:** Private Haushalts-Essensregeln verlassen niemals die Server-Grenze. Rezeptentwürfe und Turns mit aktiven Regeln erscheinen erst nach vollständiger Server-Prüfung.
- **Zustandshoheit:** Normalisierte Postgres-Tabellen führen Gespräche, Nachrichten und laufende Turns. Verschlüsseltes MMKV dient als schneller Offline-Lesecache.

## Architekturüberblick

```mermaid
flowchart LR
  App["Expo App (React Query + MMKV)"] -->|"1. POST Async Submit (clientMessageId)"| Gw["Supabase Edge: ai-gateway"]
  Gw -->|"2. Write Turn queued + 202 Accepted"| Pg[("Supabase Postgres + Storage")]
  Gw -.->|"3. waitUntil Background Run"| Prov["OpenRouter / Groq (SSE + Strict JSON)"]
  Gw -->|"4. Validated Check + Signed Push"| Worker["Cloudflare Worker /internal/events"]
  Worker --> DO["AgentSocketDO (per userId, SQLite, Hibernation)"]
  DO -->|"5. Live WS Events (progress, delta, part, completed)"| App
  App -->|"6. auth / ping 30s -> auto-pong"| DO
  App -->|"7. AppState active / Reconnect Catch-up"| Pg
```

## Modulkarte

| ID | Modul | Abhängigkeit | Umfang v1 / Status | Spezifikation |
|---|---|---|---|---|
| `CAP-01` | Serverseitige Konversationen, Nachrichten & Turns | Keine | `specced` | [SPEC-server-conversation-turns.md](SPEC-server-conversation-turns.md) |
| `CAP-02` | Asynchrone Turn-Orchestrierung & gestaffeltes Streaming | `CAP-01` | `specced` | [SPEC-async-turn-orchestration.md](SPEC-async-turn-orchestration.md) |
| `CAP-03` | Cloudflare Worker & Durable Object `/ws`-Hub | `CAP-01`, `CAP-02` | `specced` | [SPEC-cloudflare-ws-hub.md](SPEC-cloudflare-ws-hub.md) |
| `CAP-04` | WebSocket-Client, Event-Bus, Cache-Sync & Session-Resume | `CAP-01`, `CAP-03` | `specced` | [SPEC-realtime-client-cache-sync.md](SPEC-realtime-client-cache-sync.md) |
| `CAP-05` | Erweiterbares `parts[]`-Modell & Streaming-Chat-UI | `CAP-02`, `CAP-04` | `specced` | [SPEC-extensible-parts-chat-ui.md](SPEC-extensible-parts-chat-ui.md) |
| `CAP-06` | Clemi-Zusatzkarten (`choice_card`, `write_receipt`/Undo, Teil-Annahme, `follow_up`, Timer, `nutrition_card`, Votes) | `CAP-05` | `deferred` (Phase 2) | Ausblick in [CAP-05](SPEC-extensible-parts-chat-ui.md#erweiterbarkeit-für-phase-2) |
| `CAP-07` | Asynchroner Umbau weiterer KI-Skills (`fam-recipe-import`, `fam-cook-from-inventory`, `fam-inventory-capture`) | `CAP-02`, `CAP-03` | `deferred` (Phase 2+) | Bewusst außerhalb v1 |

## Interaktives Ablaufmodell

Die Einzeldatei-Visualisierung [streaming-ablauf.html](streaming-ablauf.html) simuliert Verbindungsabbrüche, Hintergrundwechsel, gestaffelte Prüfungen und Credit-Erstattungen interaktiv.

## Kontext-Leitfaden für die Umsetzung (Context Engineering)

Dieses Paket folgt einer festen Lese- und Änderungsreihenfolge, um Token-Budget und Vertragsintegrität zu schützen:

1. **Verbindliche Basisregeln vor jedem Edit:**
   - Projektregeln und ASD-STE100-Stil: [AGENTS.md](../../../AGENTS.md)
   - Domänensprache & Datenschutzgrenzen: [CONTEXT.md](../../../CONTEXT.md)
   - Bestehende KI-Verlässlichkeit: [ai-assistant-reliability/CAPABILITY_MAP.md](../ai-assistant-reliability/CAPABILITY_MAP.md)
2. **Aktive Einstiegspunkte im Codebestand:**
   - App-Chat & UI: [assistant-screen.tsx](../../../src/features/ai-assistant/screens/assistant-screen.tsx), [use-assistant-conversation.ts](../../../src/features/ai-assistant/hooks/use-assistant-conversation.ts), [use-assistant-threads.ts](../../../src/features/ai-assistant/hooks/use-assistant-threads.ts)
   - App-Transport & Cache: [assistant-api.ts](../../../src/features/ai-assistant/data/assistant-api.ts), [assistant-storage.ts](../../../src/features/ai-assistant/data/assistant-storage.ts), [types.ts](../../../src/features/ai-assistant/types.ts), [env.ts](../../../src/lib/config/env.ts), [remote-client.ts](../../../src/lib/backend/supabase/remote-client.ts)
   - Chef-Koch-Übergabe: [chef-koch-screen.tsx](../../../src/features/chef-koch/screens/chef-koch-screen.tsx), [recipe-shopping-mode.ts](../../../src/features/ai-assistant/recipe-shopping-mode.ts)
   - Datenbank-Schemas: [48_assistant_threads.sql](../../../supabase/schemas/48_assistant_threads.sql), [28_ai_usage.sql](../../../supabase/schemas/28_ai_usage.sql), [99_privileges.sql](../../../supabase/schemas/99_privileges.sql)
   - Backend-Gateway: [handler.ts](../../../supabase/functions/ai-gateway/handler.ts), [providers.ts](../../../supabase/functions/ai-gateway/providers.ts), [config.ts](../../../supabase/functions/ai-gateway/config.ts)
3. **Verbindliche Werkzeuge & Prüfpfade:**
   - Schema-Änderungen nur über `supabase/schemas/*.sql` -> `bun run db:diff` -> `bun run db:reset` -> `bun run db:types` -> `bun run test:db <file>`.
   - App-Prüfungen: `bun run typecheck`, `bun run check`, gezielt `bun run test <file>`.
   - Edge-Functions: `bun run check:functions`, gezielt `bun run test:functions <file>`.
   - Unveränderte Verbote: Keine Migrationen von Hand, kein `FlatList`, kein `NativeWind`/`className`, kein `SUPABASE_SERVICE_ROLE_KEY`, keine Dateien unter `/tmp` oder Home-Verzeichnissen, kein verbotener K-Begriff.
