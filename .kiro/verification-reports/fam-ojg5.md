# Read-only-Prüfung fam-ojg5

Stand: 2026-11-24, nach Prüfung von `origin/main` bei `3d27a98a`.

## Auftrag und aktueller Zustand

Geprüft wurde ausschließlich die Frage, wie die großen Regelwerke der Einkaufslisten-Klassifikation als typisierte Datenmodule von der Auswertungslogik getrennt werden können. Die Prüfung erfolgte in zwei seriellen Teilen: zuerst Name-Kategorien, danach Placement.

`bd show fam-ojg5` meldet den Bead als `OPEN`; die Beschreibung nennt `name-category-rules.ts` mit 1.416 Zeilen und `placement-classifier.ts` mit 1.691 Zeilen. Eine Live-Abfrage offener Pull Requests nach `fam-ojg5` ergab keine Treffer. Die bereits vorhandenen Änderungen unter `/Volumes/Programme/github/family_app/fam/.kiro/specs/gamification/`, `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/` und `/Volumes/Programme/github/family_app/fam/.worktrees/` wurden nicht berührt.

## Ergebnis in Kurzform

1. Die Name-Regeln sind fachlich Daten, und sie sind bereits von der Klassifizierungslogik getrennt. Die sinnvolle weitere Trennung ist eine typisierte, geordnete Datenzusammenstellung nach Kategorien sowie eine eigene Score-Datei, nicht JSON.
2. Im Placement-Classifier sind `DEFAULT_BY_ZONE`, `OFF_DESCRIPTOR_RULES` **und zusätzlich** `NAME_DESCRIPTOR_RULES` reine Daten. Alle drei gehören in ein internes `placement-rules.ts`; die Auswertungsfunktionen bleiben im Classifier.
3. JSON ist für beide Teile fachlich unnötig: Es gibt keinen externen Content- oder Laufzeit-Updatebedarf. JSON würde die Typprüfung für Zonen, Familien, Formen und Match-Arten verlieren und einen Loader bzw. eine Laufzeitvalidierung einführen.
4. Erfolg ist nicht die Zahl der Zeilen, sondern die unveränderte Reihenfolge, Priorität, Score-Auswertung, Trace-Reihenfolge und Ergebnissemantik bei unveränderter öffentlicher API.

## Teil 1: Name-Kategorien

### Befund

`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/name-category-rules.ts` enthält:

- den Descriptor-Typ `NameCategoryRule` in Zeile 3,
- die sieben Score-Konstanten in den Zeilen 13–25,
- das exportierte Regel-Array `NAME_CATEGORY_RULES` ab Zeile 27 bis zum Dateiende,
- 21 geordnete Kategorienblöcke, jeweils mit wörtlichen Produktmustern und zusätzlichen `word-start`-/`word-end`-Regeln.

Die Datei enthält 166 `score`- und `categoryId`-Descriptoren. Die `map`-Ausdrücke erzeugen aus wörtlichen Wertelisten nur gleichförmige Descriptoren; sie implementieren keine Auswahl- oder Klassifikationsentscheidung. Die fachliche Einstufung als Daten ist daher belastbar. Die Scores sind Datenparameter, nicht eine eigene Laufzeitlogik.

Die Logik sitzt in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/shopping-category-classifier.ts`:

- `matchNameCandidates` in den Zeilen 36–55 läuft über Tokens und anschließend über `NAME_CATEGORY_RULES`.
- `resolvePhase` in den Zeilen 72–87 behält pro Kategorie nur das erste stärkste Signal, weil nur bei `candidate.weight > current.weight` ersetzt wird.
- `resolve` in den Zeilen 117–192 setzt die fachliche Reihenfolge um: explizite Namensmarker ab Gewicht 120 schlagen OFF, danach gewinnt OFF, danach der Namens-Fallback; echte Gleichstände bleiben unklassifiziert.
- Die stabilen Ausgänge `classifyCategory` und `explainCategory` bleiben in den Zeilen 194–207.

Wichtig: `NameCategoryRule.categoryId` ist derzeit bewusst `StoredPlacementZoneId`, also einschließlich Legacy-Werten. Erst der Classifier normalisiert über `normalizePlacementZoneId`. Beim Verschieben darf der Datentyp nicht voreilig auf `PlacementZoneId` verengt werden.

### Kleinste typisierte Grenze

Empfohlen wird folgende Grenze, ohne eine neue öffentliche Barrel-Datei einzuführen:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/name-category-types.ts` besitzt genau einen Descriptor-Typ `NameCategoryRule` mit `value`, `categoryId`, `match` und `score`. Die bestehende Datei `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/name-category-rules.ts` re-exportiert diesen Typ weiter, falls ein direkter Import außerhalb der gefundenen Aufrufer existiert.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/name-category-scores.ts` besitzt die bisherigen Konstanten `EXPLICIT_MARKER`, `PRIMARY_PRODUCT`, `DAIRY_PRODUCT`, `RAW_MEAT_FISH`, `RAW_PRODUCE`, `WORD_END` und `WORD_START`. Der Classifier ersetzt die bisherige Schwelle `120` durch `EXPLICIT_MARKER`, ohne den Wert oder die Regel zu ändern.
- Die Datenblöcke können unter `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/name-category-rule-sets/` als je ein Modul für die vorhandenen Kategorien liegen: `produce`, `bakery`, `convenience`, `breakfast`, `hot-beverages`, `pantry-staples`, `cooking-baking`, `canned-sauces`, `snacks`, `beverages`, `drugstore`, `baby-kids`, `household`, `pet-supplies`, `meat-poultry`, `fish-seafood`, `deli-cold-cuts`, `plant-based`, `dairy-eggs`, `frozen` und `checkout`.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/name-category-rules.ts` bleibt der einzige Aggregator und exportiert `NAME_CATEGORY_RULES` unter dem bisherigen Modulpfad. Er verkettet die 21 Sets exakt in der bisherigen Reihenfolge und re-exportiert nur den Descriptor-Typ für Kompatibilität.
- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/shopping-category-classifier.ts` importiert weiter ausschließlich `NAME_CATEGORY_RULES` und die explizite Score-Konstante. Seine öffentliche API bleibt unverändert.

Die Kategorie-Dateien sind interne Datenmodule. Sie sollten nicht zusätzlich aus einer Feature-Barrel-Datei re-exportiert werden. Die stabilen Ausgänge bleiben `classifyCategory` und `explainCategory`; die Rohregel-Daten sind keine neue Produkt-API.

Eine noch kleinere Variante wäre, die bereits getrennte Datei `name-category-rules.ts` unverändert als ein Datenmodul zu akzeptieren und nur Scores/Typ zu verschieben. Das erfüllt die reine Trennung von Classifier-Logik bereits heute. Da der Bead ausdrücklich eine Pflegegrenze nach Kategorien nennt, ist der oben beschriebene geordnete Aggregator mit Kategorie-Sets die vollständigere, aber weiterhin mechanische Lösung. Zusätzliche Fabriken, Parser oder generische Regel-Builder wären nicht nötig.

### Reihenfolge-, Score- und Testschutz

Die Reihenfolge ist Teil des Verhaltens und darf nicht alphabetisch sortiert werden:

- Die Token-Schleife ist außen, die Regel-Schleife innen. Deshalb verändert eine andere Regelreihenfolge die Kandidaten-Reihenfolge im Trace.
- Pro Kategorie gewinnt bei gleichem Score der zuerst gefundene Descriptor. Das ist eine Folge des strikten `>` in `resolvePhase`.
- Die Kategorieblöcke und die Reihenfolge innerhalb jedes Blocks müssen einschließlich der `word`-, `word-start`- und `word-end`-Einträge erhalten bleiben.
- `explainCategory` muss dieselben Kandidaten, Gewichte, verworfenen Kandidaten und Gleichstandsgründe liefern, nicht nur dieselbe Endkategorie.

Die fokussierten Nachweise liegen in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/shopping-category-classifier.test.ts`:

- Zeilen 5–46 decken Default, OFF-Priorität und echten Gleichstand ab.
- Zeilen 48–124 decken Name-Fallback, deutsche Komposita, Wortgrenzen, Grundwort-Endungen und explizite Marker ab.
- Zeilen 126–152 prüfen alle 21 Kategorien.
- Zeilen 154–159 prüfen Mengen-/Einheitentokens.
- Zeilen 161–220 prüfen den vollständigen Trace, Gewichte und Konfliktbeschreibung.

Für die spätere Implementierung reicht eine fokussierte Ergänzung statt eines großen Snapshots: Ein `explainCategory`-Test für `Apfelsaft` sollte die Kandidatenreihenfolge `apfel` mit 20 vor `saft` mit 85 und den Gewinner `cold_drinks` sichern. Die vorhandenen Tests für `Tiefkühlpizza`, `Wein`/`Schwein`, `Weinessig`, Komposita, 21 Kategorien und den Trace bleiben unverändert bestehen. Damit werden Datenreihenfolge, Wortgrenzen, Score-Überlegenheit und Ergebnissemantik zugleich geschützt.

## Teil 2: Placement

### Befund

`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-classifier.ts` hat drei Datenblöcke und danach die eigentliche Logik:

- `ProductDescriptor` und `ZoneDescriptor` stehen in den Zeilen 19–25; `DEFAULT_BY_ZONE` liegt in den Zeilen 27–55. Das ist eine vollständige Zone-zu-Familie/Form-Zuordnung und damit Daten.
- `OffDescriptorRule` und `OFF_DESCRIPTOR_RULES` liegen in den Zeilen 57–584. Die Tags, Familie, Form und Evidenz sind Daten; die Reihenfolge ist hier die Priorität, da `descriptorFromOffTags` die erste passende Regel zurückgibt.
- `NameDescriptorRule` und `NAME_DESCRIPTOR_RULES` liegen in den Zeilen 586–1542. Dieser dritte große Datenblock wird in der Bead-Beschreibung nicht ausdrücklich genannt, muss aber für eine vollständige Auslagerung mit verschoben werden. Die Regelwerte, Familie, Form und Evidenz sind Daten.
- `descriptorFromOffTags` beginnt in Zeile 1543, `descriptorFromName` in Zeile 1551, `confidenceFor` in Zeile 1603 und die restliche Klassifizierungslogik in Zeile 1620. Die öffentlichen Funktionen beginnen in Zeile 1676.

`descriptorFromOffTags` iteriert über `OFF_DESCRIPTOR_RULES` und sucht innerhalb jeder Regel mit `tags.find`. Die Reihenfolge der Regeln und die Reihenfolge der Tags innerhalb einer Regel dürfen nicht verändert werden.

`descriptorFromName` führt zuerst einen exakten Durchlauf und danach einen Präfix-Durchlauf über `NAME_DESCRIPTOR_RULES` aus. Regelreihenfolge, Reihenfolge der `values` und die Trennung beider Durchläufe sind fachlich wirksam. Die Frozen-Erkennung, die Formüberschreibung und der Fallback bleiben Logik und gehören nicht in das Datenmodul.

`confidenceFor` ermittelt das Gewicht aus `categoryTrace.candidates`. Auch wenn die endgültige Zone gleich bleibt, kann eine veränderte Kandidatenreihenfolge die Konfidenz oder den Trace verändern. Eine reine Endergebnisprüfung wäre daher zu schwach.

`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-classifier-fixtures.ts` ist bereits korrekt als Testdatenmodul getrennt und enthält einen kuratierten Fall je V2-Zone. Diese Datei soll nicht mit den Produktionsregeln vermischt werden. `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-taxonomy.ts` bleibt der Owner für Familien, Formen, Zonen, Legacy-Mapping und `resolvePlacementZone`; dessen vorhandene Daten- und Logikgrenze soll nicht durch dieses Bead neu geschnitten werden.

### Kleinste typisierte Grenze

Empfohlen wird genau ein internes Produktionsdatenmodul:

- `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-rules.ts` übernimmt `DEFAULT_BY_ZONE`, `OFF_DESCRIPTOR_RULES` und `NAME_DESCRIPTOR_RULES` in unveränderter Reihenfolge.
- `placement-rules.ts` definiert `ProductDescriptor` als einzigen vom Classifier benötigten exportierten Regeltyp. `ZoneDescriptor`, `OffDescriptorRule` und `NameDescriptorRule` bleiben in diesem Datenmodul lokal, weil sie keine externe Vertragsfläche bilden.
- `PlacementEvidence` bleibt ausschließlich in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/types.ts`, weil es bereits Teil von `PlacementTrace` ist. Es darf nicht ein zweites Mal in `placement-rules.ts` definiert werden.
- `placement-rules.ts` verwendet nur Typ-Imports aus `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-taxonomy.ts` für `PlacementZoneId`, `ProductFamilyId` und `ProductFormId` sowie aus `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/types.ts` für `PlacementEvidence`.
- `placement-classifier.ts` importiert die drei Regelwerte und den Descriptor-Typ. `descriptorFromOffTags`, `descriptorFromName`, `confidenceFor`, `classifyPlacementInternal` sowie alle bisherigen Exports bleiben dort.

Die Abhängigkeitsrichtung bleibt damit azyklisch: `placement-classifier.ts` -> `placement-rules.ts` -> Typen aus Taxonomie/Classifier-Typen. Weder `placement-rules.ts` noch `placement-taxonomy.ts` importieren den Classifier. Die Typ-Imports sind zur Laufzeit entfernt. Es entsteht kein zweiter Descriptor-Typ und kein neuer öffentlicher Feature-Barrel.

Die stabilen Exports aus `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-classifier.ts` bleiben `classifyPlacement`, `explainPlacement`, `classifyPlacementZone`, `classifyCategory` und `explainCategory`. Die direkten Produktivverbraucher in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/preferences/resolve-category.ts` und die Tests müssen keinen neuen Datenpfad kennen.

### Reihenfolge-, Prioritäts- und Testschutz

Die Placement-Auslagerung darf keine Sortierung, Normalisierung oder Zusammenfassung einführen:

1. `DEFAULT_BY_ZONE` muss weiterhin für jede `PlacementZoneId` genau einen Default liefern.
2. `OFF_DESCRIPTOR_RULES` wird byte-/strukturidentisch in der aktuellen Reihenfolge übernommen. Die erste passende Regel gewinnt; es gibt dort keine separate numerische Priorität.
3. `NAME_DESCRIPTOR_RULES` wird mit derselben Regelreihenfolge und identischen `values`-Reihenfolgen übernommen. Der exakte Durchlauf bleibt vor dem Präfix-Durchlauf.
4. Die Logik für `isFrozen`, explizite Produkt-Descriptoren, Legacy-Fallback, `resolvePlacementZone`, Konfidenz und Trace bleibt im Classifier.
5. `PlacementClassification` und `PlacementTrace` bleiben unverändert typisiert; insbesondere `productFamilyId`, `productFormId`, `placementZoneId`, `confidence` und `evidence` müssen identisch bleiben.

Die fokussierten Nachweise liegen in `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-classifier.test.ts`:

- Zeilen 13–19 prüfen die 27 Zonen und ihre Rangfolge.
- Zeilen 22–40 prüfen Legacy-Normalisierung und Reihenfolgen-Normalisierung.
- Zeilen 44–54 laufen über die vollständigen Fixtures aus `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-classifier-fixtures.ts`.
- Zeilen 57–68 prüfen spezifische OFF-Familien sowie die daraus abgeleitete V2-Zone.
- Zeilen 70–79 prüfen Default und Wortgrenzen.
- Zeilen 81–94 prüfen den vollständigen Legacy-/V2-Trace.

`/Volumes/Programme/github/family_app/fam/src/features/shopping-list/classification/placement-resolver.test.ts` prüft zusätzlich in den Zeilen 8–68, dass der Verbraucher die globale Placement-Klassifizierung und die fachliche Override-Reihenfolge unverändert verwendet. Dieser Test braucht wegen der Datenverschiebung keine neue Schnittstelle.

Als gezielte Ordnungsregression ist ein kleiner zusätzlicher Test sinnvoll: eine unbekannte Eingabe mit gleichzeitig `en:fresh-vegetables` und `en:fresh-fruits` sollte weiterhin den zuerst definierten OFF-Descriptor für `fruit` samt Evidenzwert `en:fresh-fruits` liefern. Für `NAME_DESCRIPTOR_RULES` sichert der vorhandene Fixture-Fall `Tomatensuppe` bereits, dass der frühe Fertiggerichte-Treffer nicht durch einen späteren Gemüse-/Tomaten-Treffer ersetzt wird. Ein zusätzlicher Trace-Assert für Kandidatenreihenfolge und exakte Konfidenz würde außerdem den `confidenceFor`-Vertrag absichern.

## JSON-Entscheidung

JSON ist hier kein kleinerer oder sichererer Schnitt:

- `NameCategoryRule.categoryId` muss Legacy- und V2-Werte typisiert zulassen; `match` ist eine begrenzte Union; Placement-Descriptoren referenzieren aus der Taxonomie abgeleitete Familien-, Form- und Zonen-IDs.
- JSON bräuchte eine Laufzeitvalidierung und einen bundler-spezifischen Importpfad, obwohl die Daten statisch mit der App ausgeliefert werden.
- JSON macht die für beide Classifier wichtige Reihenfolge weniger sichtbar und erleichtert unbeabsichtigtes Sortieren oder Schema-Abweichungen.
- Es gibt keinen nachgewiesenen Bedarf für Redaktionswerkzeuge, Remote-Updates oder nichttechnische Pflege.

Typisierte TS-Datenmodule behalten Compile-Time-Prüfung, `readonly`-Verträge und die bestehenden Imports ohne zusätzliche Laufzeitmechanik. Ein JSON-Schritt wäre erst gerechtfertigt, wenn ein externes Datenpflege- oder Update-System tatsächlich Teil des Fachmodells wird.

## Empfohlene Abnahme der späteren Implementierung

Die spätere Änderung ist fachlich erfolgreich, wenn:

- `NAME_CATEGORY_RULES`, `DEFAULT_BY_ZONE`, `OFF_DESCRIPTOR_RULES` und `NAME_DESCRIPTOR_RULES` dieselben Einträge in derselben Reihenfolge besitzen;
- die öffentlichen Classifier-Exports und die Typen von `CategoryClassification`, `CategoryTrace`, `PlacementClassification` und `PlacementTrace` unverändert bleiben;
- die fokussierten Tests für Name, Placement und Resolver grün sind und die zusätzlichen Ordnungs-/Trace-Asserts bestehen;
- keine JSON-Lade- oder Validierungslogik eingeführt wird;
- nur die Datenmodule, der Score-Import und die bestehenden Testbelege angepasst werden, nicht die fachliche Auflösungslogik.

Nicht als Erfolgskriterium genügt, dass `placement-classifier.ts` oder die Summe der Dateien weniger Zeilen hat. Die relevante Invariante ist die gleiche Klassifikation einschließlich Kandidatenreihenfolge, Score/Priorität, Evidenz und Konfidenz.

## Read-only-Grenzen

Es wurden keine Quellcode-, Test-, Bead-, Build-, Migrations- oder vollständigen Test-Suite-Änderungen vorgenommen. Es wurden keine Tests ausgeführt, wie im Auftrag verlangt. Das einzige erzeugte Arbeitsartefakt ist dieser Bericht unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-ojg5.md`.
