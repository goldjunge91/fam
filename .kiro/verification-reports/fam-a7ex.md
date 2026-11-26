# fam-a7ex: Read-only-Prüfung von `authority/api.ts`

`authority/api.ts` mischt sechs Verantwortungen in einer 1.272 Zeilen langen Datei. Die kleinste saubere Aufteilung braucht einen stabilen Barrel und darf den Upload nicht aus Capture verschieben.

## Auftrag und Prüfgrenzen

- Geprüfter Bead: `fam-a7ex`.
- Bead-Titel: `ocr/authority/api.ts Größe untersuchen (1272 Zeilen)`.
- Bead-Status: offen.
- Acceptance: dieser Bericht unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-a7ex.md`.
- Budget: 30 Minuten ab 24. November 2026, 06:18 CET.
- Prüfmodus: eigenständig und read-only.
- Nicht ausgeführt: Quellcodeänderungen, Teständerungen, Beadänderungen, Build, Migration und vollständige Testsuite.
- Gelesen wurden insbesondere:
  - `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.test.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api-hooks.test.tsx`
  - `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/authority.integration.test.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-history-screen.tsx`
  - `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-detail-screen.tsx`
  - `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/workflow.ts`
  - `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.ts`
  - die zugehörigen History-, Workflow- und Capture-Tests.

## Aktueller Zustand

- `bd prime` wurde ausgeführt.
- `bd show fam-a7ex` wurde ausgeführt.
- Der Bead besitzt keine eingetragenen Abhängigkeiten und keine Kommentare.
- Eine Live-Suche nach `fam-a7ex` mit `gh pr list --state all` lieferte keinen Pull Request.
- `origin/main` steht auf `3d27a98a` (`chore: align Expo SDK 57 patch packages`).
- Der aktuelle Branch `main` steht zwei Commits vor `origin/main`.
- Der Worktree enthält bereits fremde Änderungen an `AGENTS.md`, `CLAUDE.md`, mehrere unversionierte Verification Reports und `.worktrees/`.
- Diese Änderungen wurden nicht berührt.
- `authority/api.ts` ist weiterhin monolithisch. Die Bead-Prämisse ist daher nicht bereits behoben.

## Gesamturteil

Der Bead trifft ein echtes Strukturproblem. Die Datei verbindet Typen, lokale Reads, lokale Writes, React-Query-Adapter und Asset-Read/Delete.

Die Asset-Upload-Aussage im Bead ist jedoch falsch. Authority lädt keine Assets hoch. Authority liest Asset-Metadaten, erzeugt Signed URLs und löscht Assets.

Der Upload bleibt in Capture. Diese Grenze muss die Umsetzung ausdrücklich erhalten.

Eine reine Zeilenreduktion wäre kein Erfolg. Erfolg bedeutet:

- alle bestehenden Barrel-Imports bleiben gültig;
- Query-Keys bleiben bytegleich;
- atomisches `saveReceiptReview` bleibt atomisch;
- Outbox und lokale Mirror-Writes bleiben unverändert;
- Asset-Löschung behält ihre Reihenfolge und Fehlergrenzen;
- Upload und Upload-Retry bleiben in Capture;
- keine neue zyklische Abhängigkeit entsteht.

## Korrektur der Bead-Prämisse: Upload bleibt in Capture

### Belege für den tatsächlichen Upload-Owner

- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.ts:108-143` exportiert `uploadReceiptCapture` und `retryReceiptCaptureUpload`.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.ts:62-72` baut `ReceiptUploadDependencies` mit `assetUploader` und `createSupabaseReceiptAssetUploadAdapter`.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.ts:171-227` verwaltet ausstehende Uploads, Retry und Persistenz.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.ts:281-294` exportiert den Upload-Adapter und die Upload-Queue-Symbole.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/capture/supabase-upload.ts:251-253` ruft `storage.upload` auf.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/capture/supabase-upload.ts:319-326` beschreibt und erzeugt den Capture-Upload-Adapter.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/review/receipt-capture-review-flow.tsx:16,664` verwendet `uploadReceiptCapture` aus Capture.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/workflow.ts:277-441` erhält nur einen optionalen `uploadAssets`-Callback.

### Belege gegen Upload in Authority

- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.ts:969-1040` enthält nur `listReceiptAssets`, Signed-URL-Erzeugung und Asset-Löschung.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.ts:836-870` löscht Storage-Objekte beim permanenten Receipt-Löschen.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.ts:1-13` importiert keine Capture-Datei und keinen Upload-Adapter.
- Die Datei enthält keinen `storage.upload`-Aufruf.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/capture/supabase-upload.ts:319-326` nennt die Grenze ausdrücklich: Capture besitzt Upload und Metadaten-Upsert; Authority besitzt Read/Delete.

**Folge:** `receipt-assets.ts` darf nur Asset-Read, Signed URLs, Delete und den internen Purge-Helfer enthalten. Upload-Code bleibt unter `capture/`.

## Vollständige Export- und Abhängigkeitsmatrix

### 1. Typen und Asset-Konstante

| Aktueller Export | Position | Direkte Abhängigkeiten | Zielowner | Verbraucher und Tests |
|---|---:|---|---|---|
| `RECEIPT_ASSET_SIGNED_URL_TTL_SECONDS` | `:18` | keine Laufzeitabhängigkeit | `receipt-assets.ts` | `api.test.ts`, Asset-URL-Test |
| `LocalReceiptRow` | `:20-36` | `ReceiptProcessingStatus` | `receipt-types.ts` | History-Screens, `api.test.ts`, History-Tests |
| `LocalReceiptItemRow` | `:38-56` | `ReceiptItemReviewStatus` | `receipt-types.ts` | Queries, Item-Tests, Detail-Screen |
| `LocalConfirmedReceiptItemRow` | `:58-61` | `LocalReceiptItemRow` | `receipt-types.ts` | `getConfirmedReceiptItems`, Detail-Screen |
| `ReceiptAssetRow` | `:63` | generiertes `Database`-Schema | `receipt-types.ts` | Asset-Queries, Detail-Screen, Hook-Test |
| `ReceiptApiDependencies` | `:65-69` | `SqlDatabase`, `TypedSupabaseClient` | `receipt-types.ts` | Workflow, alle lokalen und Asset-Tests |
| `CreateReceiptInput` | `:71-80` | `RECEIPT_CURRENCY`, `ReceiptProcessingStatus` | `receipt-types.ts` | Workflow, Receipt-Mutationen |
| `UpdateReceiptInput` | `:82-90` | keine | `receipt-types.ts` | Receipt-Mutationen |
| `CreateReceiptItemInput` | `:92-106` | `ReceiptItemReviewStatus` | `receipt-types.ts` | Workflow, Item-Mutationen |
| `UpdateReceiptItemInput` | `:108-122` | keine | `receipt-types.ts` | Item-Mutationen |
| `ReceiptReference` | `:124-127` | keine | `receipt-types.ts` | Receipt-Mutationen, Asset-Purge |
| `ReceiptItemReference` | `:129-132` | keine | `receipt-types.ts` | Workflow, Item-Mutationen |
| `ConfirmReceiptInput` | `:134` | `ReceiptReference` | `receipt-types.ts` | Workflow, Receipt-Mutationen |
| `SaveReceiptReviewInput` | `:136-140` | Create-Input-Typen | `receipt-types.ts` | `saveReceiptReview`, Workflow-Test |
| `SaveReceiptReviewResult` | `:142-145` | `LocalReceiptRow` | `receipt-types.ts` | Workflow-Adapter |
| `ReceiptAssetReference` | `:147-150` | keine | `receipt-types.ts` | Asset-Read/Delete |
| `ReceiptAssetSignedUrlInput` | `:152` | `ReceiptAssetReference` | `receipt-types.ts` | Detail-Screen, Asset-Tests |
| `DeleteReceiptAssetInput` | `:154` | Signed-URL-Input | `receipt-types.ts` | Detail-Screen, Asset-Hook |

`ReceiptApiDependencies` bleibt der gemeinsame Boundary-Typ. Die Default-Erzeugung von Datenbank und Supabase bleibt in privaten Implementierungsmodulen.

### 2. Typisierte Query-Keys

| Aktueller Export | Position | Verhalten und Abhängigkeiten | Zielowner | Verbraucher und Tests |
|---|---:|---|---|---|
| `receiptsQueryKey` | `:156-158` | nur Schlüsselbildung mit `householdId` | `receipt-queries.ts` | `useReceipts`, Invalidation |
| `confirmedReceiptsQueryKey` | `:160-162` | nur Schlüsselbildung mit `householdId` | `receipt-queries.ts` | `useConfirmedReceipts`, History |
| `receiptQueryKey` | `:164-166` | Receipt-Detail-Schlüssel | `receipt-queries.ts` | `useReceipt`, Invalidation |
| `receiptItemsQueryKey` | `:168-173` | Receipt-Item-Schlüssel | `receipt-queries.ts` | beide Item-Queries, Invalidation |
| `receiptAssetsQueryKey` | `:175-180` | Asset-Metadaten-Schlüssel | `receipt-queries.ts` | Asset-Query, Invalidation |
| `receiptAssetSignedUrlQueryKey` | `:182-188` | Asset-Key plus `signed-url` und `assetId` | `receipt-queries.ts` | Detail-Screen, Asset-Hook, Hook-Test |

Wichtige Invariante: `useReceiptItems` und `useConfirmedReceiptItems` verwenden absichtlich denselben `receiptItemsQueryKey` (`:1120-1141`). Diese Identität darf der Refactor nicht verändern.

### 3. Lokale Receipt-Reads

| Aktueller Export | Position | Lokale Abhängigkeiten | Zielowner | Belegende Tests |
|---|---:|---|---|---|
| `getReceipts` | `:271-290` | `SqlDatabase`, `databaseFor`, `requireText`, lokale Receipt- und Store-Tabellen | `receipt-queries.ts` | `api.test.ts:162-184` |
| `getConfirmedReceipts` | `:292-313` | gleiche Reads plus `processing_status = 'confirmed'` | `receipt-queries.ts` | `api.test.ts:186-228` |
| `getReceipt` | `:315-335` | Receipt- und Store-Join, Tombstone-Filter | `receipt-queries.ts` | `api.test.ts`, Workflow- und Hook-Tests |
| `getReceiptItems` | `:337-353` | lokale Item-Tabelle, Receipt- und Haushaltsfilter | `receipt-queries.ts` | `api.test.ts`, Integration |
| `getConfirmedReceiptItems` | `:355-377` | lokale Item- und Product-Join, Statusfilter | `receipt-queries.ts` | `api.test.ts`, Detail-Integration |

Diese Reads bleiben local-first. Sie dürfen keine React-Query-Abhängigkeit benötigen.

### 4. Lokale Receipt-Operationen

| Aktueller Export | Position | Lokale und fachliche Abhängigkeiten | Zielowner | Belegende Tests |
|---|---:|---|---|---|
| `createReceipt` | `:379-416` | DB, Outbox, Mirror-Write, Zeitstempel, EUR-Prüfung | `receipt-mutations.ts` | `api.test.ts:99-125`, Hook-Test |
| `updateReceipt` | `:418-454` | lokaler Read, Statuskorrektur, Outbox, Mirror-Write | `receipt-mutations.ts` | `api.test.ts:235-263`, Hook-Test |
| `confirmReceipt` | `:456-486` | lokaler Read, Statusübergang, Outbox, Mirror-Write | `receipt-mutations.ts` | `api.test.ts:235-263`, Integration |
| `saveReceiptReview` | `:493-634` | atomare Transaktion, Receipt- und Item-Payloads, Outbox, Mirror-Write | `receipt-mutations.ts` | `api.test.ts:307-389`, Workflow-Test |
| `reopenReceipt` | `:636-665` | lokaler Read, Statusübergang, Outbox, Mirror-Write | `receipt-mutations.ts` | `api.test.ts:235-263`, Hook-Test |
| `deleteReceipt` | `:872-883` | `changeDeletedState`, Outbox, Mirror-Write | `receipt-mutations.ts` | `api.test.ts:162-184`, Hook-Test |
| `deleteReceiptPermanently` | `:890-925` | lokaler Item-Read, Asset-Purge, atomare Receipt-/Item-Tombstones | `receipt-mutations.ts` | `api.test.ts:423-477`, Integration |
| `restoreReceipt` | `:927-938` | `changeDeletedState`, Outbox, Mirror-Write | `receipt-mutations.ts` | Hook-Test |
| `softDeleteReceipt` | `:966` | Alias von `deleteReceipt` | `receipt-mutations.ts` | Stabilitäts-Export |

`saveReceiptReview` bleibt bei Receipt-Mutationen. Die Funktion schreibt Receipt und Items in einer Transaktion. Eine Verlagerung in Item-Mutationen würde die atomare Grenze unnötig teilen.

`deleteReceiptPermanently` bleibt ebenfalls bei Receipt-Mutationen. Die öffentliche Aktion löscht einen Receipt und seine Items. Der Asset-Purge ist nur ein interner Helfer aus `receipt-assets.ts`.

### 5. Lokale Item-Operationen

| Aktueller Export | Position | Lokale und fachliche Abhängigkeiten | Zielowner | Belegende Tests |
|---|---:|---|---|---|
| `createReceiptItem` | `:667-716` | DB, Outbox, Mirror-Write, Positions- und Zahlenprüfung | `receipt-item-mutations.ts` | `api.test.ts:136-160`, Integration |
| `updateReceiptItem` | `:718-776` | lokaler Item-Read, Korrekturstatus, Outbox, Mirror-Write | `receipt-item-mutations.ts` | `api.test.ts:265-305`, Hook-Test |
| `confirmReceiptItem` | `:778-809` | lokaler Item-Read, Statusübergang, Outbox, Mirror-Write | `receipt-item-mutations.ts` | `api.test.ts:265-305`, Integration |
| `deleteReceiptItem` | `:940-951` | `changeDeletedState`, Outbox, Mirror-Write | `receipt-item-mutations.ts` | `api.test.ts:265-305`, Hook-Test |
| `restoreReceiptItem` | `:953-964` | `changeDeletedState`, Outbox, Mirror-Write | `receipt-item-mutations.ts` | `api.test.ts:265-305`, Hook-Test |
| `softDeleteReceiptItem` | `:967` | Alias von `deleteReceiptItem` | `receipt-item-mutations.ts` | Stabilitäts-Export |

Die Item-Mutationen benötigen keinen Supabase-Client. Sie bleiben lokale Outbox-Operationen.

### 6. Asset-Read, Signed URLs und Delete

| Aktueller Export | Position | Laufzeitabhängigkeiten | Zielowner | Belegende Tests |
|---|---:|---|---|---|
| `listReceiptAssets` | `:969-984` | Supabase, `receipt_assets`, Haushalts- und Receipt-Filter | `receipt-assets.ts` | `api.test.ts:508-545`, Integration |
| `createReceiptAssetSignedUrl` | `:997-1011` | Supabase Storage, Bucket `receipt-images`, Pfadprüfung | `receipt-assets.ts` | `api.test.ts:508-545`, Integration |
| `getReceiptAssetSignedUrl` | `:1013` | Alias von `createReceiptAssetSignedUrl` | `receipt-assets.ts` | Barrel-Stabilität |
| `deleteReceiptAsset` | `:1015-1038` | Supabase Storage Delete, Metadaten-Tombstone, Pfadprüfung | `receipt-assets.ts` | `api.test.ts:508-624`, Integration |
| `removeReceiptAsset` | `:1040` | Alias von `deleteReceiptAsset` | `receipt-assets.ts` | Barrel-Stabilität |

Der private `purgeReceiptAssets`-Helfer (`:836-870`) gehört ebenfalls in `receipt-assets.ts`. Er wird nur von `deleteReceiptPermanently` verwendet. Er darf nicht als Upload-API exportiert werden.

### 7. React-Query-Adapter

Die Datei importiert React Query aktuell in `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.ts:1`. Die Adapter liegen am Dateiende.

| Adaptergruppe | Aktuelle Position | Exporte | Abhängigkeiten | Zielowner |
|---|---:|---|---|---|
| Receipt- und Item-Queries | `:1092-1141` | `useReceipts`, `useConfirmedReceipts`, `useReceipt`, `useReceiptItems`, `useConfirmedReceiptItems` | Query-Keys, `getDatabase`, lokale Reads | `react-query-adapters.ts` |
| Asset-Query | `:1143-1150` | `useReceiptAssets` | Asset-Query-Key, `listReceiptAssets` | `react-query-adapters.ts` |
| Asset-Mutation | `:1152-1176` | `useDeleteReceiptAssetMutation` | Asset-Core, Asset-Keys, Signed-URL-Key | `react-query-adapters.ts` |
| Receipt-Mutationen | `:1178-1236` | `useCreateReceiptMutation`, `useUpdateReceiptMutation`, `useConfirmReceiptMutation`, `useReopenReceiptMutation`, `useDeleteReceiptMutation`, `useRestoreReceiptMutation` | Receipt-Core, Query-Invalidierung, Asset-Cache | `react-query-adapters.ts` |
| Item-Mutationen | `:1238-1272` | `useUpdateReceiptItemMutation`, `useConfirmReceiptItemMutation`, `useDeleteReceiptItemMutation`, `useRestoreReceiptItemMutation` | Item-Core, Query-Invalidierung | `react-query-adapters.ts` |

Die Adaptergruppe enthält insgesamt sechs Query-Hooks und elf Mutation-Hooks.

Private Adapter-Helfer:

- `invalidateReceiptQueries` (`:1042-1060`) invalidiert Receipt-, bestätigte Receipt-, Detail- und Item-Keys.
- Der Helfer invalidiert zusätzlich `['sync-status']`.
- `cancelReceiptAssetQueries` (`:1062-1069`) stoppt Asset-Queries vor Löschungen.
- `discardReceiptAssetQueries` (`:1071-1079`) stoppt und entfernt Asset-Queries.
- `invalidateReceiptAssetQueries` (`:1081-1090`) invalidiert den exakten Asset-Key.

Diese Helfer dürfen nicht in lokale Core-Operationen gelangen. Die Core-Operationen kennen keinen QueryClient.

## Direkte Consumer-Matrix

| Absoluter Pfad | Importierte Authority-Symbole | Bedeutung |
|---|---|---|
| `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/workflow.ts:2-12` | `ConfirmReceiptInput`, `CreateReceiptInput`, `CreateReceiptItemInput`, `ReceiptApiDependencies`, `ReceiptItemReference`, `createReceipt`, `createReceiptItem`, `confirmReceiptItem`, `confirmReceipt`, `saveReceiptReview` | Workflow schreibt Review-Daten und erhält einen optionalen Upload-Callback. |
| `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-history-screen.tsx:11` | `LocalReceiptRow`, `useConfirmedReceipts` | History liest bestätigte lokale Receipts. |
| `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-detail-screen.tsx:13-20` | `createReceiptAssetSignedUrl`, `receiptAssetSignedUrlQueryKey`, `useConfirmedReceiptItems`, `useDeleteReceiptAssetMutation`, `useDeleteReceiptMutation`, `useReceipt`, `useReceiptAssets` | Detail-Screen liest Receipt, Items und Assets. Er löscht Assets oder den gesamten Receipt. |
| `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/authority.integration.test.ts:1-14` | Receipt-Reads, Receipt-/Item-Writes sowie Asset-Read/Delete | Integration über Supabase, lokalen Mirror, Outbox und Storage. |
| `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.test.ts:1-23` | lokale Receipt-, Item- und Asset-Core-Exports über `./api` | Unit-Abdeckung für lokale Writes, Status, Tombstones und Asset-Grenzen. |
| `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api-hooks.test.tsx:10-30` | Query-Keys, alle Query-Hooks und alle Mutation-Hooks | React-Query-Adapter und Cache-Verhalten. |
| `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-history-screen.test.tsx:67-69` | Mock von `useConfirmedReceipts` aus dem Barrel | Belegt den stabilen Mock-Pfad. |
| `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-detail-screen.test.tsx:51-113` | Mock von Detail-, Asset- und Mutation-Exports aus dem Barrel | Belegt den stabilen Mock-Pfad für den Detail-Screen. |

Weitere Upload-Consumer importieren nicht aus Authority:

- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/review/receipt-capture-review-flow.tsx:16,664` importiert `uploadReceiptCapture` aus Capture.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.test.ts:1-8,92-294` prüft Capture, Upload, Retry und Resume.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/capture/supabase-upload.test.ts:1-308` prüft Storage-Upload und Metadaten-Upsert.

## Private Abhängigkeiten und Zyklusrisiken

Die folgenden privaten Funktionen liegen aktuell gemeinsam in `api.ts`:

| Funktion | Position | Verwendet durch | Empfohlener neuer Owner |
|---|---:|---|---|
| `timestamps` | `:190-195` | alle lokalen Mutationen | `receipt-local.ts` |
| `databaseFor` | `:197-199` | lokale Reads und Mutationen | `receipt-local.ts` |
| `supabaseFor` | `:201-209` | Asset-Read/Delete/Purge | `receipt-assets.ts` |
| `requireText` | `:211-214` | Reads, Receipt-/Item-Mutationen, Assets | `receipt-local.ts` plus Asset-lokale Verwendung |
| `requireCents` | `:216-218` | Receipt- und Item-Mutationen | `receipt-local.ts` |
| `requirePosition` | `:220-224` | Item-Mutationen und Review-Save | `receipt-local.ts` |
| `requirePositiveNumber` | `:226-230` | Item-Mutationen und Review-Save | `receipt-local.ts` |
| `enqueueStructuredMutation` | `:232-251` | einzelne lokale Mutationen | `receipt-local.ts` |
| `structuredMutation` | `:253-269` | atomare Review- und Löschtransaktionen | `receipt-local.ts` |
| `changeDeletedState` | `:811-832` | Receipt- und Item-Delete/Restore | jeweiliger Mutations-Owner oder `receipt-local.ts` |
| `purgeReceiptAssets` | `:836-870` | `deleteReceiptPermanently` | `receipt-assets.ts`, nicht öffentlich |
| `assertReceiptAssetPath` | `:986-995` | Signed URL und Asset Delete | `receipt-assets.ts` |
| `invalidateReceiptQueries` | `:1042-1060` | alle React-Query-Mutationen | `react-query-adapters.ts` |
| Asset-Cache-Helfer | `:1062-1090` | Receipt- und Asset-Löschadapter | `react-query-adapters.ts` |

Ein gemeinsames privates `receipt-local.ts` verhindert doppelte Outbox- und Zeitstempel-Logik. Ein öffentlicher Import über `api.ts` wäre falsch. Die Barrel-Datei darf nur öffentliche Symbole weiterreichen.

## Kleinste zyklusfreie Dateistruktur

Die kleinste Struktur ohne Core-zu-Adapter-Abhängigkeit umfasst acht Dateien:

```text
/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/
├── api.ts                         # stabiler öffentlicher Barrel
├── receipt-types.ts               # öffentliche gemeinsame Typen
├── receipt-local.ts               # private DB-, Validierungs- und Outbox-Helfer
├── receipt-queries.ts             # Query-Keys und lokale Reads
├── receipt-mutations.ts           # lokale Receipt-Writes und Receipt-Delete/Restore
├── receipt-item-mutations.ts      # lokale Item-Writes und Item-Delete/Restore
├── receipt-assets.ts              # Asset-Read, Signed URLs, Delete, interner Purge
└── react-query-adapters.ts        # alle useQuery/useMutation-Adapter und Invalidation
```

### Abhängigkeitsrichtung

```mermaid
graph TD
  B[api.ts Barrel] --> T[receipt-types.ts]
  B --> Q[receipt-queries.ts]
  B --> R[receipt-mutations.ts]
  B --> I[receipt-item-mutations.ts]
  B --> A[receipt-assets.ts]
  B --> H[react-query-adapters.ts]
  Q --> T
  Q --> L[receipt-local.ts]
  R --> T
  R --> L
  R --> Q
  R --> A
  I --> T
  I --> L
  A --> T
  H --> T
  H --> Q
  H --> R
  H --> I
  H --> A
```

Regeln für diese Richtung:

- `api.ts` re-exportiert nur. Kein Modul importiert den Barrel.
- `receipt-types.ts` importiert nur bestehende Domain-Typen, `Database`, `SqlDatabase` und `TypedSupabaseClient` als Typen.
- `receipt-local.ts` importiert DB, Outbox, Mirror-Write und bestehende Domain-Validierung.
- `receipt-queries.ts` verwendet `receipt-local.ts` und enthält keine Mutationsimporte.
- `receipt-mutations.ts` verwendet Receipt-Queries für lokale Reads.
- `receipt-mutations.ts` verwendet `receipt-assets.ts` nur für den internen Asset-Purge.
- `receipt-item-mutations.ts` verwendet nur Typen und lokale Helfer.
- `receipt-assets.ts` verwendet Typen und Supabase. Es importiert keine Receipt-Mutationen.
- `react-query-adapters.ts` ist die einzige React-Query-Schicht. Sie importiert alle Core-Owner, aber kein Core-Modul importiert sie.
- `capture/` bleibt außerhalb dieses Graphen. Authority importiert keinen Upload-Code.

### Warum weniger Dateien riskant sind

- Ohne `receipt-local.ts` würden Outbox-, Zeitstempel- und Validierungshelfer dupliziert.
- Ohne `react-query-adapters.ts` blieben lokale Core-Operationen an React Query gekoppelt.
- Wenn Item-Mutationen private Helfer aus `receipt-mutations.ts` importieren, entsteht unnötige Richtungsabhängigkeit.
- Wenn `receipt-assets.ts` Receipt-Mutationen importiert, entsteht beim permanenten Delete ein Zyklusrisiko.
- Wenn neue Dateien den Barrel importieren, entsteht ein Barrel-Zyklus.

Die Bead-Namen `receipt-queries.ts`, `receipt-mutations.ts`, `receipt-item-mutations.ts`, `receipt-assets.ts` und `receipt-types.ts` bleiben damit erhalten. Zwei private Schichten machen die Richtung belastbar.

## Konkrete Lösungsempfehlung

1. `receipt-types.ts` anlegen.
   - Alle 17 gemeinsamen Typen aus `api.ts:20-154` verschieben.
   - `ReceiptAssetRow` weiter aus dem generierten `Database`-Typ ableiten.
   - Keine Laufzeitlogik hinzufügen.
2. `receipt-local.ts` anlegen.
   - `timestamps`, `databaseFor`, `requireText`, `requireCents`, `requirePosition`, `requirePositiveNumber` verschieben.
   - `enqueueStructuredMutation` und `structuredMutation` verschieben.
   - Diese Exporte nicht aus `api.ts` weiterreichen.
3. `receipt-queries.ts` anlegen.
   - Alle sechs Query-Key-Funktionen verschieben.
   - `getReceipts`, `getConfirmedReceipts`, `getReceipt`, `getReceiptItems` und `getConfirmedReceiptItems` verschieben.
4. `receipt-mutations.ts` anlegen.
   - `createReceipt`, `updateReceipt`, `confirmReceipt`, `saveReceiptReview`, `reopenReceipt` verschieben.
   - `deleteReceipt`, `deleteReceiptPermanently`, `restoreReceipt` und `softDeleteReceipt` verschieben.
   - `saveReceiptReview` bleibt eine atomare Receipt-Operation.
   - `deleteReceiptPermanently` ruft den privaten Asset-Purge auf.
5. `receipt-item-mutations.ts` anlegen.
   - `createReceiptItem`, `updateReceiptItem`, `confirmReceiptItem`, `deleteReceiptItem`, `restoreReceiptItem` verschieben.
   - `softDeleteReceiptItem` als Alias erhalten.
6. `receipt-assets.ts` anlegen.
   - `RECEIPT_ASSET_BUCKET`, `RECEIPT_ASSET_SIGNED_URL_TTL_SECONDS`, `supabaseFor`, `purgeReceiptAssets` und `assertReceiptAssetPath` hier besitzen.
   - `listReceiptAssets`, Signed-URL-Funktionen und Asset-Delete verschieben.
   - Keinen Upload- oder Retry-Export hinzufügen.
7. `react-query-adapters.ts` anlegen.
   - Alle sechs Query-Hooks und elf Mutation-Hooks verschieben.
   - Alle vier Query-Invalidierungs- und Asset-Cache-Helfer verschieben.
   - Query-Key-Arrays unverändert verwenden.
8. `api.ts` als stabilen Barrel neu aufbauen.
   - Öffentliche Typen und Funktionen aus den sechs öffentlichen Modulen re-exportieren.
   - Private Helfer nicht exportieren.
   - Bestehende Consumer nicht umstellen.
9. `workflow.ts` unverändert lassen.
   - `ReceiptAuthorityWriter` und der optionale `uploadAssets`-Callback bleiben die Integrationsgrenze.
10. Capture unverändert lassen.
   - `uploadReceiptCapture`, Retry, Storage-Upload und Metadaten-Upsert bleiben unter `capture/`.

## Fokussierte Testabdeckung für die spätere Umsetzung

Die Prüfung änderte keine Tests. Für die Implementierung sind diese fokussierten Tests ausreichend:

- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.test.ts`
  - lokale Receipt-Reads und Writes (`:88-389`);
  - lokale Item-Mutationen und inverse Delete-/Restore-Aktionen;
  - atomisches `saveReceiptReview`;
  - Asset-Read, Signed URL, Asset Delete und permanentes Receipt-Löschen (`:400-671`).
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api-hooks.test.tsx`
  - alle Query-Hooks;
  - alle Receipt-/Item-Mutation-Hooks;
  - Asset-Cache-Filter und Signed-URL-Cache-Löschung;
  - zusätzlich gezielt die Identität von `receiptItemsQueryKey` für beide Item-Hooks prüfen.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/authority.integration.test.ts`
  - RLS, Remote-Konvergenz, Outbox/Mirror und Storage-Purge unverändert abdecken.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-history-screen.test.tsx`
  - stabilen Barrel-Mock für `useConfirmedReceipts` erhalten.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-detail-screen.test.tsx`
  - stabilen Barrel-Mock für Detail-, Asset- und Mutation-Symbole erhalten.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/workflow.test.ts`
  - atomaren Authority-Writer, `uploadAssets`, Deferred Upload und Pending-Result erhalten.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.test.ts`
  - Capture-Upload, Retry, Persistenz und Resume weiter gegen Capture testen.
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/capture/supabase-upload.test.ts`
  - tatsächlichen Storage-Upload und `receipt_assets`-Metadaten-Upsert weiter separat testen.

Nach der Umsetzung sollen nur diese betroffenen Tests gezielt laufen. Eine vollständige Testsuite oder ein Build ist für diese Prüfung nicht erforderlich.

## Überschneidungen und Reihenfolge

- `workflow.ts` ist die einzige produktive Brücke zwischen Receipt-Authority und Capture-Upload.
- Die History-Screens sind Consumer des stabilen Barrels und dürfen nicht auf interne Dateien wechseln.
- `authority.integration.test.ts` prüft zusätzlich Storage. Eine Verschiebung von `purgeReceiptAssets` darf deshalb die lokale Tombstone-Reihenfolge nicht verändern.
- Capture-Upload-Tests gehören fachlich nicht in den Authority-Refactor.
- Es existiert kein verknüpfter oder offener PR für `fam-a7ex`.
- Der Bead besitzt keine eingetragenen Bead-Abhängigkeiten.

## Entscheidungsfrage

Soll die Umsetzung mit acht Dateien einschließlich privatem `receipt-local.ts`, separatem `react-query-adapters.ts` und stabilem `api.ts`-Barrel erfolgen?

**Empfehlung: Ja.** Diese Struktur trennt Core und React Query, vermeidet Zyklen und schützt atomare Writes.

Die Upload-Prämisse soll dabei korrigiert werden. `receipt-assets.ts` erhält nur Read, Signed URL, Delete und internen Purge. Capture bleibt Upload-Owner.

## Urteil

`fam-a7ex` ist fachlich berechtigt. Die Datei ist nicht wegen ihrer Zeilenzahl problematisch, sondern wegen ihrer vermischten Verantwortungen.

Die empfohlene Aufteilung ist umsetzbar, ohne bestehende Consumer zu ändern. Der stabile `api.ts`-Barrel schützt Workflow, History-Screens und bestehende Tests.

Nicht geprüft wurden Laufzeitverhalten, Builds und Tests. Der Auftrag verlangte ausdrücklich eine read-only Prüfung ohne diese Ausführung.
