# WebSocket-Client, Event-Bus, Cache-Sync und Session-Resume

Die App übernimmt Clemi's globale WebSocket-Steuerung, den Event-Bus auf TanStack Query, das Stall-Tracking und die nahtlose Session-Fortsetzung.
Bei App-Wechsel oder Reconnect gleicht die App fehlende Server-Ereignisse automatisch gegen Postgres ab.

[Modulkarte](CAPABILITY_MAP.md) · `realtime-client-cache-sync` · `CAP-04` · Abhängigkeit [`CAP-01`](SPEC-server-conversation-turns.md), [`CAP-03`](SPEC-cloudflare-ws-hub.md) · Status `specced`

## Begriffe

- **Event-Bus:** Ein typisierter Verteiler, der geprüfte WebSocket-Events an offene Chat-Hooks und Caches weiterreicht.
- **Cache-Sync:** Die referenzgezählte Anbindung (`retainAgentCacheSync`), die `queryClient.setQueryData` live aktualisiert.
- **Stall-Timer:** Ein clientseitiger Wachhund (`activityAt`), der bei ausbleibenden Events automatisch den Serverstand prüft.
- **Catch-up:** Das gezielte Nachladen von Konversation, Liste und Credit-Status nach Reconnect oder Vordergrundwechsel.

## Client-Lebenszyklus und Zustände

```mermaid
stateDiagram-v2
  [*] --> Disconnected : Nicht angemeldet oder Background
  Disconnected --> Connecting : Session aktiv und AppState active
  Connecting --> Authenticating : onopen -> send auth JWT
  Authenticating --> Connected : auth_ok -> Reset Backoff + Start 30s Ping
  Authenticating --> AuthFailed : auth_error -> Stop Reconnect Loop
  Connected --> Reconnecting : onclose oder Pong-Timeout (10s)
  Reconnecting --> Connecting : Backoff (1s bis 30s, max 10x)
  Connected --> Disconnected : AppState background (Timers loeschen)
  Connected --> Connected : "ping" / "pong" + Events -> applyAgentEvent
```

## Funktionale Anforderungen

1. **WebSocket-Client (`agent-realtime-client.ts`, 1:1 Clemi `createRealtimeClient`):**
   - Öffne eine einzelne Socket-Verbindung gegen `${env.agentWsUrl}/ws?uid=${userId}`, sobald eine gültige Auth-Session besteht.
   - Prüfe vor `connect()` die Sitzung über [remote-client.ts](../../../src/lib/backend/supabase/remote-client.ts) (`getSession` / Refresh falls nötig) und sende bei `onopen` `{ type: 'auth', token }`.
   - Starte bei `auth_ok` ein `30_000 ms`-Intervall, das den Textframe `"ping"` sendet und einen `10_000 ms`-Pong-Timeout setzt.
   - Jeder eingehende Frame (`"pong"` oder gültiges JSON) löscht den laufenden Pong-Timeout.
   - Bei `auth_error` setze `authFailed = true` und schließe ohne automatischen Reconnect.
   - Bei unerwartetem `onclose` plane Wiederverbindungen mit exponentialem Backoff (`1_000 ms` -> `30_000 ms`, maximal `10` Versuche; orientiert an [backoff.ts](../../../src/lib/sync/backoff.ts) bzw. Clemi-Schwellen).
2. **Globaler App-Lifecycle (`useAgentRealtimeSocket`):**
   - Reagiere auf `AppState.addEventListener('change', ...)` abgestimmt mit `startSupabaseAutoRefresh()`.
   - Bei Wechsel nach `'background'` oder `'inactive'`: beende Ping/Pong-Timer und schließe die WebSocket-Verbindung sauber.
   - Bei Rückkehr nach `'active'` und bei jedem `onConnectionChange(true)`: verbinde den Socket, sende `emitAgentSocketReconnected()`, und invalidiere `agentKeys.conversations`, aktive `agentKeys.conversation(id)` und `agentKeys.access`.
3. **Referenzgezählter Event-Bus & Cache-Sync (`retainAgentCacheSync` + `applyAgentEvent`):**
   - Parse jedes JSON-Event mit Zod (`safeParse`). Ungültige Payloads verwerfen wir still mit strukturierter Telemetrie ohne Absturz.
   - Der reine Reducer `applyAgentEvent(currentConversation, event)` verarbeitet:
     - `agent.turn.delta`: prüft `seq > lastAppliedSeq`, hängt `textDelta` an den passenden `text`-Part von `messageId` an (oder legt den Assistenten-Platzhalter an) und aktualisiert `activityAt`.
     - `agent.part.updated`: ersetzt oder ergänzt den passenden strukturierten Part in `messageId`.
     - `agent.turn.completed`: setzt die vollständige finale Server-Nachricht, bewahrt Nutzer-Nachrichten davor, löscht `activeTurn` und aktualisiert `lastMessageAt`. Prüft zusätzlich, ob eine optimistische `userMessage` fehlt (`isUserMessageMissing`) und stößt dann sofort einen Refetch an.
     - `agent.turn.failed`: löscht `activeTurn`, hinterlegt Fehlercode/Hinweis und invalidiert bei Erstattung `agentKeys.access`.
     - `agent.conversation.updated`: aktualisiert `title` im Detail-Cache und invalidiert die Konversationsliste.
   - Synchronisiere abgeschlossene Updates im Hintergrund in den verschlüsselten MMKV-Lesecache ([assistant-storage.ts](../../../src/features/ai-assistant/data/assistant-storage.ts)).
4. **Optimistisches Senden & Stall-Tracking (`use-assistant-conversation.ts`):**
   - Erzeuge vor `POST` eine eindeutige `clientMessageId` (`expo-crypto` `randomUUID()`). Bei manuellem Retry eines fehlgeschlagenen Sendevorgangs verwende dieselbe `clientMessageId`.
   - Schreibe die optimistische Nutzer-Nachricht und einen Platzhalter-`activeTurn` (`status: 'queued'`, `activityAt = Date.now()`) direkt in den TanStack-Query-Cache.
   - Ein Stall-Wachhund überwacht `activityAt`:
     - Bleiben Fortschritt und Deltas `15_000 ms` aus, lädt die App einmalig den Server-Turn aus Postgres nach.
     - Erkennt `isTurnAnswered(messages, userMessageIds)` bereits eine finale Antwort oder steht DB-`status` auf `completed`/`failed`, löst die App den Spinner sofort auf.
     - Nach `90_000 ms` ohne Aktivität beendet der Client den Wartestatus lokal. Der Nutzer kann danach erneut abrufen oder senden.
5. **Session-Resume & `composerMode`:**
   - Ein Zustandsspeicher (`useAgentSessionStore`, Zustand + verschlüsseltes MMKV) merkt sich `activeConversationId` und `lastActivityAt` pro Account.
   - `getResumableConversation` öffnet beim App-Start innerhalb von 30 Minuten das letzte Gespräch.
   - Nach Ablauf (`shouldStartNewConversation`) oder nach „Neuer Chat“ startet ein leerer Verlauf.
   - Berechne `composerMode` deterministisch: `'ready' | 'turn_in_progress' | 'offline' | 'credit_limit' | 'message_too_long'`.

## Nicht-Ziele und Abgrenzung

- Keine parallele Ersetzung von [realtime.ts](../../../src/lib/sync/realtime.ts) für Haushalts-Inventar (`postgres_changes`). Beide Kanäle bleiben fachlich getrennt.
- Keine Offline-Outbox-Warteschlange für KI-Prompts: KI-Anfragen im Modus `'offline'` bleiben im Composer gesperrt, bis wieder Netz besteht.

## Tech-Stack-Verankerung

- TanStack Query v5 (`@tanstack/react-query` `^5.102.3`), Zustand v5 (`^5.0.15`), Zod v4 (`^4.4.3`), `expo-crypto`, `react-native` `AppState` & `WebSocket` nach Expo-SDK-57-Dokumentation.
- Verschlüsselte Persistenz über [local-account-storage.ts](../../../src/lib/storage/local-account-storage.ts).

## Erfolgskriterien

1. Ein Sendevorgang während `AppState` `'background'` kurz danach zeigt nach Rückkehr in `'active'` ohne manuelles Reload die vollständige Server-Antwort.
2. Doppeltes Tippen auf Senden oder eine erneute Anfrage vor `turn.completed` ist durch `composerMode = 'turn_in_progress'` blockiert.
3. Ein WebSocket-Abbruch während laufenden Deltas löst Backoff-Reconnect plus Catch-up aus; verpasste Deltas werden durch `turn.completed` aus Postgres lückenlos ersetzt.
4. `auth_error` beendet die Reconnect-Schleife sofort nach 1 Versuch.

## Offene Punkte

- Abstimmen des Zeitfensters für `shouldStartNewConversation` (Vorschlag: 30 Minuten).
- Festlegen der Lückenschließung bei Reconnect: vollständiger Postgres-Refetch ab `completed` (Vorschlag v1) statt Delta-Replay.

## Nachweis

```sh
bun run test src/features/ai-assistant/hooks/use-assistant-conversation.test.ts src/features/ai-assistant/data/assistant-api.test.ts src/features/ai-assistant/hooks/use-assistant-threads.test.ts
bun run typecheck
bun run check
```
