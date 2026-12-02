Der Bead bündelt zwei unabhängige Komponenten. Die OCR- und Inventory-Teile brauchen deshalb getrennte Urteile und spätere Implementierungsaufträge.

Der Bead bündelt zwei unabhängige Komponenten. Die OCR- und Inventory-Teile brauchen deshalb getrennte Urteile und spätere Implementierungsaufträge.

# fam-2p4t: Eigenständige Codeprüfung

## Prüfrahmen

- Bead: `fam-2p4t`, Status `OPEN`, Priorität `P3`.
- Arbeitsweise: read-only.
- Geprüft wurden die angeforderten Quellen und die direkt beteiligten Owner.
- Nicht geändert wurden Quellcode, Tests und Beads.
- Nicht ausgeführt wurden Build, vollständige Testsuite und gezielte Tests.
- `origin/main` steht auf `3d27a98a`.
- Der Arbeitsbaum enthielt vor der Prüfung bestehende Änderungen.
- Der Arbeitsbaum blieb unverändert, außer diesem Bericht.
- Die offene Pull-Request-Liste war leer.

## Gesamturteil

### Urteil 1: OCR-Receipt-Review

Eine Controller-Extraktion ist fachlich sinnvoll. Ein reiner State-Hook wäre jedoch zu klein.

Der Flow enthält echte asynchrone Orchestrierung. Diese Orchestrierung verbindet Resume, Persistenz, OCR, Authority-Save, Upload-Queue und Cleanup.

Die Model-Funktionen bleiben reine Transformationen. Sie brauchen keinen React-Hook.

### Urteil 2: Inventory-Group-Sheet

Ein `useInventoryGroupActions`-Hook ist nicht begründet. Das Sheet ist bereits ein Callback-Consumer.

Quick Open, Quick Consume, Conflict Discard und Conflict Reconfirm gehören zum Screen und zu den Mutation-Ownern.

Eine Rendering-Extraktion kann sinnvoll sein. Sie darf die iOS- und Android-Ansichten sowie das Konfliktpanel nicht entkoppeln.

## Architekturübersicht

```mermaid
flowchart LR
  Scanner[ReceiptScannerScreen] --> Flow[ReceiptCaptureReviewFlow]
  Flow --> Controller[OCR-Controller-Grenze]
  Controller --> Model[review/model.ts<br/>pure State-Transformation]
  Controller --> Persistence[capture persistence owner]
  Controller --> Workflow[processing/workflow.ts]
  Workflow --> Authority[Authority writer]
  Controller --> Upload[upload queue]
  Flow --> ReviewModal[ReceiptReviewModal]

  Screen[InventoryScreen] --> GroupSheet[InventoryItemGroupSheet]
  GroupSheet --> IOS[iOS rendering]
  GroupSheet --> Android[Android rendering]
  GroupSheet --> Conflict[InventoryConflictPanel]
  GroupSheet --> Callbacks[Callback props]
  Screen --> Mutations[use-inventory-mutations.ts]
  Callbacks --> Mutations
```

# Teil A: OCR-Receipt-Review

## Aktuelle Controller-Grenze

`ReceiptCaptureReviewFlow` hält die gesamte Workflow-Orchestrierung.

- Die Zustände liegen in `receipt-capture-review-flow.tsx:142-154`.
- Die Refs schützen Save-Reihenfolge, Lifecycle, Cleanup und gespeicherte Ergebnisse.
- `dismissWithCleanup` invalidiert den aktuellen Lifecycle und startet Cleanup in `:193-214`.
- `dismissKeepingPendingUpload` schließt den Flow ohne lokale Löschung in `:216-227`.
- `completeSavedResult` ist der einzige Abschlussweg zu `onSaved` in `:229-234`.
- `runProcessing` speichert, verarbeitet, schreibt Review-Snapshots und wechselt Phasen in `:236-321`.
- `persistReviewState` hält die lokale Review-Save-Queue in `:323-354`.
- Der Resume-Effekt klassifiziert gespeicherte Entwürfe in `:364-485`.
- `startCapture` behandelt Picker, Berechtigungen und direkte Scanner-Einstiege in `:490-559`.
- `appendCameraPage` behandelt Seitenerweiterung und Fehlerzustände in `:560-621`.
- `confirmDraft` verbindet Review, lokale Persistenz, Authority-Save und Upload-Deferral in `:628-730`.
- `retryProcessing`, `retryCaptureStep` und `retryAuthoritySave` behandeln lokale Wiederaufnahme in `:731-792`.
- `retryPendingAssets` behandelt Upload-Retry, Ergebnisabschluss und Cleanup in `:793-865`.

Diese Verantwortungen sind keine dünne Hülle um `model.ts`. Sie bilden einen zustandsbehafteten Controller.

## Resume und Persistenz

Die Persistenzgrenze liegt bereits außerhalb der Komponente.

- `ReceiptCapturePersistence` definiert `load`, `save`, `transition`, `fail`, `retry` und `discard` in `receipt-capture-persistence.ts:41-54`.
- Die Storage-Validierung und Snapshot-Kopie liegen in `receipt-capture-persistence.ts:70-329`.
- `load` wartet auf vorheriges Cleanup in `:358-367`.
- `saveAtGeneration` verhindert veraltete Writes nach Cleanup in `:369-386`.
- `transition`, `fail` und `retry` wenden Domain-Aktionen an und speichern danach in `:388-413`.
- `discard` serialisiert Löschung und Dateibereinigung pro Account in `:415-436`.

Der neue Controller darf diese Persistenz nicht duplizieren. Er soll nur die Aufrufreihenfolge und die sichtbaren Phasen steuern.

Der Flow besitzt zusätzlich eine Review-Save-Queue. `reviewSaveQueue.current` hängt lokale Review-Snapshots in `:155` aneinander.

Potenzielle Race-Bedingung: `confirmDraft` wartet nicht sichtbar auf die laufende Review-Save-Queue. Ein später Queue-Write kann den finalen Snapshot überschreiben.

Der neue Controller braucht deshalb eine Sequenzgarantie. Ein Test soll Edit, sofortiges Confirm und verzögertes `persistence.save` abdecken.

## Retry und Upload-Queue

Die Asset-Queue ist ebenfalls ein eigener Owner.

- `uploadReceiptCapture` und `retryReceiptCaptureUpload` sind in `capture/api.ts:108-143` exponiert.
- Die allgemeine Hintergrundabfrage liegt in `capture/api.ts:152-183`.
- Der Hintergrund-Retry liegt in `capture/api.ts:187-227`.
- Der allgemeine Resume-Punkt liegt in `capture/api.ts:229-264`.
- `createReceiptCapturePersistence` wird in `capture/api.ts:266-273` weitergereicht.
- Die eigentliche sequentielle Seiten-Queue liegt in `capture/upload-queue.ts:104-232`.
- Die Queue hält fehlerhafte Uploads lokal retrybar.

Der Flow darf diese Queue nicht ersetzen. Er entscheidet nur, wann ein Upload direkt erfolgt, deferred wird oder erneut startet.

`retryPendingReceiptAssetUpload` bleibt ein appweiter Hintergrundpfad. `retryPendingAssets` bleibt der sichtbare Retry-Pfad im Review-Flow.

## Save und Authority-Grenze

`finalizeReceiptReview` bleibt der fachliche Save-Owner.

- Input und Dependencies stehen in `processing/workflow.ts:199-215`.
- Das Ergebnis unterscheidet `saved` und `saved_with_pending_assets` in `:217-234`.
- Review-Validierung läuft in `:277-291`.
- Der bevorzugte `saveReceiptReview`-Writer läuft in `:326-330`.
- Der Legacy-Fallback bleibt in `:331-355`.
- Deferred Asset Uploads werden in `:357-380` markiert.
- Direkte Uploads laufen in `:382-441`.

Die bereits geprüfte fam-a7ex-Grenze bleibt maßgeblich. Der neue Controller darf keine Authority-Reads, Signed URLs, Löschungen oder Authority-Writes übernehmen.

## Review-Modal-Grenze

`ReceiptReviewModal` bleibt Editor und Darstellung.

- Das Modal verwaltet den lokalen Eingabestatus in `receipt-review-modal.tsx:102-147`.
- Es persistiert Änderungen über `onStateChange`.
- Es wendet den State mit `applyReceiptReviewState` an.
- Es validiert und ruft danach `onConfirm` in `:151-171` auf.

Der Controller übernimmt Resume, Persistenz und Save-Orchestrierung. Das Modal behält Eingabestatus, Validierungsdarstellung und Rendering.

## Empfohlene Zielgrenze für OCR

Ein späterer Auftrag soll einen Controller-Hook extrahieren. Der Hook soll nicht nur Model-Funktionen umhüllen.

Ein passender Zielname wäre `useReceiptReviewController`. Der bestehende Beadname `useReceiptReviewState` beschreibt die echte Verantwortung nur unvollständig.

Der Hook soll besitzen:

- `phase`, `captureDraft`, `reviewDraft` und `reviewState`.
- `pendingSave`, `pendingReceiptId`, `error` und Retry-Flags.
- `processingStage` und die Lifecycle-Generation.
- Resume-Branching für `needs_review`, `saving`, Fehler und abgeschlossene Entwürfe.
- Die Review-Save-Queue mit sequenzierten Writes.
- Capture, Seitenanhang, Processing und Authority-Save.
- Deferred Asset Uploads und sichtbaren Asset-Retry.
- Cleanup-Schutz und den Abschluss über `onSaved`.

Der Hook soll nicht besitzen:

- OCR-Erkennung oder Parserlogik aus `processing/workflow.ts`.
- Authority-Persistenz aus `authority/api`.
- Asset-Upload und Queue-Implementierung aus `capture/upload-queue.ts`.
- MMKV- oder Dateisystemdetails aus `capture/persistence`.
- Route- und Query-Cleanup des Scanners.
- Reine Review-Transformationen aus `review/model.ts`.

Der Flow bleibt dann für Modal, Surface und Phase-Rendering zuständig. Der Hook erhält `stores` oder vorhandene Store-IDs als Input.

Damit bleibt `useStores` im UI-Kompositionspfad. Der Controller erhält nur die Daten, die er für Save-Validierung benötigt.

## OCR-Überschneidungen

- fam-a7ex definiert bereits die Authority-Exportgrenze.
- `processing/workflow.ts` ist der bestehende Save- und Processing-Owner.
- `capture/api.ts` ist der bestehende Capture-, Resume- und Upload-API-Owner.
- `capture/persistence/receipt-capture-persistence.ts` ist der Storage-Owner.
- `capture/capture/upload-queue.ts` ist der Upload-Queue-Owner.
- `receipt-scanner-screen.tsx:202` liest den Resume-Hinweis.
- `receipt-scanner-screen.tsx:427-437` räumt Query, Flow und Route nach `onSaved` auf.
- Der Controller darf diese Scanner-Verantwortung nicht duplizieren.

## OCR-stabile Exports

Diese Exports bleiben unverändert:

- `ReceiptCaptureReviewFlow` und `resolveReceiptOcrProvider` aus `receipt-capture-review-flow.tsx`.
- `createReceiptReviewState`, `createReceiptReviewSnapshot`, `restoreReceiptReviewState` und `restoreReceiptReviewDraft` aus `model.ts`.
- `updateReceiptReviewState`, `updateReceiptReviewItem`, `addReceiptReviewItem`, `removeReceiptReviewItem` und `applyReceiptReviewState` aus `model.ts`.
- `getReceiptReviewValidationErrors` aus `model.ts`.
- `processReceiptCapture`, `finalizeReceiptReview` und `createReceiptItemIdsForReview` aus `workflow.ts`.
- `captureReceipt`, `uploadReceiptCapture`, `retryReceiptCaptureUpload` und `createReceiptCapturePersistence` aus `capture/api.ts`.
- `getResumableReceiptDraft`, `useResumableReceiptDraft` und `retryPendingReceiptAssetUpload` aus `capture/api.ts`.

Der neue Controller soll ein zusätzliches Modul erhalten. Bestehende Caller sollen nicht auf Model- oder Workflow-Exporte umgestellt werden.

## OCR-fokussierter Testplan

Die bestehenden Flow-Tests decken den größten Teil der Vertragsfläche bereits ab:

- Resume und Phasenwechsel: `receipt-capture-review-flow.test.tsx:250-338`.
- Abbruch während OCR und Lifecycle-Schutz: `:343-434`.
- Review-Resume, abgeschlossene Entwürfe und Save-Retry: `:435-586`.
- Review-Persistenz und Persistence-Fehler: `:587-644`.
- Processing-Retry und Capture-Retry: `:645-977`.
- Authority-Fehler, deferred Uploads und sofortiges Schließen: `:978-1189`.
- Upload-Retry, `onSaved` und Cleanup-Fehler: `:1190-1442`.

Für einen Controller-Hook sind folgende fokussierte Ergänzungen nötig:

1. Edit und sofortiges Confirm dürfen keinen veralteten Review-Snapshot speichern.
2. Resume aus `saving` muss zwischen Authority-Retry und Asset-Retry unterscheiden.
3. `saved_with_pending_assets` muss `onSaved` vor dem Schließen auslösen.
4. Resume-Retry ohne `pendingSave` muss stabile Item-IDs aus dem Review-Snapshot erzeugen.
5. Ein hängendes oder fehlerhaftes Cleanup darf das Schließen nicht blockieren.
6. Abbruch während OCR darf keinen späteren State-Write ausführen.

Die reinen Transformationen bleiben in `model.test.ts`. Der Testplan soll dort keine React-Controllerlogik duplizieren.

# Teil B: Inventory-Group-Sheet

## Aktuelle Callback-Grenze

`InventoryItemGroupSheetProps` definiert nur Daten und Callbacks.

- `onSelectLot` und `onHistory` liegen in `inventory-item-group-sheet.tsx:19-36`.
- `onQuickOpen` und `onQuickConsume` sind optionale Callback-Props.
- `onDiscardConflict` und `onReconfirmConflict` sind ebenfalls Callback-Props.
- `quickActionLoading` und `resolvingConflictItemId` steuern nur Darstellung.

Das Sheet importiert keine Inventory-Mutation. Es importiert nur Typen und Anzeigeformatierer.

## Quick Open und Quick Consume

Die fachliche Aktion liegt im Screen.

- Der Screen lädt die Mutation-Owner in `inventory-screen.tsx:153-162`.
- `quickOpen` ruft `openMutation.mutate({ item, quantity: 1 })` in `:364-366` auf.
- `quickConsume` ruft `updateQty.mutate` mit `delta: -1` in `:368-371` auf.
- Die Sheet-Callbacks werden in `:547-555` übergeben.

Die Mutation-Owner enthalten die fachliche Persistenz.

- Mengenänderungen lesen und schreiben die lokale Datenbank in `use-inventory-mutations.ts:306-407`.
- Öffnen plant und enqueued den Split in einer exklusiven Transaktion in `:642-746`.
- Beide Owner invalidieren danach die relevanten Queries.

Ein `useInventoryGroupActions`-Hook würde hier nur zwei vorhandene `mutate`-Aufrufe umhüllen. Er entfernt keine fachliche Komplexität.

## Conflict Discard und Conflict Reconfirm

Auch die Konfliktaktionen liegen außerhalb des Sheets.

- Der Screen leitet `onDiscardConflict` direkt an `discardConflict.mutate` weiter.
- Der Screen leitet `onReconfirmConflict` direkt an `reconfirmConflict.mutate` weiter.
- Die Übergabe steht in `inventory-screen.tsx:579-581`.
- `useDiscardInventoryConflictMutation` liegt in `use-inventory-mutations.ts:1076-1086`.
- `useReconfirmInventoryConflictMutation` liegt in `:1089-1104`.
- Beide Mutation-Owner invalidieren Konflikt-, Bestands- und Sync-Queries.

Das Sheet schließt nur sein Konfliktpanel. Android tut dies in `:514-526`.

iOS tut dies in `:700-712`. Diese Zeilen rufen die übergebenen Callbacks auf und setzen die lokale Panel-ID zurück.

## Rendering-Grenze

Die Datei enthält zwei vollständige Darstellungen.

- Die gemeinsame äußere Komponente liegt in `:269-332`.
- Android rendert Modal, Kopf, Zustandskarten und Lose in `:333-532`.
- iOS rendert Fullscreen, Zustandskarten und Lose in `:534-718`.
- `IosStateCard` rendert Quick Open und Quick Consume in `:724-795`.
- `IosLotRow` rendert normale und konfliktbehaftete Lose in `:797-881`.
- `InventoryConflictPanel` liegt in `:163-267`.

Eine Rendering-Extraktion muss diese Punkte erhalten:

- iOS nutzt `presentationStyle="fullScreen"`.
- Android nutzt ein transparentes Modal mit Backdrop.
- iOS zeigt Quick Open und Quick Consume über `IosStateCard`.
- Android zeigt Konfliktlose als eigene Zeilen.
- Beide Plattformen öffnen das Konfliktpanel.
- Beide Plattformen müssen `onDismissFinished` erhalten.
- `resolvingConflictItemId` muss beide Konfliktbuttons sperren.
- Die äußere Komponente muss `displayGroup` und Callback-Identität erhalten.

Die Konfliktlogik bleibt Darstellung. Sie darf keine Mutation importieren.

## Empfohlene Zielgrenze für Inventory

Der Auftrag soll keinen Action-Hook extrahieren.

Falls die Dateigröße weiter reduziert werden soll, soll ein eigener Rendering-Auftrag entstehen:

- `InventoryItemGroupSheet` bleibt stabiler öffentlicher Einstieg.
- Der äußere Einstieg hält `lastGroupRef`, Plattformwahl und Callback-Weitergabe.
- Android und iOS erhalten getrennte Rendering-Module.
- `InventoryConflictPanel` bleibt gemeinsam oder wird als reine UI-Komponente extrahiert.
- `InventoryScreen` bleibt Owner für Navigation, Rückkehrgruppe und Mutationsaufrufe.
- `use-inventory-mutations.ts` bleibt Owner für Datenbank, Outbox, Konfliktauflösung und Query-Invalidierung.

Eine sinnvolle interne Struktur wäre:

- `inventory-item-group-sheet.tsx`: öffentliche Hülle und Plattformwahl.
- `inventory-item-group-sheet.android.tsx`: Android-Rendering.
- `inventory-item-group-sheet.ios.tsx`: iOS-Rendering.
- `inventory-conflict-panel.tsx`: reine Konfliktansicht, falls die gemeinsame Nutzung stabiler wird.

Diese Struktur ist optional. Der Action-Hook ist nicht optional zu verwerfen, sondern fachlich unnötig.

## Inventory-Überschneidungen

- fam-c9zj ist die bereits geprüfte Inventory-Fassade.
- Die neue Rendering-Arbeit darf keine fachliche Fassade neben fam-c9zj einführen.
- `InventoryItemActionsSheet` bleibt der Owner für Aktionen an einem einzelnen Los.
- `InventoryScreen` bleibt der Owner für Gruppenwechsel und Rückkehrzustände.
- `use-inventory-mutations.ts` bleibt der Owner für lokale Writes und Outbox-Verträge.
- Konfliktauflösung bleibt in den bestehenden Sync-Ownern.

## Inventory-stabile Exports

Diese Exports bleiben unverändert:

- `InventoryItemGroupSheet` aus `inventory-item-group-sheet.tsx`.
- `formatStateSubtitle` aus `inventory-item-group-sheet.tsx`.
- Alle bestehenden Mutation-Hooks aus `use-inventory-mutations.ts`.
- Die Props bleiben callback-basiert.

Private Plattformkomponenten sollen nicht ohne Bedarf neue öffentliche Exports erhalten.

## Inventory-fokussierter Testplan

Die bestehende Sheet-Suite deckt die Callback-Grenze ab:

- Android-Lose, History, Lot-Auswahl und Close: `inventory-item-group-sheet.test.tsx:76-134`.
- iOS Quick Open, Quick Consume und Loading-Sperre: `:136-189`.
- Android Conflict Discard: `:191-219`.
- Android Conflict Reconfirm: `:220-260`.
- Formatierung ohne Ablaufdatum: `:261-267`.

Die Screen-Suite deckt die fachliche Verdrahtung ab:

- Normale Mengenänderung und Open-Flow: `inventory-screen.test.tsx:281-371`.
- Verbrauch und Rückkehr zur Gruppe: `:372-430`.
- iOS Quick Open und Quick Consume: `:446-474`.
- Plattformabhängige Sheet-Übergänge: `:476-512`.

Die Mutation-Suite deckt die fachliche Persistenz ab:

- Verbrauch und Nullbestand: `use-inventory-mutations.test.tsx:160-212`.
- Öffnen und Split-Verträge: `:645-750`.
- Konflikt-Mutationstests sind nur nötig, wenn die Mutation-Owner geändert werden.

Bei einer reinen Rendering-Extraktion bleiben die bestehenden Callback-Spies maßgeblich. Neue Tests sollen nur Plattformregressionen und Konfliktpanel-Verlust verhindern.

# Überschneidungen und serielle Reihenfolge

## Abhängigkeiten

Die beiden Teile haben keine technische Abhängigkeit voneinander.

Die fachlichen Vorgänger müssen trotzdem jeweils zuerst abgeschlossen sein:

1. fam-a7ex bleibt Vorgänger für die OCR-Authority-Exportgrenze.
2. Danach folgt der OCR-Controller-Auftrag.
3. fam-c9zj bleibt Vorgänger für die Inventory-Fassade.
4. Danach folgt der Inventory-Rendering-Auftrag.

Für den Conductor soll die Umsetzung seriell laufen. Der empfohlene Ablauf ist OCR zuerst und Inventory danach.

Diese Reihenfolge verhindert konkurrierende Änderungen an gemeinsamen Test- und UI-Konventionen. Sie ist keine fachliche Abhängigkeit zwischen OCR und Inventory.

## Begründung der Aufteilung

Der aktuelle Bead soll in zwei spätere Implementierungsaufträge geteilt werden.

### Späterer Auftrag A: OCR-Controller

- Extrahiert den zustandsbehafteten Controller.
- Bewahrt Model-, Workflow-, Persistence- und Queue-Owner.
- Ergänzt die Sequenzgarantie für Review-Save und Confirm.
- Bewahrt `onSaved` bei deferred Assets und Resume-Retry.
- Nutzt gezielte OCR-Flow- und Controller-Tests.

### Späterer Auftrag B: Inventory-Rendering

- Extrahiert nur Plattform-Rendering, falls die Dateigröße weiter sinken soll.
- Entfernt den vorgeschlagenen `useInventoryGroupActions`-Hook.
- Bewahrt callback-only Sheet-Verträge.
- Bewahrt Quick Actions, Konfliktpanel und iOS-/Android-Verhalten.
- Nutzt Sheet- und Screen-Tests sowie bestehende Mutationstests.

## Schlussfolgerung

Ja, fam-2p4t muss in zwei spätere Implementierungsaufträge geteilt werden.

Der OCR-Auftrag ist eine echte Controller-Extraktion. Der Inventory-Auftrag ist höchstens eine Rendering-Extraktion.

Ein gemeinsamer Action-Hook für Inventory wäre eine unnötige Wrapper-Schicht. Die fachlichen Actions liegen bereits an den richtigen Ownern.
