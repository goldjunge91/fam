# Serverseitige Konversationen, Nachrichten und Turns

Normalisierte Postgres-Tabellen speichern Konversationen, Nachrichten und laufende Turns dauerhaft auf dem Server.
Der verschlüsselte MMKV-Speicher bleibt ein reiner Offline-Lesecache ohne eigene Schreibhoheit.

[Modulkarte](CAPABILITY_MAP.md) · `server-conversation-turns` · `CAP-01` · Status `specced`

## Begriffe

- **Konversation:** Ein einzelner Chat-Verlauf eines Nutzers in genau einem Haushalt (`assistant_conversations`).
- **Nachricht:** Ein Nutzer- oder Assistenten-Eintrag mit geordneter Inhaltsliste (`parts` in `assistant_messages`).
- **Turn:** Ein einzelner KI-Arbeitslauf zu einer Nutzer-Nachricht mit Status und Sequenzzähler (`assistant_turns`).
- **Idempotenz:** Eine doppelte Anfrage mit derselben `client_message_id` liefert denselben Turn ohne Zweitbuchung.

## Datenmodell und Ablauf

```mermaid
erDiagram
  assistant_conversations ||--o{ assistant_messages : "enthaelt"
  assistant_conversations ||--o{ assistant_turns : "steuert"
  assistant_turns ||--|| assistant_messages : "erzeugt"

  assistant_conversations {
    uuid id PK
    uuid household_id FK
    uuid user_id
    text title
    text title_source
    text model
    uuid active_turn_id
    timestamptz last_message_at
    timestamptz deleted_at
  }

  assistant_messages {
    uuid id PK
    uuid conversation_id FK
    uuid household_id
    uuid user_id
    uuid turn_id
    text client_message_id
    text role
    text language
    jsonb parts
    text model
    timestamptz created_at
  }

  assistant_turns {
    uuid id PK
    uuid conversation_id FK
    uuid household_id
    uuid user_id
    uuid user_message_id FK
    uuid assistant_message_id FK
    uuid request_id
    text client_message_id
    text status
    text phase
    text tool_name
    text stream_policy
    int last_event_seq
    timestamptz last_activity_at
    timestamptz completed_at
  }
```

## Funktionale Anforderungen

1. **Tabellen unter `supabase/schemas/`:**
   - Lege ein deklaratives Schema für `public.assistant_conversations`, `public.assistant_messages` und `public.assistant_turns` an.
   - Erzwinge in `assistant_conversations.title_source` nur die Werte `'default'`, `'server'` und `'user'`.
   - Erzwinge in `assistant_messages.role` nur `'user'` und `'assistant'` und in `language` nur `'de'` und `'en'`.
   - Speichere strukturierte Modellantworten in `assistant_messages.parts` als `jsonb`-Array statt eines starren Flachtextes.
   - Erzwinge in `assistant_turns.status` genau `'queued'`, `'running'`, `'validating'`, `'completed'` und `'failed'`.
2. **Idempotenz und Turn-Sperre (Clemi-Muster):**
   - Ein eindeutiger Index über `(conversation_id, user_id, client_message_id)` auf Benutzernachrichten verhindert doppelte Einträge.
   - Ein partieller eindeutiger Index auf `assistant_turns (conversation_id)` für `status IN ('queued', 'running', 'validating')` erzwingt maximal einen aktiven Turn je Konversation (`TURN_IN_PROGRESS`).
   - `assistant_turns.request_id` (`uuid`) verknüpft den Turn direkt mit [ai_credit_bookings](../../../supabase/schemas/03_households.sql) und `ai_credit_refunds`.
3. **Anhänge über Storage statt JSON-Blob:**
   - [assistant-attachments.ts](../../../src/features/ai-assistant/data/assistant-attachments.ts) lädt Anhänge bis 5 Dateien und 8 MB Gesamtgröße in einen privaten Bucket `assistant-attachments` hoch.
   - Pfadstruktur: `{user_id}/{conversation_id}/{attachment_id}`.
   - `assistant_messages` speichert nur Metadaten (`storagePath`, `mimeType`, `filename`), keine Base64-Rohdaten.
4. **Übergang von `assistant_threads`:**
   - [assistant_threads](../../../supabase/schemas/48_assistant_threads.sql) bleibt während des schrittweisen Rollouts lesbar.
   - Ein Migrationsschritt oder Erstaufruf übernimmt vorhandene Threads eines Nutzers einmalig in die neuen Tabellen.
   - Neue Nachrichten laufen ausschließlich über die normalisierten Tabellen.

## Sicherheit und RLS

- **Strenge Nutzer- und Haushaltsgrenze:** Jede Policy prüft `user_id = (select auth.uid()) AND (select private.is_household_member(household_id))`.
- **Schreibhoheit für Turns:** `authenticated` darf Konversationen lesen, anlegen und weich löschen (`deleted_at`). Nur `service_role` (über Edge Function `ai-gateway` mit Secret API Key) aktualisiert `assistant_turns`, `active_turn_id` und endgültige `assistant`-`parts`.
- **Rechtevergabe in [99_privileges.sql](../../../supabase/schemas/99_privileges.sql):** Setze explizite `REVOKE ALL` und minimale `GRANT`-Regeln für `authenticated` und `service_role`.
- **Datenschutz nach [CONTEXT.md](../../../CONTEXT.md):** Private Essensregeln und persönliche Tracking-Daten gelangen niemals in `assistant_messages.parts` anderer Haushaltsmitglieder.

## Offline-Cache und Synchronisation

- [assistant-storage.ts](../../../src/features/ai-assistant/data/assistant-storage.ts) speichert abgerufene Konversationen und Nachrichten im verschlüsselten Account-Speicher (`getEncryptedAccountStorage(userId)`).
- Beim kalten App-Start füllt der Cache den TanStack-Query-Zustand sofort für schnelle Offline-Anzeige.
- Sobald Netz oder WebSocket aktiv sind, ersetzt der Server-Stand den lokalen Cache. Veraltete lokale LWW-Blobs gewinnen niemals gegen abgeschlossene Server-Turns.

## Schnittstellen (REST / RPC über `supabase-js`)

| Vorgang | Quelle | Vertrag |
|---|---|---|
| Konversationsliste laden | `SELECT` / RPC mit RLS | Sortiert nach `last_message_at DESC`, filtert `deleted_at IS NULL` |
| Konversation mit Nachrichten laden | `SELECT` / RPC (`conversationWithMessages`) | Liefert Metadaten, alle geordneten Nachrichten und `activeTurn` |
| Konversation anlegen | `POST` / Insert `assistant_conversations` | Setzt `title_source = 'default'`, `user_id = auth.uid()` |
| Einzelne oder alle Konversationen löschen | `UPDATE deleted_at` / RPC | Soft-Delete verhindert Konflikte bei noch laufendem Turn |
| Anhänge hochladen | Supabase Storage `assistant-attachments` | RLS prüft `{user_id}` im ersten Pfadsegment |

## Tech-Stack-Verankerung

- Deklarative Schemas in `supabase/schemas/*.sql`, Migration über `bun run db:diff`, Reset über `bun run db:reset`, Typen über `bun run db:types` nach [AGENTS.md](../../../AGENTS.md).
- Typgenerierung aktualisiert ausschließlich [database.types.ts](../../../src/lib/database.types.ts).
- Verschlüsselung nutzt bestehendes [local-account-storage.ts](../../../src/lib/storage/local-account-storage.ts) mit `react-native-mmkv` und `expo-secure-store`.

## Erfolgskriterien

1. Zwei parallele Sendevorgänge mit derselben `client_message_id` erzeugen genau eine Nutzer-Nachricht und genau einen Turn.
2. Zwei verschiedene Anfragen in derselben Konversation im Abstand von 50 ms lassen den zweiten Aufruf mit `TURN_IN_PROGRESS` scheitern.
3. Nutzer B im selben Haushalt kann keine Konversation, Nachricht oder Anhang-Datei von Nutzer A lesen.
4. Im Offline-Start zeigt die App den zuletzt synchronisierten Verlauf ohne Datenverlust.

## Offene Punkte

- Bestätigen, ob bestehende Haushalts-Threads in `assistant_threads` beim Lesen strikt pro `user_id` oder haushaltsweit migriert werden sollen. Empfehlung: pro Ersteller bzw. aktiver `user_id` isolieren.
- Festlegen der Storage-Aufbewahrungsfrist für alte `assistant-attachments` nach Soft-Delete einer Konversation (z. B. 7 Tage).

## Nachweis

```sh
bun run db:diff --check || bun run db:reset
bun run db:types
bun run test:db supabase/tests/
bun run test src/features/ai-assistant/data/assistant-storage.test.ts src/features/ai-assistant/data/assistant-attachments.test.ts
bun run typecheck
bun run check
```
