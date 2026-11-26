# Unabhängige Planprüfung der neun Bead-Einzelprüfungen

Stand: 2026-11-24. Geprüft wurden ausschließlich `fam-vfoq`, `fam-md3l`, `fam-ojg5`, `fam-cscp`, `fam-c9zj`, `fam-a7ex`, `fam-okqk`, `fam-2p4t` und `fam-a1mu`. `fam-eqas` und i18n wurden ausdrücklich nicht berücksichtigt.

## Ausgangslage

- `origin/main` stand bei `3d27a98a chore: align Expo SDK 57 patch packages`. Der lokale Branch `main` lag zwei Commits voraus; beide Commits sowie vorhandene Gamification-Dateien liegen außerhalb dieses Prüfscopes.
- `gh pr list --state open --limit 30` lieferte keine offenen Pull Requests.
- Alle neun geprüften Beads waren offen. Die drei in `fam-a1mu` genannten Vorgängerbeads waren geschlossen, aber ausdrücklich als verworfen und nicht als umgesetzt.
- Es wurden keine Tests und keine Builds ausgeführt. Produktionscode, bestehende fokussierte Tests und Bead-Inhalte wurden nur gelesen.

## Gesamtergebnis

Die neun Einheiten sind in der aktuellen Form nicht durchgehend sauber geschnitten. `fam-vfoq`, `fam-a7ex` und `fam-a1mu` sind anhand des Codes entscheidbar, benötigen aber korrigierte Prämissen. `fam-md3l`, `fam-ojg5`, `fam-cscp` und `fam-c9zj` bündeln jeweils mehrere serielle Eingriffe in denselben Ownern. `fam-2p4t` bündelt sogar zwei fachlich unabhängige Features und enthält für das Inventory-Sheet eine falsche Ownership-Annahme. `fam-okqk` kollidiert vor jeder Implementierung mit der ausdrücklich festgelegten UI-Owner-Grenze.

## fam-vfoq: Query-Invalidierung in Shopping-List-Mutationen

**Zuschnitturteil:** Nach Scope-Korrektur als kleine, eigenständige Prüfung geeignet. Die Behauptung gleicher Invalidierungen gilt aber nicht über beide Plattformdateien.

**Behauptetes Problem:** Fünf Hooks wiederholen drei bis vier Invalidierungen; Toggle lässt `sync-status` aus. Ein gemeinsamer Helper soll alle fünf Hooks angleichen.

**Zu prüfende konkrete Codepfade:**

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.android.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-shopping-list-mutations.test.tsx`
- Die Leser der Query-Keys `shopping_list_items`, `meal-plan-shopping-needs`, `recipe-shopping-needs` und `sync-status`.

**Befund zur Prämisse:** In der gemeinsamen Datei invalidieren Add, Update, Move und Delete vier Keys, Toggle drei. In der Android-Datei invalidieren Add, Update, Move und Delete nur `shopping_list_items` plus `sync-status`, Toggle nur `shopping_list_items`. Der bestehende Test führt dieselben Verhaltensfälle gegen beide Implementierungen aus, enthält aber keine Assertion zu `invalidateQueries`. Ein Helper mit fest verdrahteten vier Keys würde deshalb zusätzlich die Android-Semantik ändern und wäre mehr als die behauptete Konsolidierung.

**Belastbare Entscheidungsfrage:** Welche Invalidierungsmatrix ist pro Mutation und Plattform fachlich erforderlich, und ist die fehlende `sync-status`-Invalidierung nach einer Outbox-Toggle-Mutation tatsächlich ein sichtbarer Fehler? Entscheidend ist nicht die Gleichheit der Aufruflisten, sondern ob jeder betroffene Query-Reader nach Erfolg neu gelesen werden muss.

**Mögliche Überschneidung:** Direkte Dateiüberschneidung mit keinem anderen Bead. `fam-md3l` konsumiert `useAddShoppingItem`, bleibt bei stabilen Exports aber unberührt. `fam-a1mu` beschreibt beide Mutationsdateien und sollte nach einer späteren Umsetzung keine veralteten Zeilenbehauptungen übernehmen.

**Empfohlener eigener Prüfauftrag:** Beide Plattformdateien und alle vier Query-Reader prüfen, die beabsichtigte Matrix tabellarisch festhalten und einen fokussierten Hook-Test entwerfen, der für alle fünf Hooks und beide Implementierungen exakt diese Matrix beweist. Erst danach entscheiden, ob ein gemeinsamer Helper, zwei plattformspezifische Helper oder nur die Toggle-Ergänzung die kleinste korrekte Änderung ist.

## fam-md3l: assistant-screen.tsx entflechten

**Zuschnitturteil:** Als eine parallele Einzeländerung zu breit. Vier Extraktionen greifen gleichzeitig in denselben Screen und dieselbe große Testdatei ein und müssen innerhalb des Beads seriell entschieden werden.

**Behauptetes Problem:** Der Assistant-Screen vereint Chat-UI, Attachments, Ablaufartikel-Flow, Vorschläge, Threads, Berechtigungen und Credits; vorgeschlagen sind vier Hooks beziehungsweise Module.

**Zu prüfende konkrete Codepfade:**

- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/assistant-storage.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/assistant-api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-meal-plan-proposal.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-shopping-list-proposal.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/data/apply-ingredient-swap-proposal.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/premium/household-entitlement-sync.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/premium/revenuecat-entitlement-sync.ts`

**Befund zur Prämisse:** Die fachliche Vorschlagsanwendung ist bereits in drei Datenmodulen ausgelagert; im Screen bleiben Bestätigung, UI-Zustand, Fehlerdarstellung und Thread-Persistenz. Auch Thread-Speicherung, Credit-API und Berechtigungsabgleich besitzen bereits eigene Owner. Der Bead muss daher benennen, ob er Controller-Zustand oder bereits ausgelagerte Fachlogik meint. Attachments sind ein weiterer großer Block, werden vom vorgeschlagenen Schnitt aber nicht erfasst. Die Tests decken die Bereiche bereits als Screen-Verhalten ab, darunter Berechtigungswiederherstellung, Attachments, Ablaufartikel, Retry, Threads und mehrere Vorschlagstypen.

**Belastbare Entscheidungsfrage:** Welche zusammenhängende Zustandsmaschine kann aus dem Screen entfernt werden, ohne die bereits getrennten Datenowner erneut zu umhüllen und ohne Screen-Zustand künstlich zwischen mehreren Hooks zu synchronisieren? Eine Extraktion ist nur sinnvoll, wenn sie entweder eigenständig testbare Fachlogik erzeugt oder den Screen nachweislich zu reiner Komposition reduziert.

**Mögliche Überschneidung:** `fam-vfoq` berührt indirekt den importierten Shopping-Mutation-Hook; bei stabilem Export besteht kein Dateikonflikt. `fam-okqk` hat eine breite UI-Abhängigkeit, sollte aber nicht parallel mit einem großen Screen-Umbau laufen. Alle vier vorgeschlagenen Teiländerungen teilen `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx` und `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.test.tsx` und sind untereinander nicht unabhängig.

**Empfohlener eigener Prüfauftrag:** Zuerst eine Verantwortungsmatrix aus bestehendem Datenowner, lokalem Screen-Zustand und sichtbarem UI-Verhalten erstellen. Danach nacheinander prüfen: Ablaufartikel-Controller, Thread-Lifecycle, Credit/Berechtigungs-Controller und Vorschlags-UI-Orchestrierung. Pro Schritt muss klar sein, welche bestehenden Screen-Tests unverändert weiterlaufen und welche neuen Hook-Tests einen echten Mehrwert liefern. Attachments entweder ausdrücklich als Nicht-Scope festhalten oder als separaten späteren Auftrag behandeln.

## fam-ojg5: Klassifikationsregeln auslagern

**Zuschnitturteil:** Fachlich entscheidbar, aber zwei unterschiedliche Regelwerke und Testoberflächen. Als zwei serielle Teilprüfungen sauberer als als eine Einzeländerung.

**Behauptetes Problem:** Große statische Regelmengen liegen zusammen mit Klassifikationslogik; Name-Regeln sollen nach Kategorien und Placement-Regeln in eine eigene Datei verschoben werden.

**Zu prüfende konkrete Codepfade:**

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/name-category-rules.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/shopping-category-classifier.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/shopping-category-classifier.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-classifier.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-classifier-fixtures.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-classifier.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-taxonomy.ts`

**Befund zur Prämisse:** `name-category-rules.ts` ist tatsächlich fast ausschließlich typisierte Daten plus sieben Scoring-Konstanten und wird von `shopping-category-classifier.ts` konsumiert. Eine JSON-Datei würde Typprüfung, Kommentare und die vorhandenen `map`-Konstruktionen verlieren oder einen zusätzlichen Validator erfordern; mehrere typisierte TS-Datenmodule sind die kleinere Option. In `placement-classifier.ts` reichen `DEFAULT_BY_ZONE` und `OFF_DESCRIPTOR_RULES` von Zeile 27 bis kurz vor die Logik ab Zeile 1543. Die dafür nötigen Descriptor-Typen sind aktuell lokal, daher muss ihr Owner vor dem Verschieben festgelegt werden, sonst entstehen zyklische Imports oder doppelte Typen.

**Belastbare Entscheidungsfrage:** Lassen sich die Regelmodule so schneiden, dass Reihenfolge, Scoring, Typprüfung und öffentlicher Classifier-Export unverändert bleiben und keine neue Laufzeitvalidierung nötig wird? Der Nachweis ist ein unveränderter Ergebnisvektor über die vorhandenen Kategorie- und Placement-Fixtures, nicht nur eine kleinere Zeilenzahl.

**Mögliche Überschneidung:** Die beiden Regelverschiebungen teilen fachlich den Klassifikationspfad und teilweise dieselben Fixture-Erwartungen, obwohl ihre Primärdateien verschieden sind. Keine direkte Dateiüberschneidung mit `fam-vfoq`; beide liegen lediglich im Shopping-List-Feature. `fam-okqk` ist nicht beteiligt.

**Empfohlener eigener Prüfauftrag:** Erst `name-category-rules.ts` in typisierte, nach fachlicher Gruppe benannte TS-Dateien plus zentralen Zusammenbau schneiden und Scoring-Priorität mit `shopping-category-classifier.test.ts` beweisen. Danach separat `DEFAULT_BY_ZONE`, `OFF_DESCRIPTOR_RULES` und deren Typen verschieben und `placement-classifier.test.ts` sowie die vollständigen Fixtures als Gleichheitsnachweis verwenden. JSON ausdrücklich nur wählen, wenn ein begründeter externer Datenbedarf existiert.

## fam-cscp: recipe-create-screen.tsx zerlegen

**Zuschnitturteil:** Problem real, vorgeschlagener Schnitt noch nicht entscheidungsreif. Lokale Editor-Zustände und die gemeinsame Save-Orchestrierung werden vermischt.

**Behauptetes Problem:** Der Screen vereint Formular, Zutatenkomponenten, Schritte, Mapping, Produktpersistenz, Bilder, Importentwürfe und Analytics. Drei Hooks sollen Editor- und Bildlogik übernehmen.

**Zu prüfende konkrete Codepfade:**

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/forms/recipe-form.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/forms/ingredient-component-editor.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/forms/recipe-steps-editor.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/household-recipe-images.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/storage.ts`

**Befund zur Prämisse:** Die lokalen Zutatenhandler ab Zeile 415 und der lokale Schrittzustand eignen sich grundsätzlich für eigene State-Owner. Der große Speicherpfad ab Zeile 594 koppelt jedoch Zutatenvalidierung, Produktanlage, Component-/Item-Updates, die Abbildung lokaler auf persistierte Item-IDs, Schritt- und Bildwrites sowie Step-Ingredient-Links. Ein Step-Persistenzhook kann deshalb nicht unabhängig vom Component-Persistenzresultat arbeiten. Bild-Picker und Uploadfunktionen existieren bereits außerhalb des Screens; ein weiterer `use-recipe-image-upload`-Wrapper wäre ohne klaren Zustandsgewinn nur eine zusätzliche Schicht. Die vorhandenen Tests beweisen Import, Validierung, Create, Update, Delete und Verwerfen hauptsächlich über den vollständigen Screen.

**Belastbare Entscheidungsfrage:** Welche Grenze trennt reine lokale Editor-Operationen von der reihenfolgeabhängigen Rezept-Persistenz, ohne Mutationshooks und IDs durch viele Parameter zu reichen? Die Zielstruktur muss einen klaren Owner für den gesamten Save-Ablauf behalten, weil Komponenten vor Step-Ingredient-Links persistiert werden müssen.

**Mögliche Überschneidung:** Keine direkte Dateiüberschneidung mit den anderen Fachbeads. Gleichzeitige Arbeit mit `fam-okqk` erhöht wegen vieler gemeinsamer UI-Imports und Tests das Integrationsrisiko. Die drei vorgeschlagenen Hooks teilen den Screenzustand und sind untereinander nicht parallel ausführbar.

**Empfohlener eigener Prüfauftrag:** Zuerst reine State-Operationen für Zutatenkomponenten und Schritte identifizieren und gegen kleine zustandsbasierte Tests abgrenzen. Danach den gesamten Save-Ablauf als eine zusammenhängende Verantwortlichkeit bewerten; lokale-zu-persistierte ID-Abbildung darf nicht auf mehrere unabhängige Hooks verteilt werden. Bildlogik nur dann zusätzlich extrahieren, wenn der Screen danach weniger Zustand oder weniger Seiteneffekte besitzt, nicht nur weniger Zeilen.

## fam-c9zj: Inventory-Lifecycle und Mutationen verkleinern

**Zuschnitturteil:** Nicht als ein Bead sauber geschnitten. Zwei große Owner mit gerichteter Abhängigkeit und unvollständiger Zielaufteilung müssen getrennt und seriell behandelt werden.

**Behauptetes Problem:** `inventory-lifecycle.ts` und `use-inventory-mutations.ts` sollen nach Operationen auf mehrere Dateien verteilt werden.

**Zu prüfende konkrete Codepfade:**

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-lifecycle.test.ts`
- `/Volumes/Programme/github/family_app/fam/test/adversarial-inventory-lifecycle.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.integration.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.harness.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-transactions.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`

**Befund zur Prämisse:** Die vorgeschlagenen Lifecycle-Dateien entfernen hauptsächlich die Open-/Undo-Helfer aus den ersten rund 137 Zeilen. Der größte Block bleibt die Operationstypen-, Validierungs- und Footprint-Logik, insbesondere `validateInventoryOperation` von Zeile 488 bis 1059. Der versprochene Größengewinn wird so nicht erreicht. Beim Mutationsmodul fehlen im Zielplan `useUpdateInventoryItemQuantityMutation`, `useUpdateFridgeItemMutation`, beide Konflikt-Hooks und mehrere geteilte Mutationserzeuger. Die Test- und Device-Harnesses importieren bewusst aus dem aktuellen Modulpfad, daher ist ein stabiler Barrel erforderlich. Zudem importiert das Mutationsmodul Lifecycle-Typen sowie Open-/Undo-Helfer; die beiden Umbauten sind nicht unabhängig.

**Belastbare Entscheidungsfrage:** Welcher Schnitt bildet echte Verantwortlichkeiten ab: Operation-Schema/Validierung/Footprint, lokale Open-Planung, Undo-Entscheidung sowie Mutationsfamilien mit ihren gemeinsam genutzten Enqueue-Helfern? Jede neue Datei muss einen vollständigen Export- und Testowner haben; bloßes Verschieben kleiner Randfunktionen erfüllt das Größenproblem nicht.

**Mögliche Überschneidung:** Direkte Abhängigkeit zum Inventory-Teil von `fam-2p4t`, weil `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx` die Mutationshooks besitzt und die Group-Sheet-Callbacks verdrahtet. Keine parallele Bearbeitung. Innerhalb `fam-c9zj` muss Lifecycle vor Mutationshooks kommen.

**Empfohlener eigener Prüfauftrag:** Den Bead in mindestens zwei Prüfungen teilen. Erstens Lifecycle: Typen und Operation-Schema, Validierung plus Footprint sowie Open-/Undo-Helfer als drei mögliche Grenzen prüfen und einen stabilen Exportpfad festlegen. Zweitens Mutationen: alle neun exportierten Hook-/Typgruppen einschließlich Update und Konfliktauflösung vollständig einer Datei zuordnen, gemeinsame Enqueue-Helfer nur einmal besitzen lassen und bestehenden Unit-, SQLite- und Device-Harness unverändert über den Barrel konsumieren lassen.

## fam-a7ex: ocr/authority/api.ts untersuchen

**Zuschnitturteil:** Grundsätzlich eigenständig und entscheidbar, wenn die falsche Upload-Prämisse korrigiert und der bestehende Importpfad als Barrel erhalten wird.

**Behauptetes Problem:** Eine Datei mischt Receipt-Queries, Receipt-/Item-Mutationen, Statusübergänge und Asset-Upload/Management.

**Zu prüfende konkrete Codepfade:**

- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/api-hooks.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/authority.integration.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-history-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/authority/history/receipt-detail-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/workflow.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.ts`

**Befund zur Prämisse:** Die Authority-Datei enthält keine Asset-Uploadfunktion. Sie listet Assets, erstellt signierte URLs und löscht beziehungsweise bereinigt Assets; der Uploadpfad liegt in `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.ts`. Außerdem mischt die Datei nicht nur React-Query-Hooks, sondern auch lokale DB-Funktionen, Eingabevalidierung, Query-Keys, Invalidierungshelper und Supabase-Assetzugriffe. `receipt-queries.ts` nur als Hook-Datei und `receipt-mutations.ts` nur für Receipt-CRUD würden diese Schichten weiterhin vermischen. Mehrere Produktionsverbraucher und Tests importieren über `@/features/ocr/authority/api`.

**Belastbare Entscheidungsfrage:** Kann `api.ts` als stabiler Barrel erhalten bleiben, während darunter Typen/Query-Keys, lokale Receipt-Operationen, lokale Item-Operationen, React-Query-Adapter und Asset-Lese-/Löschoperationen ohne Zyklen getrennt werden? Dabei darf Capture-Upload nicht versehentlich in den Authority-Scope gezogen werden.

**Mögliche Überschneidung:** Direkte gerichtete Abhängigkeit zum OCR-Teil von `fam-2p4t`: Der Review-Flow importiert `workflow.ts`, und `workflow.ts` importiert Authority-Funktionen und -Typen. `fam-a7ex` muss daher zuerst abgeschlossen oder sein Barrel-Vertrag festgeschrieben werden.

**Empfohlener eigener Prüfauftrag:** Eine Export- und Abhängigkeitsmatrix für alle Funktionen in `api.ts` erstellen. Danach die kleinste Schichtung prüfen: `receipt-types` plus Query-Keys, DB-Operationen für Receipts, DB-Operationen für Items, React-Query-Hooks sowie Asset-Read/Delete. `api.ts` bleibt Barrel. Tests werden nach bestehender Trennung in DB-Verhalten, Hook-Invalidierung und Integration zugeordnet. Upload bleibt ausdrücklich bei Capture.

## fam-okqk: constants/ui.tsx aufteilen

**Zuschnitturteil:** Derzeit nicht umsetzungsreif. Vor dem technischen Schnitt ist eine Owner-Entscheidung nötig; außerdem ist die vorgeschlagene Exportaufteilung unvollständig.

**Behauptetes Problem:** Die zentrale UI-Datei soll in Buttons, Input und Display aufgeteilt werden, während `ui.tsx` als Barrel bestehen bleibt.

**Zu prüfende konkrete Codepfade:**

- `/Volumes/Programme/github/family_app/fam/src/constants/ui.tsx`
- `/Volumes/Programme/github/family_app/fam/src/constants/ui.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/constants/txt.tsx`
- `/Volumes/Programme/github/family_app/fam/src/components/theme/index.ts`
- `/Volumes/Programme/github/family_app/fam/src/components/theme/ThemeProvider.tsx`
- `/Volumes/Programme/github/family_app/fam/test/conventions/shared-touch-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/test/conventions/product-information-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/test/conventions/theme-owner-colors.test.ts`
- `/Volumes/Programme/github/family_app/fam/AGENTS.md`

**Befund zur Prämisse:** `AGENTS.md` benennt `/Volumes/Programme/github/family_app/fam/src/constants/ui.tsx` ausdrücklich als eine von drei verbindlichen Quellen für semantische UI-Primitive. Ein Barrel, dessen Entscheidungen in neue Dateien wandern, kann diese Owner-Grenze verletzen. Mindestens zwei Tests lesen genau diesen Pfad als Owner beziehungsweise Touch-Vertrag. Die vorgeschlagenen drei Dateien lassen außerdem `Row`, `Spacer`, `Divider`, `CloseButton`, `SectionHeading`, `SegmentedControl`, mehrere exportierte Style-Rezepte, `PRESS_SPRING`, Providerfarben und öffentliche Typen ohne Owner. Externe Komponenten importieren diese Exporte direkt aus `@/constants/ui`.

**Belastbare Entscheidungsfrage:** Darf `ui.tsx` laut Projektvertrag nur der öffentliche Exportowner sein, während Implementierungen in untergeordneten Dateien liegen, oder müssen semantische Entscheidungen physisch in dieser Datei bleiben? Erst nach dieser Entscheidung kann eine vollständige Exportmatrix zeigen, ob ein Split den Vertrag bewahrt.

**Mögliche Überschneidung:** Hohe Querschnittswirkung zu `fam-md3l`, `fam-cscp`, `fam-2p4t` und fast allen UI-Features. Selbst bei stabilem Barrel können Tests und Mockmodule kollidieren. Deshalb weder parallel zu Screen-Umbauten noch vor Abschluss der Owner-Entscheidung bearbeiten.

**Empfohlener eigener Prüfauftrag:** Zuerst ausschließlich den Owner-Vertrag in `AGENTS.md` und die zwei Dateipfad-basierten Testgruppen entscheiden. Danach alle 29 öffentlichen Exporte aus `ui.tsx` ihren künftigen internen Dateien zuordnen und zyklusfreie Abhängigkeiten zu `txt.tsx`, Theme, Motion und Haptics beweisen. Nur bei freigegebenem Barrel-Modell mechanisch verschieben; andernfalls nach kleineren internen Vereinfachungen innerhalb `ui.tsx` suchen.

## fam-2p4t: große Component-Dateien untersuchen

**Zuschnitturteil:** Nicht als ein Einzelbead geeignet. Die zwei Komponenten sind fachlich und dateiseitig unabhängig; der Inventory-Teil baut zusätzlich auf einer falschen Action-Ownership auf.

**Behauptetes Problem:** Receipt-Flow soll Review-State in einen Hook verschieben; Inventory-Group-Sheet soll Actions in einen Hook und Lot-Rendering in eine Komponente verschieben.

**Zu prüfende konkrete Codepfade, OCR-Teil:**

- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/review/receipt-capture-review-flow.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/review/receipt-capture-review-flow.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/review/model.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/workflow.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/ocr/capture/api.ts`

**Zu prüfende konkrete Codepfade, Inventory-Teil:**

- `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-item-group-sheet.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-item-group-sheet.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/inventory/use-inventory-mutations.ts`

**Befund zur Prämisse:** Der Receipt-Flow besitzt tatsächlich eine große Capture-/Resume-/Processing-/Review-/Save-Zustandsmaschine. Reine Review-Model-Funktionen sind aber bereits in `review/model.ts`; ein Hook nur für `create/restore/apply snapshot` würde vorhandene Funktionen umhüllen und den dominierenden Lifecycle im Component lassen. Beim Inventory-Sheet liegen Quick Open, Quick Consume sowie Conflict-Discard/Reconfirm fachlich bereits in `inventory-screen.tsx` beziehungsweise den Mutationshooks. Das Sheet empfängt nur Callbacks und verwaltet die sichtbare Konfliktauswahl. Ein `useInventoryGroupActions` im Sheet würde Ownership in die falsche Richtung verschieben. Eine Rendering-Extraktion kann sinnvoll sein, muss aber die getrennten iOS- und Android-Ansichten sowie das Konfliktpanel berücksichtigen.

**Belastbare Entscheidungsfrage:** OCR: Welche vollständige Controller-Grenze besitzt Resume, Persistenzqueue, Retry und Save-Lifecycle, statt nur bestehende Model-Funktionen zu umhüllen? Inventory: Welche reine Darstellungseinheit kann aus dem Sheet gelöst werden, während alle fachlichen Mutationen im Screen und in Mutationshooks bleiben?

**Mögliche Überschneidung:** OCR-Teil hängt von der Exportgrenze aus `fam-a7ex` ab. Inventory-Teil hängt von `fam-c9zj` ab und teilt `inventory-screen.tsx` als Integrationsowner. Die beiden Teile von `fam-2p4t` haben untereinander keinen sinnvollen gemeinsamen Owner und dürfen in getrennte Beads aufgeteilt werden.

**Empfohlener eigener Prüfauftrag:** Zwei separate Aufträge erstellen. OCR-Auftrag: komplette Flow-Zustandsmaschine und vorhandenes Review-Model abgrenzen, dann entscheiden, ob ein Controller-Hook oder kleinere phasenbezogene Komponenten wirklich Komplexität entfernt. Inventory-Auftrag: Callback-Ownership in `inventory-screen.tsx` festhalten und ausschließlich Plattformansichten, Lot-Liste und Konfliktpanel als mögliche reine Renderbausteine prüfen. Keine Action-Logik in das Sheet ziehen.

## fam-a1mu: ARCHITECTURE.md aktualisieren

**Zuschnitturteil:** Als dokumentationsbezogene Einzelprüfung sauber und direkt entscheidbar. Die Bead-Prämisse „geschlossen bedeutet behoben“ ist jedoch falsch; jeder Befund braucht eine separate Ist-Prüfung.

**Behauptetes Problem:** Drei als offen dokumentierte Befunde verweisen auf inzwischen geschlossene Beads und sollen als gelöst oder mit aktuellem Ist-Zustand dokumentiert werden.

**Zu prüfende konkrete Codepfade:**

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/ARCHITECTURE.md`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/hooks/use-complete-shopping-run.sqlite.test.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-list-screen.test.tsx`
- `/Volumes/Programme/github/family_app/fam/supabase/schemas/08_inventory.sql`
- `/Volumes/Programme/github/family_app/fam/supabase/tests/07_inventory.test.sql`
- Die Bead-Abschlüsse von `fam-ie54`, `fam-gng6` und `fam-jlkw`.

**Befund zur Prämisse:** Alle drei Vorgängerbeads wurden mit dem ausdrücklichen Grund geschlossen, dass sie nicht weiterverfolgt und nicht umgesetzt wurden. Der aktuelle Code muss deshalb unabhängig vom Status bewertet werden. Die Einkaufsabschluss-Atomarität aus `fam-ie54` ist inzwischen im Produktionscode durch `enqueueMutationStepsInExclusiveTransaction` und in einem echten SQLite-Test durch Commit-, Rollback- und Parallelitätsfälle belegt; die gegenteiligen Aussagen in `ARCHITECTURE.md` sind veraltet. Der Lesefehler aus `fam-gng6` bleibt bestehen, weil der Screen weiterhin nur `data` und `isLoading` auswertet. Der RLS-Befund aus `fam-jlkw` bleibt ebenfalls bestehen: `shopping_history_all_member` ist weiterhin `FOR ALL`, während der pgTAP-Abschnitt nur Insert und Lesen belegt. Zusätzlich sind mehrere Zeilenangaben und die Behauptung fehlender Transfer-Bijektion durch den aktuellen Validator überholt.

**Belastbare Entscheidungsfrage:** Welche Aussagen in `ARCHITECTURE.md` sind durch aktuellen Produktionscode und fokussierte Tests belegt, unabhängig davon, ob der zugehörige Bead geschlossen wurde? Gelöst darf nur heißen, dass das Verhalten heute technisch belegt ist; verworfen bleibt als offener technischer Befund mit dokumentierter Disposition sichtbar.

**Mögliche Überschneidung:** Die Datei beschreibt `fam-vfoq`-nahe Mutationsowner und sollte nach späteren Dateiverschiebungen erneut auf Pfade geprüft werden. Keine fachliche Abhängigkeit zu den übrigen Refactor-Beads. Keine Änderung an Schema oder Shopping-Verhalten gehört in diesen Dokumentationsauftrag.

**Empfohlener eigener Prüfauftrag:** Die drei Befunde getrennt gegen Code und Tests abnehmen. Atomarität sowie Transfer-Bijektion als heutigen belegten Zustand aktualisieren; Lesefehler und History-RLS als weiterhin vorhandene, aber verworfene Befunde beschreiben. Veraltete Zeilenangaben im gesamten betroffenen Abschnitt korrigieren. Keine technische Umsetzung und keine Statusdeutung allein aus `CLOSED` ableiten.

## Empfohlene serielle Reihenfolge

1. **`fam-a1mu`**: Zuerst die falsche Status-gleich-Fix-Annahme beseitigen und den aktuellen Shopping-Ist-Zustand dokumentarisch klären.
2. **`fam-vfoq`**: Kleine, lokal begrenzte Prüfung; zunächst die Plattformmatrix entscheiden.
3. **`fam-ojg5`**: Isolierter Klassifikationspfad; intern Name-Regeln vor Placement-Regeln.
4. **`fam-a7ex`**: Authority-Exportgrenze und tatsächlichen Asset-Scope festlegen.
5. **`fam-md3l`**: Assistant-Teilprüfungen seriell gegen die bereits vorhandenen Datenowner schneiden.
6. **`fam-cscp`**: Editor-State und gemeinsamen Save-Owner entscheiden, nachdem keine globalen UI-Dateien in Bewegung sind.
7. **`fam-c9zj`**: Lifecycle zuerst, danach vollständige Mutationsteilung; stabilen Barrel vor dem Inventory-Sheet festlegen.
8. **`fam-2p4t`**: Erst in OCR und Inventory aufteilen; OCR konsumiert das Ergebnis von `fam-a7ex`, Inventory das Ergebnis von `fam-c9zj`.
9. **`fam-okqk`**: Zuletzt, weil die UI-Owner-Entscheidung und der breite Exportvertrag alle Screen-Arbeiten beeinflussen können.

Parallelisierung ist nur zwischen nachweislich dateifremden Prüfungen sinnvoll. Für die eigentlichen Umbauten sind insbesondere `fam-a7ex` vor dem OCR-Teil von `fam-2p4t`, `fam-c9zj` vor dessen Inventory-Teil und `fam-okqk` nach allen Screen-Umbauten verbindliche Reihenfolgen.