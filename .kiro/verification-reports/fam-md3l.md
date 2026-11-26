Der Screen mischt fünf Fachabläufe mit UI-Komposition und mehreren Seiteneffekten.
Die ursprüngliche Vier-Hooks-Annahme ist deshalb zu grob und teilweise bereits überholt.

# Prüfbericht fam-md3l

## Auftrag und Grenzen

- Geprüft wurde ausschließlich der Bead `fam-md3l`.
- Die Prüfung war eigenständig und read-only.
- `bd prime` und `bd show fam-md3l` liefen erfolgreich.
- `fam-md3l` ist offen.
- `origin/main` steht bei `3d27a98a`.
- Es gibt keinen passenden offenen Pull Request.
- Das Arbeitsverzeichnis enthielt bereits Änderungen.
- Diese Prüfung hat keine bestehenden Änderungen berührt.
- Es wurden keine Quellcode-, Test- oder Bead-Dateien geändert.
- Es wurden kein Build und keine Testsuite ausgeführt.
- Der einzige Schreibzugriff dieser Prüfung ist diese Datei.

## Urteil

Das Problem ist real. Der Screen bündelt mehrere fachliche Zustände, native Eingaben, Speicherzugriffe, API-Aufrufe, Navigation und UI-Komposition.

Die Zeilenzahl allein ist kein ausreichender Nachweis. Die Trennung zeigt sich an den Abhängigkeitsrichtungen:

- Bereits ausgelagerte Datenowner dürfen nicht erneut verschoben werden.
- Attachments bilden einen eigenen nativen Ablauf.
- Expiring Food bildet eine kleine Zustandsmaschine.
- Threads bilden einen lokalen Speicher- und Auswahlablauf.
- Credits und Entitlement bilden eine Ablaufkoordination.
- Proposal-Anwendung besitzt bereits drei Datenowner.
- Der Screen enthält zusätzlich die UI-seitige Proposal-Orchestrierung.

Die richtige Lösung ist daher eine serielle Entflechtung. Sie braucht keine vier automatisch erzeugten Hooks.

## Absolute Codebelege für das Problem

### Breite Abhängigkeitsschicht

`/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx`, Zeilen 1-64, importiert gleichzeitig:

- Expo Image Picker und Document Picker.
- Expo Router und React-Zustände.
- Inventory-Abfrage und Ablaufdatumlogik.
- Premium-Provider und RevenueCat-Synchronisation.
- Assistant API, Attachment-Encoding und Thread-Speicher.
- Drei Proposal-Anwendungsfunktionen.
- Lokale Datenbankabfrage für Rezeptbilder.
- Shopping-List-Mutationen.

Das ist eine echte Owner-Mischung. Es ist kein reines UI-Problem.

### Vermischter lokaler Zustand

`/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx`, Zeilen 535-552, verwaltet gleichzeitig:

- Threads und aktiven Thread.
- History-Sichtbarkeit.
- Seitenkontext.
- Attachments und Nachrichtentext.
- Creditstatus.
- Lade- und Sendestatus.
- Expiring-Food-Auswahl und Flow-Stufe.
- Restore-Status.
- Fehlgeschlagene Nachricht.
- Proposal-Sperre.
- Einen gemeinsamen Fehlertext.

Der gemeinsame Fehlertext überschreibt Fehler aus Laden, Attachment-Auswahl und Senden. Diese Zustände besitzen unterschiedliche Ursachen und Lebenszyklen.

### Vermischte Effects

`/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx`, Zeilen 567-629, enthält drei unabhängige Effect-Gruppen:

- Auswahl und 300-Millisekunden-Übergang für ablaufende Lebensmittel.
- Account-abhängiges Laden der Thread-Daten.
- Haushalt- und AI-abhängiges Laden des Creditstatus.

Der Thread-Effect besitzt bereits einen Abbruchschutz. Der Credit-Effect besitzt ebenfalls einen Abbruchschutz. Beide gehören nicht in denselben Screen-Lifecycle.

### Mehrere Seiteneffekte in einem Handler

Der Restore-Handler in `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx`, Zeilen 657-714, verbindet:

1. RevenueCat-Restore.
2. Premium-Refresh.
3. Entitlement-Prüfung.
4. Supabase-Synchronisation.
5. Lokales Polling des Haushalts.
6. Zweites Premium-Refresh.
7. Wiederholungsdialoge.

Der Send-Handler in Zeilen 787-915 verbindet Encoding, Threadpersistenz, Gateway-Aufruf, Antwortpersistenz und Credit-Refresh.

Die drei Proposal-Handler in Zeilen 983-1215 verbinden Anwendung, Sperre, Verlaufsspeicherung, Query-Invalidierung und Fehlerdialoge.

### UI-Komposition und Fachlogik im selben Renderpfad

`renderProposal` in Zeilen 1217-1448 erzeugt drei fachlich verschiedene Proposal-Karten. Die Karten enthalten zusätzlich Bestätigungsdialoge und Navigation.

Der Expiring-Food-Flow in Zeilen 1499-1595 enthält Zustandsdarstellung, Auswahlinteraktion und Ablaufdatumformatierung.

Der Haupt-Renderpfad in Zeilen 1599-1982 enthält Auth-Gate, Paywall, Haushalts-Gate, Thread-History, Credits, Message-Liste, Vorschläge, Attachments, Fehler, Retry und Composer.

## Bereits verbindliche Datenowner

| Bereich | Bestehender Owner | Beleg | Konsequenz |
|---|---|---|---|
| Thread-Speicher und Validierung | `assistant-storage.ts` | `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/assistant-storage.ts`, Zeilen 12-191, 193-220 | Kein zweites Speicher- oder Validierungsmodul. |
| Gateway, Reply-Parsing und Credits | `assistant-api.ts` | `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/assistant-api.ts`, Zeilen 258-340, 417-429 | Kein API-Wrapper ohne zusätzliche Ablaufverantwortung. |
| Attachment-Encoding | `assistant-attachments.ts` | `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/assistant-attachments.ts`, Zeilen 7-40 | Größen- und Base64-Regeln bleiben dort. |
| Wochenplan-Anwendung | `apply-meal-plan-proposal.ts` | `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-meal-plan-proposal.ts`, Zeilen 243-293 | Kein neues Proposal-Apply-Modul. |
| Mehrfach-Übernahme in Einkaufsliste | `apply-shopping-list-proposal.ts` | `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-shopping-list-proposal.ts`, Zeilen 12-57 | Transaktion und Idempotenz bleiben dort. |
| Zutatenwechsel | `apply-ingredient-swap-proposal.ts` | `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-ingredient-swap-proposal.ts`, Zeilen 60-128 | Revalidierung und Recipe-Outbox bleiben dort. |
| Inventory-Abfrage | `useInventoryItems` | `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-items.ts`, Zeilen 97-122 | Expiring-Controller fragt nicht selbst die Datenbank ab. |
| Ablaufdatumklassifikation | `getExpiryInfo` | `/Volumes/Programme/github/family_app/fam/src/features/inventory/expiry.ts`, Zeilen 26-70 | Keine zweite Ablaufdatumlogik. |
| Premium-Projektion | `PremiumProvider` | `/Volumes/Programme/github/family_app/fam/src/features/premium/premium-provider.tsx`, Zeilen 104-146, 239-252 | AI-Entitlement bleibt ein Premium-Owner. |
| RevenueCat-Prüfung und Restore | RevenueCat-Backendmodul | `/Volumes/Programme/github/family_app/fam/src/lib/backend/revenuecat.ts`, Zeilen 144-159, 195-204 | Kein eigener Entitlement-Parser im Assistant. |
| Haushalts-Sync nach Restore | Entitlement-Sync-Module | `/Volumes/Programme/github/family_app/fam/src/features/premium/household-entitlement-sync.ts`, Zeilen 24-69, und `/Volumes/Programme/github/family_app/fam/src/features/premium/revenuecat-entitlement-sync.ts`, Zeilen 12-39 | Ein Assistant-Controller koordiniert nur den Ablauf. |

## Verantwortungsmatrix

| Verantwortung | Bereits ausgelagerter Datenowner | Lokaler Screen-Zustand | UI-Komposition | Seiteneffekte im Screen | Zielgrenze |
|---|---|---|---|---|---|
| Threads und History | `loadAssistantThreads`, `saveAssistantThreads` | `threads`, `activeThreadId`, `isLoading` | History-Liste und Löschen-Dialog | Account-Laden, Speichern, Auswahl, Löschen | `useAssistantThreads` übernimmt Laden, Auswahl, Erstellen, Löschen und Persistenz. `isHistoryOpen` bleibt reine UI-Sichtbarkeit. |
| Nachricht senden und Retry | `sendAssistantMessage` | `message`, `isSending`, `failedMessage` | Composer, Fortschritt und Fehler | Encoding, Pending-Thread, Gateway, Reply-Persistenz, Retry, Credit-Refresh | `useAssistantConversation` besitzt Send- und Retry-Übergänge. Es nutzt bestehende Owner und verändert deren Verträge nicht. |
| Attachments | `encodeAssistantAttachments` | `attachments` | Attachment-Zeile und Entfernen | Medienberechtigung, Image Picker, PDF Picker, MIME-Filter, Encoding | `useAssistantAttachments` besitzt Auswahl und Berechtigungsresultat. Der Encoder bleibt unverändert. |
| Expiring Food | `useInventoryItems`, `getExpiryInfo`, `formatExpiryDate` | `selectedExpiringLotIds`, `expiringFlowStage` | Hinweis und Auswahlkarte | Timer und Auswahlübergänge | `useAssistantExpiringFoodFlow` besitzt nur Auswahl- und Prompt-Zustände. Der Picker rendert ein View-Model. |
| Credits | `getAiCreditStatus` | `creditStatus` | Credit-Hinweise und Blocktext | Initialer Abruf und Refresh nach Reply | `useAssistantAccess` besitzt Lifecycle, Stale-Schutz und Refresh-Aufruf. Es umhüllt nicht nur `getAiCreditStatus`. |
| Entitlement-Restore | Premium-Provider, RevenueCat und beide Sync-Module | `isRestoringPurchases` | Paywall und Ergebnisdialog | Restore, Refresh, Sync, Polling und erneuter Versuch | `useAssistantAccess` koordiniert die Pipeline und liefert typisierte Ergebnisse. Alerts bleiben in der UI-Schicht. |
| Proposal-Anwendung | Drei bestehende `apply*Proposal`-Dateien | `applyingProposalId`, `applyingProposalRef` | Proposal-Karten und Bestätigung | Apply-Aufruf, Verlaufstatus, Invalidierung, Fehlermapping | `useAssistantProposalActions` besitzt Sperre, Verlaufmarkierung und Invalidierung. Es dupliziert keine Apply-Transaktion. |
| Route-Kontext | Expo Router | `pageContext` | Kontextzeile und Entfernen | Route-Parsing und Navigation | Route-Kontext bleibt im Screen-Shell. Der Conversation-Controller erhält ihn als Eingabe. |
| Rezeptreferenzen und Navigation | Rezeptbild- und Datenowner | Kein eigener Fachzustand | Message- und Rezeptkarten | `router.push` | UI-Komponenten erhalten `onOpenRecipe`. Navigation bleibt an der Screen-Grenze. |
| Styling und Layout | Theme- und UI-Owner | Keine fachliche Zuständigkeit | Styles, FlashList, Composer, Gates | Keine Datenmutation | Komponenten verwenden bestehende Theme-Owner. Es entsteht keine neue Palette. |

## Korrektur der ursprünglichen Vier-Hooks-Annahme

### 1. Proposal-Apply braucht kein neues Datenmodul

Die drei Dateien existieren bereits. Sie enthalten Revalidierung, lokale Writes, Transaktionen und Idempotenz.

Ein neues `apply-proposal.ts` würde Verantwortungen duplizieren. Es würde die vorhandenen Verträge verdecken.

Der Screen besitzt trotzdem eine eigene Orchestrierungsverantwortung:

- Eine globale Apply-Sperre verhindert parallele Übernahmen.
- Der Verlauf erhält `appliedProposalIndexes`.
- Query-Invalidierungen folgen dem lokalen Commit.
- Fehlercodes werden in nutzbare UI-Erklärungen übersetzt.

Dafür ist ein Action-Controller sinnvoll. Er darf die drei bestehenden Funktionen nur koordinieren.

### 2. Attachments sind ein eigener Ablauf

`assistant-attachments.ts` encodiert Dateien. Der Screen besitzt zusätzlich einen großen nativen Block.

Dieser Block umfasst Berechtigungen, zwei Picker, MIME-Filter, Auswahlgrenze, Fehlertext, Reset des Expiring-Flows und die Composer-Darstellung.

Ein Attachment-Controller ist deshalb fachlich begründet. Er ist kein Wrapper um den Encoder.

Der Controller muss die Auswahlregeln besitzen. Der Encoder muss Größenprüfung und Base64-Lesen behalten.

### 3. Expiring Food ist ein echter Zustandscontroller

Der Screen berechnet Ablaufkategorien, setzt Auswahldefaults, startet einen Timer und bildet einen speziellen Prompt ab.

Ein Hook ist hier sinnvoll, wenn er die Zustandsübergänge besitzt. Ein Hook ist nicht sinnvoll, wenn er nur `getExpiryInfo` weiterreicht.

Der Controller darf keine Inventory-Abfrage duplizieren. Er erhält die bereits geladenen Items und liefert ein stabiles View-Model.

### 4. Threads brauchen mehr als einen Storage-Wrapper

`assistant-storage.ts` ist bereits der Datenowner. Ein neuer Hook ist nur sinnvoll, wenn er den lokalen Thread-Ablauf besitzt.

Dazu gehören Laden mit Abbruchschutz, aktiver Thread, Erstellen, Auswahl, Löschen und Persistenz.

Das verhindert, dass `startNewThread`, `handleDeleteThread`, `persistThreads` und `handleSend` dieselben Arrays unabhängig verändern.

### 5. Credits und Entitlement sind eine Ablaufkoordination

Ein Hook, der nur `getAiCreditStatus` aufruft, bringt keinen Wert.

Ein Access-Controller ist sinnvoll, weil er Credit-Lifecycle und Restore-Pipeline verbindet. Er muss bestehende Premium-Owner verwenden.

Der Controller soll keine RevenueCat- oder Haushaltslogik kopieren. Er soll typisierte Ergebnisse liefern. Die UI entscheidet über Alerts.

### 6. Senden und Retry benötigen eine eigene Grenze

Senden und Retry bilden einen vollständigen Übergang zwischen Draft, Thread, API-Antwort und Fehlerzustand.

Diese Logik ist größer als ein einzelner API-Aufruf. Sie gehört nicht in den Thread-Controller und nicht in den Attachment-Controller.

Ein eigener Conversation-Controller verhindert einen neuen Sammel-Hook. Er erhält explizite Eingaben von Threads, Attachments, Expiring Food und Route-Kontext.

## Konkrete serielle Zielstruktur

```mermaid
flowchart TD
  Screen[AssistantScreen Shell\nRoute, Provider, Gate, Composition]
  Threads[useAssistantThreads\nState, load, select, persist]
  Attachments[useAssistantAttachments\nPicker, permission, selection]
  Expiring[useAssistantExpiringFoodFlow\nSelection state machine]
  Access[useAssistantAccess\nCredits and restore coordination]
  Conversation[useAssistantConversation\nSend and retry transitions]
  Proposals[useAssistantProposalActions\nApply orchestration only]
  Storage[assistant-storage]
  Encoder[assistant-attachments]
  Api[assistant-api]
  Inventory[useInventoryItems plus expiry]
  Premium[Premium and RevenueCat owners]
  Apply[Three existing apply modules]
  UI[Assistant UI components]

  Screen --> Threads
  Screen --> Attachments
  Screen --> Expiring
  Screen --> Access
  Screen --> Conversation
  Screen --> Proposals
  Threads --> Storage
  Attachments --> Encoder
  Expiring --> Inventory
  Access --> Api
  Access --> Premium
  Conversation --> Api
  Conversation --> Threads
  Conversation --> Attachments
  Conversation --> Expiring
  Proposals --> Apply
  Proposals --> Threads
  Threads --> UI
  Attachments --> UI
  Expiring --> UI
  Access --> UI
  Conversation --> UI
  Proposals --> UI
  Screen --> UI
```

### Zielpfade

- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx`
  - Route-Kontext.
  - Provider-Zugriff.
  - Gate-Reihenfolge.
  - Controller-Komposition.
  - Layout-Shell.
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-threads.ts`
  - Thread-Lifecycle und Persistenz.
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-attachments.ts`
  - Native Auswahl, Berechtigungsresultat und lokale Auswahl.
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-expiring-food-flow.ts`
  - Expiring-Food-Zustandsmaschine.
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-access.ts`
  - Credit-Lifecycle und Restore-Koordination.
- `/Volumes/Programme/github/fam/src/features/ai-assistant/hooks/use-assistant-conversation.ts`
  - Draft, Senden, Retry und Reply-Übergänge.
- `/Volumes/Programme/github/fam/src/features/ai-assistant/hooks/use-assistant-proposal-actions.ts`
  - Apply-Sperre, Verlaufmarkierung, Invalidierung und typisierte Ergebnisse.
- `/Volumes/Programme/github/fam/src/features/ai-assistant/components/assistant-thread-history.tsx`
  - History-Darstellung ohne Speicherlogik.
- `/Volumes/Programme/github/fam/src/features/ai-assistant/components/assistant-message-list.tsx`
  - Message-, Trace- und Recipe-Referenzdarstellung.
- `/Volumes/Programme/github/fam/src/features/ai-assistant/components/assistant-proposal-card.tsx`
  - Proposal-Darstellung und Bestätigungsdialoge.
- `/Volumes/Programme/github/fam/src/features/ai-assistant/components/assistant-expiring-picker.tsx`
  - Auswahlkarte ohne Ablaufdatumberechnung.
- `/Volumes/Programme/github/fam/src/features/ai-assistant/components/assistant-composer.tsx`
  - Eingabe, Kontext, Attachment-Zeile und Senden.

### Serielle Reihenfolge

1. **Thread-Controller zuerst**
   - Verschiebe Laden, Auswahl, Erstellen, Löschen und Persistenz.
   - Bewahre Sortierung, Limit und Account-Grenze.
   - Nutze weiterhin `assistant-storage.ts`.
   - Teste zuerst stale Loads, Account-Wechsel, Löschen des aktiven Threads und Speicherfehler.

2. **Attachment-Controller danach**
   - Verschiebe Image Picker, PDF Picker, Berechtigungsresultat und lokale Auswahl.
   - Nutze weiterhin `encodeAssistantAttachments`.
   - Bewahre fünf Dateien, MIME-Filter und bestehende Fehlertexte.
   - Teste Auswahl, Abbruch, verweigerte Berechtigung, ungültige MIME-Typen und Entfernen.

3. **Expiring-Food-Controller danach**
   - Verschiebe Auswahl, Flow-Stufe, Timer und Prompt-Entscheidung.
   - Übergib Inventory-Items von `useInventoryItems`.
   - Nutze weiterhin `getExpiryInfo` und `formatExpiryDate`.
   - Bewahre die Platzierung des View-Modells im FlashList-Header.

4. **Conversation-Controller danach**
   - Verschiebe Draft, Senden, Retry und Reply-Erzeugung.
   - Übergib Thread-Aktionen, Attachment-Daten, Focus-Lot-IDs und Seitenkontext.
   - Bewahre Pending-Thread vor Gateway-Aufruf.
   - Bewahre Retry ohne doppelte User-Nachricht.
   - Bewahre erfolgreiche Antworten trotz Credit-Refresh-Fehler.

5. **Access-Controller danach**
   - Verschiebe Credit-Laden und Credit-Refresh.
   - Koordiniere Restore, Premium-Refresh, RevenueCat-Sync und Haushalts-Polling.
   - Liefere typisierte Ergebnisse statt Alerts.
   - Bewahre die erneute Restore-Aktion bei noch nicht aktiver Haushaltsfreigabe.

6. **Proposal-Action-Controller danach**
   - Verschiebe die drei Screen-Handler.
   - Rufe die drei bestehenden Apply-Owner auf.
   - Bewahre die globale Sperre.
   - Bewahre Verlaufmarkierung nach erfolgreichem Commit.
   - Bewahre Invalidierung und Fehlertexte.
   - Liefere Ergebnisse an die UI, statt Datenlogik zu duplizieren.

7. **UI-Komponenten zuletzt**
   - Teile History, Message-Liste, Proposal-Karten, Expiring-Picker und Composer.
   - Übergib Daten und Callback-Funktionen.
   - Entferne Router-Aufrufe aus reinen Anzeige-Komponenten.
   - Verschiebe Styles mit den Komponenten.
   - Bewahre Theme- und UI-Owner.

8. **Screen-Shell zuletzt verkleinern**
   - Der Screen verbindet Router, Provider, Controller und UI.
   - Der Screen besitzt keine fachlichen Transitions mehr.
   - Kein neuer Sammel-Hook `useAssistant` entsteht.

Jede Stufe bleibt kompilierbar und läuft gegen die bestehende Screen-Suite. Die nächste Stufe beginnt erst nach der fokussierten Prüfung der vorherigen Stufe.

## Testbewertung

### Bestehende Tests, die unverändert weiterlaufen sollen

Die 37 Tests in `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.test.tsx` bilden die Integrationsgrenze.

Sie sollen zunächst unverändert bleiben. Sie decken diese Bereiche ab:

- Auth-, Haushalts- und Paywall-Gates, Zeilen 441-513.
- Route-Kontext und Kontextentfernung, Zeilen 515-542.
- Bild-, PDF- und Berechtigungsfälle, Zeilen 544-621.
- Expiring-Food-Flow und FlashList-Header, Zeilen 632-795.
- Senden, Reply, Progress, Fehler, Retry und Credit-Blockade, Zeilen 797-1005.
- Thread-Erstellung, History und Löschen, Zeilen 1007-1046.
- Meal-Plan-, Shopping-List- und Ingredient-Swap-Proposals, Zeilen 1048-1405.

Diese Suite prüft das Nutzerverhalten über die Screen-Grenze. Sie darf nicht durch reine Snapshot- oder Mock-Anpassungen entwertet werden.

Die bestehenden Daten- und Owner-Tests bleiben ebenfalls unverändert:

- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/assistant-storage.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/assistant-api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/assistant-attachments.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-meal-plan-proposal.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-meal-plan-proposal.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-shopping-list-proposal.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-ingredient-swap-proposal.test.ts`

### Neue fokussierte Tests mit echtem Mehrwert

Neue Tests lohnen sich für Controller-Verträge. Sie sollen nicht die bestehenden Owner-Tests duplizieren.

1. `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-threads.test.ts`
   - Stale Load nach Account-Wechsel.
   - Löschen des aktiven Threads mit Fallback.
   - Persistenzfehler nach sichtbarem lokalen Update.
   - Neue Threads ohne vorhandene History.

2. `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-attachments.test.ts`
   - Bildberechtigung abgelehnt.
   - Ungültige Bild-MIME-Typen.
   - PDF-Abbruch und leere Auswahl.
   - Auswahlgrenze über mehrere Picker-Aufrufe.
   - Entfernen ohne Änderung anderer Attachments.

3. `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-expiring-food-flow.test.ts`
   - Kein Picker bei null oder einem passenden Lot.
   - Default-Auswahl bei mehreren Lots.
   - Auswahl löschen und einzelne Umschaltung.
   - 300-Millisekunden-Übergang mit Abbruch.
   - Keine Focus-Lot-IDs bei freier Nachricht oder Attachment.

4. `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-conversation.test.ts`
   - Pending-Thread vor Gateway-Aufruf.
   - Retry ohne User-Nachrichten-Duplikat.
   - Nicht wiederholbarer Fehler stellt den Draft wieder her.
   - Attachment-Encoding-Fehler erstellt keinen falschen Reply.
   - Credit-Refresh-Fehler verwirft keinen erfolgreichen Reply.

5. `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-access.test.ts`
   - Creditstatus wird nur bei aktivem AI-Haushalt geladen.
   - Veraltete Credit-Antwort schreibt nicht in einen neuen Haushalt.
   - Restore ohne AI-Entitlement stoppt vor Haushalts-Sync.
   - Fehlende Haushaltsfreigabe liefert einen erneuten Versuch.
   - Restore-Sperre verhindert parallele Vorgänge.

6. `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/hooks/use-assistant-proposal-actions.test.ts`
   - Globale Sperre verhindert doppelte Übernahme.
   - Query-Invalidierung folgt dem lokalen Apply.
   - Ein Verlaufsspeicherfehler macht einen committed Shopping-Apply nicht erneut übernehmbar.
   - Bestehende Apply-Fehler werden als typisierte Ergebnisse weitergereicht.

Tests für die drei vorhandenen Apply-Owner sollen nicht erneut im Controller wiederholt werden. Die vorhandenen Tests prüfen bereits Transaktion, Revalidierung und Idempotenz.

## Ausdrücklich außerhalb des Scopes

- Keine Änderung an `assistant-storage.ts`-Format, Limits oder Validierung.
- Keine Änderung an `assistant-api.ts`, Gateway-Verträgen oder Credit-API.
- Keine Änderung an Attachment-Größen, MIME-Typen, Base64-Verhalten oder Expo-Picker-Verträgen.
- Keine Änderung an den drei Proposal-Anwendungsdateien.
- Keine Änderung an lokaler SQLite-, Outbox- oder Idempotenzlogik.
- Keine Änderung an Query-Key-Namen oder fachlichen Invalidierungen.
- Keine Änderung an Premium-Provider, RevenueCat-Entitlements oder Haushalts-Sync.
- Keine globale Permission-Abstraktion und keine Änderung der Settings-Berechtigungsseite.
- Keine Backend-, Edge-Function-, Supabase-, Schema- oder RLS-Arbeit.
- Keine Copy-, Übersetzungs- oder Paywall-Neugestaltung.
- Keine neue Styling-Runtime, Palette oder UI-Primitiven.
- Keine FlashList-Migration.
- Keine Optimierung der AI-Antwortlogik.
- Kein Incoming-Share- oder Recipe-Import-Flow.
- Keine Entfernung bestehender Screen-Integrationstests.
- Keine Änderung nur zur Reduktion der Zeilenzahl.

## Überschneidungen und Risiken

- **Thread und Senden:** Beide schreiben Threads. Der Thread-Controller muss eine einzige Update- und Persistenzgrenze anbieten.
- **Attachments und Senden:** Der Conversation-Controller darf keine lokale Attachment-Auswahl kopieren. Er erhält encodierte Daten oder eine explizite Encode-Funktion.
- **Expiring Food und Senden:** Focus-Lot-IDs gehören zum Expiring-Controller. Der Conversation-Controller entscheidet nur, wann sie in die Anfrage gelangen.
- **Credits und Senden:** Ein Reply darf bei fehlendem Credit-Refresh nicht als fehlgeschlagen gelten. Diese bestehende Regel bleibt bestehen.
- **Proposal und Threads:** Der Proposal-Controller darf den aktiven Thread nicht aus veralteten Closures lesen. Er braucht eine stabile Update-Funktion.
- **Proposal und Invalidierung:** Invalidierung darf erst nach erfolgreichem lokalen Apply laufen. Die drei Datenowner bleiben dafür maßgeblich.
- **Alerts und Controller:** Controller liefern Ergebnisse. UI-Komponenten zeigen Alerts. Dadurch bleiben Controller testbar und frei von Präsentationsdetails.
- **Router und Anzeige:** Anzeige-Komponenten erhalten Navigations-Callbacks. Sie entscheiden nicht selbst über Routing-Ziele.
- **Native APIs:** Image Picker und Document Picker bleiben an einer klaren nativen Grenze. Die globale Settings-Permission bleibt unberührt.
- **Stale Effects:** Jeder Controller mit Account- oder Haushaltsinput benötigt einen eigenen Abbruch- oder Generationsschutz.
- **FlashList:** Der Expiring-Picker bleibt im Header der scrollbaren Liste. Eine Komponententrennung darf diese Platzierung nicht verändern.

## Entscheidungsfrage

Soll die Entflechtung in der beschriebenen Reihenfolge erfolgen, mit unveränderten 37 Screen-Integrationstests und ohne neues Proposal-Datenmodul?

**Empfehlung:** Ja. Zuerst sollten Threads, Attachments und Expiring Food getrennt werden. Danach folgen Conversation, Access und Proposal-Orchestrierung. UI-Komponenten kommen zuletzt.

Diese Reihenfolge reduziert Risiken. Jede neue Grenze erhält zuerst einen fokussierten Vertrag. Die vorhandenen Datenowner bleiben stabil. Der Screen verliert schrittweise Zustände und Seiteneffekte.

## Abschlussbewertung

- **Problem:** bestätigt.
- **Ursprünglicher Ansatz:** teilweise überholt und zu grob.
- **Bestehende Proposal-Owner:** wiederverwenden.
- **Attachments:** eigener Controller ist sinnvoll.
- **Threads:** Controller ist sinnvoll, wenn er echte Zustandsübergänge besitzt.
- **Expiring Food:** Controller ist sinnvoll, wenn er die Zustandsmaschine besitzt.
- **Credits und Entitlement:** gemeinsamer Access-Controller ist sinnvoll, wenn er mehrere Effects koordiniert.
- **Senden und Retry:** eigener Conversation-Controller ist erforderlich, damit kein neuer Sammel-Hook entsteht.
- **UI:** in reine Komponenten teilen, nachdem die Controller-Grenzen feststehen.
- **Akzeptanz:** Dieser Bericht liegt unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-md3l.md`.
