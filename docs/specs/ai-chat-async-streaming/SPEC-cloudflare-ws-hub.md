# Cloudflare Worker und Durable Object WebSocket-Hub

Ein Cloudflare Worker mit `AgentSocketDO` stellt den persistenten Endpunkt `/ws` im Free Plan bereit.
Die WebSocket Hibernation API beantwortet Herzschläge ohne Rechenzeit und verteilt signierte Chat-Events in unter einer Millisekunde.

[Modulkarte](CAPABILITY_MAP.md) · `cloudflare-ws-hub` · `CAP-03` · Abhängigkeit [`CAP-01`](SPEC-server-conversation-turns.md), [`CAP-02`](SPEC-async-turn-orchestration.md) · Status `specced`

## Begriffe

- **Durable Object (DO):** Eine zustandsbehaftete Cloudflare-Instanz mit genau einer eindeutigen Instanz pro `userId`.
- **Hibernation:** Der Ruhezustand eines Durable Objects bei offenen WebSockets ohne aktive Compute-Abrechnung.
- **Auto-Response:** Eine Edge-Regel (`ping` -> `pong`), die Herzschläge beantwortet, ohne das Durable Object aufzuwecken.

## Verbindung und Auth-Handshake

```mermaid
sequenceDiagram
  autonumber
  participant App as Expo App (/ws Client)
  participant Edge as Cloudflare Worker
  participant DO as AgentSocketDO (per userId)
  participant GW as Supabase ai-gateway

  App->>Edge: GET /ws?uid={userId} (Upgrade websocket)
  Edge->>DO: Route via getByName(uidHint)
  DO-->>App: 101 Switching Protocols (Hibernation aktiv)
  App->>DO: { type: "auth", token: "{supabase_jwt}" }
  DO->>DO: Pruefe Signatur, Ablaufzeit und claims.sub === uidHint
  alt Token gueltig
    DO-->>DO: ws.serializeAttachment({ authenticated: true, userId, exp })
    DO-->>App: { type: "auth_ok" }
  else Token ungueltig oder abgelaufen
    DO-->>App: { type: "auth_error", code: "unauthorized" }
    DO-->>App: Close 4001
  end
  loop Alle 30s (App aktiv)
    App->>Edge: "ping"
    Edge-->>App: "pong" (Auto-Response, DO bleibt im Ruhezustand)
  end
  GW->>Edge: POST /internal/events + X-Agent-Hub-Signature
  Edge->>DO: Relay an AgentSocketDO.getByName(userId)
  DO-->>App: JSON Event (nur an authentifizierte Sockets)
```

## Architektur und Free-Plan-Grenzen

- **Ablageort:** Eigenes isoliertes Worker-Paket unter `workers/agent-ws/` mit eigener `wrangler.jsonc` und `package.json`, getrennt von nativen App-Abhängigkeiten.
- **SQLite-Backend (zwingend für Free Plan):** `wrangler.jsonc` deklariert `migrations: [{ "tag": "v1", "new_sqlite_classes": ["AgentSocketDO"] }]` gemäß [Durable-Objects-Skill](../../../.agents/skills/durable-objects/SKILL.md).
- **Hibernation und Auto-Pong:**
  - Der Konstruktor registriert `this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"))`.
  - Eingehende Verbindungen akzeptiert die Instanz ausschließlich über `this.ctx.acceptWebSocket(server)`.
  - Verbindungsdaten (`authenticated`, `userId`, `exp`) speichert `ws.serializeAttachment(...)`, damit ein Aufwachen nach Hibernation den Zustand behält.
- **Tages- und CPU-Schutz im Free Plan:**
  - Free-Plan-Grenzen betragen 100.000 Requests/Tag, 13.000 GB-s/Tag, 100.000 SQLite Row Writes/Tag und 10 ms CPU pro Request.
  - Das Durable Object führt weder Datenbank-Polling noch Provider-Aufrufe noch lange JSON-Validierungen durch.
  - `ai-gateway` bündelt Textdeltas auf 50 bis 80 ms, bevor ein Push an `/internal/events` geht. Das reduziert Requests drastisch.
  - Für `getWebSockets()` hält ein einzelner Event-Relay die CPU-Zeit unter 1 ms.
  - Ohne verbundenen Socket verwirft `/internal/events` den Push fehlerfrei (`204 No Content`), da Postgres bereits alle Daten für Catch-up hält.

## Sharding und Handshake-Sicherheit

1. **Sharding pro Nutzer (`userId`):**
   - Vermeide ein globales Single-DO. Die App öffnet `/ws?uid=<userId>` mit einem reinen Routing-Hinweis.
   - Der Worker leitet den Upgrade-Request an `env.AGENT_SOCKET_DO.getByName(uidHint)`. Der Socket startet als `authenticated: false`.
   - Innerhalb von 10 s sendet die App `{ type: 'auth', token }` mit dem Supabase-JWT.
   - Das DO prüft JWT-Signatur, Ablaufzeit und `claims.sub === uidHint`. Bei Fehlschlag folgt `auth_error` mit Close-Code `4001`.
   - Ein DO-Alarm (`setAlarm`) trennt unauthentifizierte Sockets nach 10 s automatisch.
   - Die JWT-Prüfung nutzt gecachte Supabase-JWKS-Keys ohne Datenbank-Roundtrip pro Event.
2. **Signierter interner Push (`POST /internal/events`):**
   - Nur `ai-gateway` kennt `AGENT_WS_PUSH_SECRET`.
   - Der Worker prüft Zeitstempel und HMAC-SHA256-Signatur (`X-Agent-Hub-Signature`), bevor er an `AGENT_SOCKET_DO.getByName(payload.userId)` weiterleitet.
   - Die App hat niemals Zugriff auf `/internal/*` oder das Push-Secret.

## Event-Vertrag (Zod, angelehnt an Clemi)

Jeder WebSocket-Frame außer `"ping"` / `"pong"` und `"auth_ok"` / `"auth_error"` besitzt ein typisiertes JSON-Schema:

| Event-Typ | Pflichtfelder im `payload` | Zweck |
|---|---|---|
| `agent.turn.progress` | `conversationId`, `turnId`, `seq`, `phase`, `toolName?` | Zeigt aktuelle Server-Phase live an |
| `agent.turn.delta` | `conversationId`, `turnId`, `messageId`, `seq`, `partId`, `textDelta` | Hängt gebündelten Freitext-Delta an |
| `agent.part.updated` | `conversationId`, `turnId?`, `messageId`, `seq?`, `part` | Ersetzt oder ergänzt einen strukturierten Part (`proposal`, `recipe_card`, sicherer Text) |
| `agent.turn.completed` | `conversationId`, `turnId`, `seq`, `message` | Finalisiert Assistenten-Nachricht und löscht `activeTurn` |
| `agent.turn.failed` | `conversationId`, `turnId`, `seq`, `errorCode`, `message?`, `refunded` | Beendet `activeTurn` mit sauberer Fehler- und Erstattungsmeldung |
| `agent.conversation.updated` | `conversationId`, `title` | Aktualisiert Titel in Liste und Detailansicht |

## Lokale Entwicklung und Betrieb

- **Lokal:** `wrangler dev --port 8787` startet den `/ws`-Hub parallel zu `supabase start` (Port 54321).
- **Konfiguration:** Die App liest `EXPO_PUBLIC_AGENT_WS_URL` über [env.ts](../../../src/lib/config/env.ts) (optionaler Fallback auf Reconnect/Polling, falls unkonfiguriert).
- **Fehlertoleranz bei Free-Limit oder Ausfall:** Wenn Cloudflare ein Tageslimit erreicht oder `/internal/events` fehlschlägt, speichert `ai-gateway` den Turn-Fortschritt trotzdem in Postgres. Die App lädt den Stand beim Stall-Check oder Reconnect über `CAP-04` nach.

## Tech-Stack-Verankerung

- Runtime: Cloudflare Workers + Durable Objects (`cloudflare:workers`), `new_sqlite_classes`, WebSocket Hibernation API.
- Konfiguration & Deploy: `wrangler` (bereits im Root-Repo [package.json](../../../package.json) vorhanden).
- Tests: Cloudflare Vitest Integration (`@cloudflare/vitest-pool-workers`) im Worker-Unterordner.

## Erfolgskriterien

1. Ein offener Leerlauf-Socket beantwortet `"ping"` mit `"pong"`, ohne das Durable Object aufzuwecken.
2. Ein Push über `/internal/events` erreicht alle offenen Sockets genau dieser `userId`, niemals fremde Nutzer.
3. Ein ungültiges oder manipuliertes JWT erhält `auth_error` (`4001`) und öffnet keinen gültigen Kanal.
4. Nach simulierter Hibernation übersteht `ws.deserializeAttachment()` den nächsten Push ohne erneutes `auth`.

## Offene Punkte

- Abstimmen, ob lokale Entwickler für `wrangler dev` ein optionales Fallback-Flag ohne laufenden Cloudflare-Worker erhalten sollen.
- Prüfen der JWT-Prüfart je Umgebung: asymmetrische JWKS gegen gehostetes Supabase gegenüber HS256-Secret bei lokalem `supabase start`.

## Nachweis

```sh
# Im Verzeichnis workers/agent-ws:
bun run --cwd workers/agent-ws test
bun run --cwd workers/agent-ws typecheck
```
