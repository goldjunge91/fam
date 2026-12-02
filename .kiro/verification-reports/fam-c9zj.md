# fam-c9zj: Eigenständige Read-only-Codeprüfung

Die Prüfung betrachtet Lifecycle und Mutationen in zwei seriellen Teilen. Der geplante Split reduziert Dateigröße, aber nur ein Teil davon trennt echte Verantwortungen.

## 1. Auftrag und Ausgangslage

Geprüft wurde ausschließlich der Bead `fam-c9zj`.

- `bd prime` lief erfolgreich.
- `bd show fam-c9zj` bestätigt den Auftrag:
  - `inventory-lifecycle.ts` umfasst 1167 Zeilen.
  - `use-inventory-mutations.ts` umfasst 1104 Zeilen.
  - Die geplante Trennung betrifft Open-, Undo-, Add-, Remove-, Move-, Waste- und Undo-Bereiche.
- Vor dem Bericht zeigte `git log origin/main -5 --oneline` den Stand `3d27a98a chore: align Expo SDK 57 patch packages`.
- Vor dem Bericht zeigte `gh pr list --state all --search "fam-c9zj"` keinen passenden Pull Request.
- Die geplanten neuen Dateien `lifecycle-open.ts`, `lifecycle-undo.ts` und `inventory-mutation-types.ts` existieren im aktuellen Projekt nicht.
- Der Bead ist damit noch nicht umgesetzt.
- Der Arbeitsbaum enthielt bereits Änderungen an `AGENTS.md`, `CLAUDE.md`, `.kiro/specs/gamification/` sowie ungetrackte Verzeichnisse. Diese Prüfung hat sie nicht berührt.

Gelesene Quellen:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.test.ts`
- `/Volumes/Programme/github/family_app/fam/test/adversarial-inventory-lifecycle.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.integration.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.harness.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`

Es gab keine Quellcode-, Test- oder Bead-Änderung. Es gab keinen Build und keine Testausführung.

## 2. Teil 1: Lifecycle

### 2.1 Echte Owner

| Verantwortung | Aktueller Owner | Befund |
|---|---|---|
| Fachliches Item-Modell | `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:12-36` | `LifecycleItem` und `OpenInventoryPlan` werden von Open-Planung und Mutations-Hook gemeinsam verwendet. |
| Open-Planung | `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:60-127` | `toIsoTimestamp`, `assertValidOpenQuantity` und `planOpenInventoryItem` bilden eine geschlossene Einheit. Die Einheit nutzt `calculateOpenedExpiryDate`. |
| Undo-Zeit und Undo-Notizen | `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:38-58` | `UNDO_WINDOW_MS`, `InventoryUndoMode`, `inventoryUndoMode` und `undoTransactionNotes` gehören zusammen. |
| Undo-Helfer | `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:129-137` | `canUndoTransaction` wird direkt von `inventoryUndoMode` benötigt. `inverseTransactionType` wird vom Mutations-Hook benötigt. Beide gehören zum Undo-Bereich. |
| V1-Operationstypen | `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:141-355` | Der Bereich definiert neun Operationen, ihre Unionen, `MergeSnapshotV1`, Footprint-Typen und Validation-Typen. |
| Schema und Payload-Validierung | `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:357-1069` | Allowed Keys, String-Prüfung, verschachteltes `MergeSnapshotV1`, alle neun Switch-Zweige, Fehlerobjekte und `assertValidInventoryOperation` bilden den fachlichen Vertrags-Owner. |
| Operation-Footprint | `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:327-339` und `:1071-1167` | `emptyFootprint` und `computeInventoryOperationFootprint` bestimmen Erzeugung, Änderung, Wiederherstellung, Tombstone und Ledger-Reversal. |

### 2.2 Abdeckung und direkte Consumer

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.test.ts:1-17` importiert die gesamte öffentliche Oberfläche.
- Die Tests ab `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.test.ts:54` prüfen Open-Planung, Undo-Zeit, Undo-Notizen und inverse Transaktionstypen.
- Weitere Tests prüfen alle neun V1-Operationen, strikte Payload-Schlüssel, Mengen-Grenzen und Footprints.
- `/Volumes/Programme/github/family_app/fam/test/adversarial-inventory-lifecycle.test.ts:3-6` importiert `validateInventoryOperation`, `computeInventoryOperationFootprint` und `ALL_CANONICAL_OPERATION_TYPES`.
- Der adversarial Test prüft Prototyp-Manipulation, unbekannte Schlüssel, Mengen-Grenzen, Nullwerte, Zeit-Strings und den `sealed_partial`-Footprint.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:31-36` importiert `inventoryUndoMode`, `inverseTransactionType`, `planOpenInventoryItem`, `LifecycleItem` und `undoTransactionNotes`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.ts:5-7` importiert und re-exportiert `InventoryTransactionType`.

### 2.3 Entlastung durch den vorgeschlagenen Split

Die vorgeschlagene Open-Datei bewegt mit `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:60-127` einen kleinen, echten Verantwortungsbereich. Der vorgeschlagene Undo-Bereich bewegt mit `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts:38-137` ebenfalls einen geschlossenen Bereich.

Die Verschiebung muss jedoch vollständig erfolgen:

- `canUndoTransaction` darf nicht im alten Modul bleiben, weil `inventoryUndoMode` davon abhängt.
- `inverseTransactionType` muss mit den Undo-Helfern oder einem eindeutig benannten Transaktionsmodul umziehen.
- `InventoryTransactionType`, `LifecycleItem` und `OpenInventoryPlan` müssen über das bestehende Modul weiter verfügbar bleiben.
- `undoTransactionNotes` hat aktuell einen ungenutzten `_type`-Parameter. Der Split darf daraus keine zusätzliche Abhängigkeit erzeugen.

Die Hauptlast bleibt danach im alten Modul:

- Typen und Operation-Schema liegen in `:141-355`.
- Validierung und Fehlermodell liegen in `:357-1069`.
- Footprint-Berechnung liegt in `:1071-1167`.

Damit bewegt der Vorschlag nur Randbereiche. Er reduziert die Datei sichtbar, aber nicht die fachliche Hauptlast. Das Ziel "vermischte Operationen entflechten" wird für Open und Undo erreicht. Das Ziel "große fachliche Datei deutlich reduzieren" wird für den V1-Vertrag, die Validierung und den Footprint nicht erreicht.

### 2.4 Lifecycle-Entscheidungsfrage

Soll `fam-c9zj` als risikoarmer Split von Open und Undo abgenommen werden, obwohl der V1-Vertragsbereich im alten Modul bleibt? Oder soll der Bead zusätzlich die V1-Typen, Validierung und Footprint-Berechnung in eigene Owner aufteilen?

Meine Empfehlung ist ein zweistufiges Vorgehen:

1. Open und Undo zuerst ohne Verhaltensänderung verschieben.
2. Eine weitere Aufteilung von V1-Typen, Validierung und Footprint nur als eigener Schritt mit eigener Abnahme durchführen.

So bleibt der fachliche Vertrag zuerst an einem Ort. Ein scheinbarer Size-Refactor darf den Validierungsvertrag nicht auf mehrere Dateien verteilen.

## 3. Teil 2: Mutationen

### 3.1 Vollständige öffentliche Oberfläche

| Gruppe | Aktueller Export und Owner | Echte Verantwortung |
|---|---|---|
| Typen | `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts:44-58` | `FridgeItem` beschreibt Add-Eingaben. |
| Add | `:230-304` `useAddFridgeItemMutation` | Erstellt Bestand und Zugangstransaktion. Nutzt `transactionMutation`. |
| Mengen-Update | `:306-407` `useUpdateInventoryItemQuantityMutation` | Verarbeitet Delta, serialisiert lokale Zugriffe und erzeugt `adjust_quantity`. Bei null entsteht ein Soft-Delete. |
| Update-Typen | `:410-440` `FridgeItemQuantityCorrection`, `FridgeItemMetadataPatch`, `UpdateFridgeItemInput` | Trennt Metadaten-Patch von bewusster Compare-and-set-Mengenkorrektur. |
| Zusammengesetztes Update | `:442-640` `useUpdateFridgeItemMutation` | Führt Metadaten-Patch, Mengen-Korrektur und Lagerortwechsel atomar in einer exklusiven Transaktion zusammen. |
| Open | `:642-746` `useOpenInventoryItemMutation` | Liest den aktuellen lokalen Bestand, ruft die Lifecycle-Planung auf und enqueut In-place-Update oder atomaren Split. |
| Waste | `:748-803` `useWasteInventoryItemMutation` | Soft-Deleted den Bestand und schreibt eine Waste-Ledgerzeile. |
| Move | `:805-846` `useMoveInventoryItemMutation` | Erzeugt einen gruppierten Lagerortwechsel. |
| Undo | `:857-1066` inklusive `enqueueQuantityReversal`, `enqueueMoveReversal`, `isMoveTransaction` und `useUndoInventoryTransactionMutation` | Unterscheidet Mengen-Undo und Move-Undo, prüft Provenienz und 24-Stunden-Modus. |
| Konflikt verwerfen | `:1068-1086` inklusive `invalidateAfterConflictResolution` und `useDiscardInventoryConflictMutation` | Verwirft einen dauerhaft gescheiterten Konflikt über den Remote-Sync-Resolver. |
| Konflikt erneut bestätigen | `:1089-1104` `useReconfirmInventoryConflictMutation` | Erzeugt eine neue manuelle Korrektur mit Actor und neuen IDs. |

Es gibt aktuell keinen separaten `useRemove...`-Hook. Entfernen wird durch `useUpdateInventoryItemQuantityMutation` mit negativem Delta bis null oder durch `useWasteInventoryItemMutation` abgebildet. Ein neues `use-inventory-remove.ts` würde daher eine neue fachliche Grenze erfinden, wenn es nicht nur den bestehenden Mengen-Hook beherbergt.

Ebenso gibt es keinen separaten `useCorrect...`- oder `useReseal...`-Export. Mengen-Korrektur, Metadatenänderung und Wieder-Versiegelung laufen über `useUpdateFridgeItemMutation`. Diese Zusammensetzung muss bei der Aufteilung erhalten bleiben.

### 3.2 Update-Hooks und atomare Zusammensetzung

`useUpdateFridgeItemMutation` ist kein einfacher Metadaten-Hook:

- Der Hook prüft Mengen vor dem Datenbankzugriff in `:444-458`.
- Er liest den frischen lokalen Bestand in `:458-480`.
- Er sammelt Metadaten, Mengen-Korrektur und Move-Mutationen in `:493-628`.
- `groupedMoveMutation` wird dort in `:610-622` nur bei positiver effektiver Menge aufgerufen.
- Die gesamte Liste wird über `enqueueMutationsInExclusiveTransaction` in `:458` atomar enqueued.

Die Unit-Tests decken diese Komposition ab:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx:397-625` prüft Metadaten, Mengen-Korrektur, Lagerortwechsel, Nullmengen und atomare Gruppen.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.integration.test.tsx:319-379` prüft die lokale SQLite-Auswirkung von Mengen-Korrektur plus Move.
- Der Integrations-Test prüft außerdem parallele Mengenänderungen ab `:257`.

Der Hook muss deshalb als Update-Koordinator genau einen Owner behalten. Ein Split nach reinen Operationstypen darf diese Transaktionsgrenze nicht auflösen.

### 3.3 Gemeinsame Enqueue- und Kontext-Owner

Folgende Helfer dürfen bei einer Aufteilung nicht kopiert werden:

| Helfer | Verwendungen | Empfohlener Owner |
|---|---|---|
| `transactionMutation` | Definition `:79-97`; Add-Aufruf `:291`; Waste-Aufruf `:758` | Ein gemeinsames Mutation-Builder-Modul. Der Helfer validiert Integer-Tausendstel und erstellt die Ledger-Insertion mit lokalem Spiegel-Write. |
| `groupedMoveMutation` | Definition `:107-170`; Update-Aufruf `:610`; Move-Aufruf `:823`; Undo-Move-Aufruf `:1002` | Ein gemeinsames Move-Builder-Modul oder ein klarer Move-Owner. Update und Undo müssen diesen einen Builder importieren. |
| `useInventoryActor` | Definition `:225-228`; Aufrufe in Add, Mengen-Update, zusammengesetztem Update, Waste, Move, Undo und Konflikt-Reconfirm | Ein gemeinsamer Mutation-Kontext. Die Session-Abfrage darf nicht in sieben Dateien dupliziert werden. |
| `lifecycleItemFromLocal`, `lifecycleItemPayload`, `lifecyclePatchPayload` | Nur Open-Pfad `:669-726` | Open-Modul. Diese drei Helfer sind keine allgemeine Mutation-API. |
| `assertValidInventoryQuantity` | Zusammengesetztes Update `:444-458` | Update-Modul. Es schützt die explizite Korrektur vor dem Lesen. |
| `enqueueQuantityReversal`, `enqueueMoveReversal`, `MoveLedgerLeg`, `isMoveTransaction` | Nur Undo-Bereich `:848-1034` | Undo-Modul. Keine Auslagerung in einen allgemeinen Builder nötig. |
| `invalidateAfterConflictResolution` | Beide Konflikt-Hooks `:1068-1104` | Konflikt-Modul. Die Query-Invalidierung bleibt für beide Konfliktaktionen gemeinsam. |

`TransactionPayload` und `TransactionDraft` sind in `:60-69` derzeit nicht exportiert. Sie haben keinen direkten Consumer außerhalb dieses Moduls. Sie sollten privat beim gemeinsamen Transaction-Builder bleiben. Eine öffentliche Aufnahme in `inventory-mutation-types.ts` ist nur nötig, wenn ein realer neuer Consumer entsteht.

Die Query-Invalidierungen in den einzelnen Hooks nutzen wiederkehrende Schlüssel. Eine Aufteilung darf diese Schlüssel nicht verändern. Eine spätere gemeinsame Invalidierungsfunktion ist möglich, aber kein Grund, die Operation-Owner zu vermischen.

### 3.4 Direkte Consumer und stabile Fassade

Es existiert kein separates `index.ts`-Barrel. Der Pfad `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` ist die aktuelle stabile Fassade.

Direkte Produktiv-Consumer:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx:46-53` importiert sieben Hooks, einschließlich der beiden Konflikt-Hooks.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx:153-164` instanziiert Konflikt-, Mengen-, Update-, Open-, Undo- und Waste-Hooks.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/add-item-screen.tsx:34` und `:179` importieren und nutzen den Add-Hook.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/edit-inventory-item-sheet.tsx:18` und `:129` importieren und nutzen den zusammengesetzten Update-Hook.

Test- und Harness-Consumer:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx:12-19` importiert alle sieben Kern-Hooks.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.integration.test.tsx:46-53` lädt dieselben Exports per `require` und `typeof import(...)`.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.harness.tsx:57-61` lädt Add, Move, Mengen-Update und Waste für die SQLite-Harness-Suite.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.test.tsx:108-127` mockt die Screen- und Konflikt-Hooks über den alten Modulpfad.
- `/Volumes/Programme/github/family_app/fam/src/features/dashboard/dashboard-screen.test.tsx:155-157` mockt den Mengen-Update-Hook über den Alias-Pfad.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/add-item-screen.test.tsx:67-69` mockt den Add-Hook.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/edit-inventory-item-sheet.test.tsx:41-44` mockt den zusammengesetzten Update-Hook.

Empfehlung: `use-inventory-mutations.ts` bleibt nach dem Split als dünne Fassade mit Re-Exports aller bisherigen öffentlichen Namen bestehen. So bleiben Produktiv-Consumer, Jest-Mocks, Harness und dynamische TypeScript-Imports stabil.

### 3.5 Abhängigkeit zu fam-2p4t

`bd show fam-2p4t` beschreibt unter anderem die geplante Aufteilung von `inventory-item-group-sheet.tsx` in Action-Hook und Lot-Listen-Rendering.

Der aktuelle Group-Sheet-Code besitzt jedoch keine Mutation-Imports:

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-item-group-sheet.tsx:19-32` definiert nur Callback-Props für Quick-Open, Quick-Consume, Konflikt-Verwerfen und Konflikt-Reconfirm.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-item-group-sheet.tsx:269-331` reicht diese Callbacks an die Darstellung weiter.
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx:547-580` besitzt die Actions und verbindet sie mit den Mutation-Hooks.

Die gerichtete Abhängigkeit lautet deshalb:

1. Zuerst die stabile Mutation-Fassade und die gemeinsamen Helper-Owner für `fam-c9zj` festlegen.
2. Danach den Inventory-Teil von `fam-2p4t` mit dem Group-Sheet extrahieren.
3. Diese beiden Implementierungsarbeiten nicht parallel ausführen.

Der Group-Sheet-Teil darf die Callback-Grenze nicht gleichzeitig mit einem Mutation-Barrel-Split verändern. Sonst entstehen unnötige Merge-Konflikte und unklare Verantwortungen in `inventory-screen.tsx`.

## 4. Überschneidungen und Risiken

- Lifecycle-Open wird aus dem Mutations-Hook aufgerufen. Der neue Open-Hook muss die bestehenden Lifecycle-Typen und die Integer-Konversion unverändert verwenden.
- Lifecycle-Undo wird aus dem Mutations-Hook aufgerufen. `inventoryUndoMode`, `canUndoTransaction`, `inverseTransactionType` und `undoTransactionNotes` müssen gemeinsam kompatibel bleiben.
- `use-inventory-transactions.ts` besitzt mit `INVENTORY_UNDO_WINDOW_MS` in `:43` eine eigene 24-Stunden-Konstante. Sie steuert zusätzlich die UI-Angebotslogik für Undo. Die fachliche Zeitgrenze darf nicht unbemerkt auseinanderlaufen. Eine gemeinsame exportierte Zeitkonstante ist möglich; die UI-Prüfungen für `undone`, Reversal und Move-Legs bleiben trotzdem im Transaktions-Reader.
- Die Update-Komposition erzeugt Mengen-Korrektur und Move gemeinsam. Ein Split nach Dateinamen darf diese Atomizität nicht verlieren.
- Die Move-Erzeugung und Move-Gegenbuchung verwenden denselben Builder. Zwei leicht abweichende Builder würden unterschiedliche Provenienz- oder Reversal-Payloads erzeugen.
- Konfliktauflösung verwendet Remote-Supabase-Zugriff, während die übrigen Hooks lokale Outbox-Mutationen erzeugen. Diese Verantwortungen müssen getrennt bleiben.
- Der bestehende Modulpfad wird in Produktivcode, Jest-Mocks, Integration und Harness verwendet. Ein direkter Pfadwechsel ohne Fassade erzeugt breiten Consumer-Churn.
- Der Group-Sheet-Bead besitzt nur Callback-Consumer. Er ist kein Grund, Mutation-Logik in den Sheet zu verschieben.

## 5. Urteil

Die Prämisse des Beads ist bestätigt: Beide Dateien bündeln mehrere fachliche Verantwortungen und haben eine hohe Zeilenlast.

Der Lifecycle-Vorschlag ist fachlich sauber, wenn Open und Undo mit allen abhängigen Helfern verschoben werden. Er entlastet jedoch nur Randbereiche. Validierung, Operation-Schema und Footprint bleiben die eigentliche Hauptlast.

Der Mutations-Vorschlag ist umsetzbar, wenn `useUpdateFridgeItemMutation` als atomarer Koordinator erhalten bleibt und gemeinsame Enqueue-Helfer genau einen Owner bekommen. Ein reiner Split nach den vorgeschlagenen Dateinamen wäre sonst zu grob, weil es keinen echten Remove-Hook gibt und Update, Move, Undo sowie Konflikte übergreifen.

Die bestehende öffentliche Fassade muss erhalten bleiben. Der Inventory-Teil von `fam-2p4t` darf erst nach dieser Stabilisierung umgesetzt werden und nicht parallel zur Mutation-Implementierung laufen.

## 6. Konkrete Lösungsempfehlung

1. **Lifecycle-Fassade erhalten**
   - `lifecycle-open.ts` übernimmt `toIsoTimestamp`, `assertValidOpenQuantity`, `planOpenInventoryItem` und die direkt benötigten Open-Typen.
   - `lifecycle-undo.ts` übernimmt `UNDO_WINDOW_MS`, `InventoryUndoMode`, `inventoryUndoMode`, `canUndoTransaction`, `inverseTransactionType` und `undoTransactionNotes`.
   - `inventory-lifecycle.ts` bleibt der stabile Re-Export-Punkt für `LifecycleItem`, `OpenInventoryPlan`, `InventoryTransactionType` und alle bestehenden Operation-, Validation- und Footprint-Exports.
   - Keine Änderung an Payload-Formen, Fehlermeldungen, Integer-Grenzen oder Footprints.

2. **Mutation-Owner an vorhandenen Verantwortungen ausrichten**
   - `use-inventory-add.ts` für `useAddFridgeItemMutation`.
   - `use-inventory-update.ts` für beide Update-Hooks und ihre öffentlichen Input-Typen.
   - `use-inventory-open.ts` für `useOpenInventoryItemMutation` und die Open-Lifecycle-Adapter.
   - `use-inventory-waste.ts` für `useWasteInventoryItemMutation`.
   - `use-inventory-move.ts` für `useMoveInventoryItemMutation` oder den eindeutig benannten gemeinsamen Move-Builder.
   - `use-inventory-undo.ts` für beide Reversal-Pfade und `useUndoInventoryTransactionMutation`.
   - Ein separates Konflikt-Modul, zum Beispiel `use-inventory-conflict-mutations.ts`, für Verwerfen, Reconfirm und deren gemeinsame Invalidation.
   - Kein neues Remove-Modul ohne neue fachliche Anforderung. Der bestehende Mengen-Update-Hook bleibt der Owner für Verbrauch bis null.

3. **Gemeinsame interne Owner festlegen**
   - Ein gemeinsames Builder-Modul besitzt `transactionMutation` und `groupedMoveMutation` jeweils genau einmal.
   - Ein gemeinsamer Mutation-Kontext besitzt `useInventoryActor` genau einmal.
   - `TransactionPayload` und `TransactionDraft` bleiben privat, solange kein echter Consumer sie benötigt.
   - Open-spezifische Lifecycle-Adapter bleiben im Open-Modul.

4. **Fassade und Tests schützen**
   - `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts` re-exportiert jeden bisherigen Hook und jeden bisherigen öffentlichen Typ.
   - Bestehende Unit-, SQLite-Integrations- und Harness-Tests bleiben als Verhaltenstest erhalten.
   - Die Tests für atomare Update-Gruppen, parallele Mengenänderungen, Move-Reversal, 24-Stunden-Undo und Konfliktauflösung müssen nach dem Split unverändert grün bleiben.
   - Neue interne Modultests nur dort ergänzen, wo ein neuer Helper-Owner entsteht. Keine doppelte Vollabdeckung durch kopierte Tests.

5. **Serielle Reihenfolge einhalten**
   - Erst `fam-c9zj` implementieren und die Mutation-Fassade stabilisieren.
   - Danach den Inventory-Teil von `fam-2p4t` umsetzen.
   - Keine parallele Inventory-Implementierung mit dem Group-Sheet starten.

Der Bericht ist die vollständige Read-only-Abnahme des aktuellen Zustands. Weitere Prüfungen, Tests oder Implementierungsschritte waren wegen des Auftrags nicht Teil dieser Arbeit.
