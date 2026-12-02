# Read-only Prüfung von fam-cscp

Der Screen bündelt Formular, Entwurfzustand, Persistenz und Abschlusslogik.
Zwei lokale Editor-Owner sind sinnvoll, aber der serielle Save-Owner muss zusammenbleiben.

## Prüfauftrag und aktueller Zustand

- Geprüft wurde ausschließlich der Bead `fam-cscp`.
- `bd prime` und `bd show fam-cscp` wurden zuerst ausgeführt.
- Der Bead bleibt `OPEN`.
- Die Acceptance verweist auf `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-cscp.md`.
- `main` liegt zwei Commits vor `origin/main`.
- `gh pr list --state open --search 'fam-cscp'` lieferte keine offene PR.
- Die lokale Historie enthält keinen Treffer für `fam-cscp`.
- Der Arbeitsbaum enthält vorbestehende Änderungen und ungetrackte Artefakte.
- Die geprüften Rezept- und Importquellen sind im Arbeitsbaum unverändert.
- Es wurden keine Quellcode-, Test- oder Bead-Dateien geändert.
- Es wurden kein Build und keine Tests ausgeführt.

### Abweichungen in der Pflichtliste

Die verkürzten Pfade aus dem Auftrag waren nicht vorhanden. Die Prüfung nutzte ausschließlich den vollständigen Projektpfad `/Volumes/Programme/github/family_app/fam`.

Nach der Pfadkorrektur fehlen diese Dateien weiterhin:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/forms/recipe-form.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/forms/ingredient-component-editor.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/forms/recipe-steps-editor.tsx`
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/api.ts`
- `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/storage.ts`

Aktuelle, geprüfte Äquivalente sind:

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-basics.tsx`
  enthält Metadatenfelder und die sichtbare Zutatenbearbeitung.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-steps.tsx`
  enthält die sichtbare Schritt-, Bild-, Erwähnungs- und Timerbearbeitung.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`
  enthält Abfrage, Anlage, Änderung und Löschung von Rezepten.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-components.ts`
  enthält die Persistenz für Gruppen und Zutatenpositionen.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-steps.ts`
  enthält die Persistenz für Schritte, Bilder und Zutatenverknüpfungen.
- `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/data/recipe-import-storage.ts`
  enthält die verschlüsselte Entwurfsspeicherung.
- `/Volumes/Programme/github/family_app/fam/src/lib/db/zod/recipe-form-schema.zod.ts`
  enthält Schema und Standardwerte des Formulars.

## Problem

`/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx` hat 1.250 Zeilen.
Die Zeilenzahl allein ist nicht das Problem. Der Screen besitzt mehrere fachliche Zustände mit unterschiedlichen Lebenszyklen.

Er bündelt aktuell:

1. Route, Sitzung und aktiven Haushalt.
2. React Hook Form (RHF) für Rezeptmetadaten.
3. Lokalen Zutaten- und Gruppenentwurf.
4. Lokalen Schrittentwurf mit lokalen Bildern.
5. Bearbeitungs- und Import-Hydrierung.
6. Produktauflösung und Mengenprüfung.
7. Rezept-, Gruppen-, Zutaten- und Schrittmutationen.
8. Bildauswahl, Bild-Upload und signierte Bild-URLs.
9. Lokale Item-ID-zu-Datenbank-ID-Verknüpfung.
10. Schritt-Zutaten-Verknüpfungen.
11. Importentwurf-Abschluss, Analytics und Navigation.

Diese Zustände sind nicht unabhängig. Der Schrittentwurf referenziert Zutaten über lokale IDs.
Die Datenbank-ID entsteht erst beim Speichern der Zutatenposition.

## Absolute Codebelege

| Verantwortlichkeit | Absolute Quelle und Beleg | Bewertung |
|---|---|---|
| Screen-Komposition | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:199-262` | Der Screen erzeugt Query-, Persistenz- und Formularzustände. Er hält außerdem `components`, `wizardSteps`, Cover- und Importzustand. |
| Bearbeitungs-Hydrierung | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:264-349` | Bestehende Gruppen, Items, Schritte, bestehende Bildpfade und `ingredientIds` werden in lokale IDs und Server-IDs überführt. |
| Import-Hydrierung | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:351-408` | Der Screen lädt den Entwurf über `loadRecipeImportDrafts`, setzt RHF, Zutaten und Schritte. |
| Zutatenbearbeitung | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:415-573` | Gruppe, Item, Produkt, Mapping, Mengen und Einheiten werden über viele lokale Handler verändert. |
| Formularvalidierung | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:229-250` und `/Volumes/Programme/github/family_app/fam/src/lib/db/zod/recipe-form-schema.zod.ts:8-35` | RHF bleibt ein eigener Metadatenfluss. Die UI liegt bereits in `RecipeWizardStepBasics`. |
| Vor-Mutationsprüfung | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:594-749` | Alle Zutaten werden zuerst gelesen, validiert und auflösbar gemacht. Erst danach beginnt die erste Mutation. |
| Rezept-ID und Cover | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:750-775` | Die Rezept-ID entsteht vor Cover-Upload und nachfolgender Rezeptaktualisierung. Diese Reihenfolge darf nicht parallelisiert werden. |
| lokale Item-ID-Abbildung | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:777-914` | `localToRealItemId` wird beim Aktualisieren und Anlegen der Items aufgebaut. Gruppen- und Item-Löschungen folgen danach. |
| Schritte, Bilder und Links | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:915-1059` | Schritt-ID, Bild-Uploads, Bildpositionen, bestehende Link-Löschung und neue Step-Ingredient-Links hängen seriell zusammen. |
| Abschluss | `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:1062-1067` | Analytics, Importentwurf-Abschluss und Navigation folgen erst nach allen Persistenzschritten. |
| Sichtbare Formulargrenze | `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-basics.tsx:179-240` und `:211` | `RecipeWizardStepBasics` ist bereits ein kontrolliertes UI. Es besitzt kein eigenes Persistenzwissen. |
| Sichtbare Schrittgrenze | `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-steps.tsx:324-355` und `:653-712` | `RecipeWizardStepSteps` ist ein kontrolliertes UI. Es behandelt lokale Bearbeitung, Erwähnungen, Sortierung und lokale Bildauswahl. |
| Lokale ID-Verträge | `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/types.ts:8-84` | `IngredientItem.id`, `existingItemId`, `WizardStepItem.id`, `serverId`, `localImageUris` und `ingredientIds` sind die nötigen Zustandsfelder. |
| Bildpicker und Upload | `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/household-recipe-images.ts:5-100` und `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/recipe-image-picker.ts:1-14` | Picker, Bucket-Upload und signierte URLs liegen bereits außerhalb des Screens. Android besitzt eine plattformspezifische Variante. |
| Bestehende Datenmutationen | `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-components.ts:47-415` und `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-steps.ts:36-458` | Die Mutation-Hooks kapseln Outbox, lokale Spiegelung und Query-Invalidierung. Sie sind keine lokalen Editor-Owner. |
| Rezeptdaten | `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts:166-177`, `:281-557` | Detail-Hydrierung und Rezeptmutationen bilden bereits eine Datenzugriffsgrenze. Eine neue allgemeine `api.ts` wäre nicht nötig. |
| Importpersistenz | `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/data/recipe-import-storage.ts:96-215` | Verschlüsselte Speicherung, Validierung, Begrenzung und Entwurf-Abschluss liegen bereits außerhalb des Screens. |

## Kritische Abhängigkeit im Save-Ablauf

Die ursprüngliche Drei-Hooks-Annahme ist nur teilweise richtig.
Lokale Zutaten- und Schrittzustände können eigene Owner erhalten. Der Save-Ablauf darf aber nicht in unabhängige Komponenten-, Schritt- und Bildspeicherungen zerfallen.

Diese Abhängigkeiten bestehen:

- `newRecipeId` entsteht erst durch die Rezeptanlage.
- Ein neues `realComponentId` entsteht vor neuen Items.
- Ein neues Item erhält seine persistierte ID erst nach `addItem`.
- `localToRealItemId` übersetzt danach `WizardStepItem.ingredientIds`.
- Ein neuer Schritt erhält seine ID vor seinen Bildern und Links.
- Bestehende Schrittlinks werden gelöscht, bevor neue Links angelegt werden.
- Entfernte Schritte, Bilder, Gruppen und Items brauchen eigene Soft-Delete-Mutationen.
- Der Importentwurf darf erst nach erfolgreicher Persistenz abgeschlossen werden.

Eine Aufteilung auf unabhängige Save-Hooks würde diese Reihenfolge verstecken.
Sie würde außerdem die lokale ID-Abbildung über eine künstliche Zwischenablage führen.
Das erhöht Fehler- und Testaufwand ohne echten Zustandsgewinn.

## Bildlogik und Überschneidungen

### Bereits vorhandene Grenzen

- `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/recipe-image-picker.ts` wählt ein Bild.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/recipe-image-picker.android.ts` liefert die Android-Variante.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/household-recipe-images.ts` lädt Cover und Schrittbilder hoch.
- Dieselbe Datei erzeugt signierte URLs für Cover und Schrittbilder.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-steps.tsx:691-699` hält lokale Schrittbilder im Entwurf.
- `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx:410-412` hält das lokale Cover im Entwurf.

### Urteil zum zusätzlichen Bild-Hook

`use-recipe-image-upload.ts` würde aktuell nur vorhandene Funktionen weiterreichen.
Das wäre kein neuer Zustands-Owner. Der Screen muss Uploads wegen Rezept-, Schritt- und Item-IDs weiterhin seriell auslösen.

Ein Bild-Hook wäre erst sinnvoll, wenn er eine konkrete neue Verantwortung besitzt:

- Upload-Warteschlange.
- Wiederaufnahme nach App-Unterbrechung.
- Fortschritt je Bild.
- Bereinigung verwaister Uploads.
- Kompensierende Löschung nach einem späteren Persistenzfehler.

Keine dieser Verantwortungen ist im Bead gefordert oder im aktuellen Vertrag vorhanden.
Empfehlung: keinen zusätzlichen Bild-Hook einführen.
Die Bildfunktionen bleiben in `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/household-recipe-images.ts`.
Der Save-Owner ruft sie an der notwendigen Stelle auf.

## Verantwortungsmatrix

| Owner | Darf besitzen | Darf nicht besitzen |
|---|---|---|
| `RecipeCreateScreen` | Route, Sitzung, Haushalt, `useForm`, Wizard-Seite, Vorschau, Alert, Analytics und Navigation | Einzelne Item- oder Schrittmutationen, ID-Abbildung, Upload-Reihenfolge |
| `useRecipeComponentEditor` | Lokale Gruppen- und Itemwerte, lokale IDs, Edit- und Import-Hydrierung, Gruppen- und Item-Handler | Outbox-Aufrufe, Datenbank-IDs erzeugen, Schritte speichern |
| `useRecipeStepEditor` | Lokale Schritte, lokale Bild-URIs, bestehende Bildreferenzen, Sortierung, Timer, Erwähnungs-IDs, Bildauswahl | Rezept-, Item- oder Schrittmutationen, Uploads, Step-Ingredient-Persistenz |
| `RecipeSaveCoordinator` | Validierung, Rezept-ID, Cover-Upload, Gruppen, Items, `localToRealItemId`, Schritte, Bilder, Links, Löschungen, Importentwurf-Abschluss | React-Navigation, sichtbare UI, lokale Editorinteraktion |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-components.ts` | Outbox-Mutationen und lokale Spiegelung für Gruppen und Items | Entwurfszustand und Save-Orchestrierung |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-steps.ts` | Outbox-Mutationen und lokale Spiegelung für Schritte, Bilder und Links | lokale Editorzustände und ID-Abbildung |
| `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/household-recipe-images.ts` | Picker-Export, Bucket-Upload und signierte URL-Abfragen | Save-Reihenfolge und Rezeptentwurfszustand |
| `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/data/recipe-import-storage.ts` | Validierte, verschlüsselte Entwürfe und Quellen | Rezept- und Schrittmutationen |
| `RecipeWizardStepBasics`, `RecipeWizardStepSteps`, `RecipeWizardStepPreview` | Darstellung und UI-nahe Interaktion | Persistenz und globale ID-Verträge |

## Konkrete Zielgrenzen

### 1. `useRecipeComponentEditor`

Zielpfad: `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-component-editor.ts`

- Gibt `components` und Handler für Gruppen, Items, Produktwahl, Mapping, Mengen und Einheiten zurück.
- Gibt eine Hydrierfunktion für bestehende Rezeptdaten und Importdaten zurück.
- Bewahrt `IngredientItem.id` unverändert während des Entwurfs.
- Leert bei einer neuen Produktsuche Produkt-ID und veraltetes Mapping.
- Enthält keine React-Query-Mutation und keinen Outbox-Aufruf.
- Liefert die vollständigen lokalen Daten an den Save-Owner.

### 2. `useRecipeStepEditor`

Zielpfad: `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-step-editor.ts`

- Gibt `wizardSteps` und Handler für Text, Reihenfolge, Timer und Entfernen zurück.
- Hält `localImageUris`, `existingImages`, `serverId` und `ingredientIds` zusammen.
- Nutzt den bestehenden `pickRecipeImage`-Export.
- Akzeptiert Zutaten als schreibgeschützte Eingabe für Erwähnungen und Verbrauchsanzeige.
- Erzwingt weiterhin `MAX_RECIPE_STEP_IMAGES` für lokale Entwürfe.
- Enthält keine Persistenzmutation und keinen Upload-Aufruf.

### 3. `RecipeSaveCoordinator`

Zielpfad: `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-save.ts` oder ein gleichwertiger, klar benannter Owner.

- Erhält RHF-Metadaten, lokale Komponenten und lokale Schritte.
- Erhält `data`, Haushalt, Benutzer und Importentwurf als Kontext.
- Instanziiert die bestehenden Mutation-Hooks oder erhält deren `mutateAsync`-Funktionen.
- Hält die gesamte ID-Abbildung und Reihenfolge in einer Funktion.
- Gibt nach Erfolg mindestens `recipeId` und den Modus `create | update` zurück.
- Routet nicht und rendert nicht.
- Behandelt keine neue Bild-Cache- oder Wiederaufnahmefunktion.

### 4. Screen und vorhandene UI

- `RecipeCreateScreen` behält RHF, Wizard-Seite, Vorschau, Route, Alerts, Analytics und Navigation.
- `RecipeWizardStepBasics` bleibt der kontrollierte Feld- und Zutaten-Renderer.
- `RecipeWizardStepSteps` bleibt der kontrollierte Schritt-Renderer.
- `RecipeWizardStepPreview` bleibt unverändert als Vorschau-Consumer.
- Importladen kann zunächst im Screen bleiben, weil der Route-Parameter die Ladeentscheidung liefert.
- Nur bei verbleibender Komplexität sollte eine eigene Import-Hydrierung ergänzt werden.

## Serielle Reihenfolge

Die neue Save-Funktion muss diese Reihenfolge behalten:

1. RHF-Daten und lokalen Zutatenentwurf prüfen.
2. Bei ungültigen Zutaten ohne Mutation abbrechen.
3. Rezept anlegen oder bestehende Rezeptdaten vorbereiten.
4. `newRecipeId` festlegen.
5. Cover hochladen, falls vorhanden.
6. Rezept mit Coverpfad und Metadaten aktualisieren.
7. Gruppen aktualisieren oder anlegen.
8. Items aktualisieren oder anlegen.
9. Bei neuen Items `localToRealItemId` setzen.
10. Entfernte Gruppen und Items löschen.
11. Schritte in der gewünschten Reihenfolge aktualisieren oder anlegen.
12. Bestehende Schrittbilder löschen, lokale Bilder hochladen und Bildpositionen schreiben.
13. Bestehende Step-Ingredient-Links löschen.
14. Neue Links über `localToRealItemId` anlegen.
15. Entfernte Schritte löschen.
16. Den Importentwurf abschließen.
17. Erfolg an den Screen zurückgeben.
18. Analytics und Navigation im Screen ausführen.

```mermaid
flowchart TD
  A[Formular und lokaler Entwurf validieren] --> B[Rezept-ID anlegen oder verwenden]
  B --> C[Cover hochladen und Rezeptpfad schreiben]
  C --> D[Gruppen und Items speichern]
  D --> E[Lokale Item-IDs auf persistierte IDs abbilden]
  E --> F[Schritte speichern]
  F --> G[Schrittbilder hochladen und positionieren]
  G --> H[Alte Links löschen]
  H --> I[Neue Links mit persistierten Item-IDs anlegen]
  I --> J[Entfernte Schritte löschen]
  J --> K[Importentwurf abschließen]
  K --> L[Analytics und Navigation]
```

Die bestehende lokale `Promise.all`-Nutzung für unabhängige Bildbytes darf intern erhalten bleiben.
Die resultierenden Datenbankmutationen müssen danach weiterhin geordnet erfolgen.
Die Save-Funktion darf keine unabhängigen Editor-Saves parallel starten.

## Stabile Exports

Diese Exports dürfen bei der Entflechtung unverändert bleiben:

- `RecipeCreateScreen` aus `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.tsx`.
- `RecipeWizardStepBasics` aus `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-basics.tsx`.
- `RecipeWizardStepSteps` und `RecipeWizardStepListRef` aus `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-steps.tsx`.
- `RecipeWizardStepPreview` aus `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-preview.tsx`.
- `IngredientItem`, `IngredientComponentGroup`, `WizardStepItem`, `MAX_RECIPE_STEP_IMAGES`, `newIngredient` und `newWizardStep` aus `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/types.ts`.
- `pickRecipeImage`, `uploadRecipeCoverImage`, `uploadRecipeStepImage`, `useRecipeCoverUrl` und `useRecipeStepImageUrl` aus `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/household-recipe-images.ts`.
- Die vorhandenen Exports aus `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipes.ts`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-components.ts` und `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-steps.ts`.
- Die vorhandenen Exports aus `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/data/recipe-import-storage.ts`.

Neue Editor-Hooks sollen zusätzliche Exports sein. Die vorhandenen Daten-Hooks sollen nicht in Editor-Hooks umbenannt werden.
Das hält bestehende Tests, Detailansichten und Katalogpfade stabil.

## Fokussierter Testplan

Es wurde absichtlich kein Test ausgeführt. Nach einer Umsetzung ist dieser kleine Plan ausreichend:

1. `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-component-editor.test.ts`
   - Standardgruppe und lokale IDs.
   - Gruppen und Items hinzufügen, ändern und entfernen.
   - Produktauswahl, Produktsuche und Mapping-Rücksetzung.
   - Bearbeitungs- und Import-Hydrierung.
2. `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-step-editor.test.ts`
   - Schritte hinzufügen, entfernen und sortieren.
   - Erwähnungs-IDs aus Schritttext ableiten.
   - Bestehende und lokale Bilder getrennt entfernen.
   - Bildgrenze und Timer-Verhalten.
3. `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-save.test.ts`
   - Ungültige Zutaten verhindern die erste Mutation.
   - Neue Rezept-, Gruppen-, Item- und Schritt-IDs fließen korrekt weiter.
   - `localToRealItemId` wird für Step-Ingredient-Links verwendet.
   - Cover-Upload, Schrittbild-Upload und Bildmutationen bleiben geordnet.
   - Alte Links, Items, Gruppen und Schritte werden gelöscht.
   - Importentwurf-Abschluss erfolgt erst nach erfolgreicher Persistenz.
4. `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-create-screen.test.tsx`
   - Als kleiner Integrationssatz erhalten.
   - Import laden, RHF-Fehler, Navigation, erfolgreicher Create- und Update-Pfad.
   - Mocks auf den Save-Owner statt auf jede einzelne Mutation reduzieren.
5. Bestehende Grenztests weiterverwenden:
   - `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-basics.test.tsx:182-272`.
   - `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-steps.test.tsx:120-266`.
   - `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-components.test.ts:38-365`.
   - `/Volumes/Programme/github/family_app/fam/src/features/recipes/hooks/use-recipe-steps.test.ts:42-362`.
   - `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/data/recipe-import-storage.test.ts:68-306`.
   - `/Volumes/Programme/github/family_app/fam/src/features/recipes/data/household-recipe-images.test.tsx`.

## Entscheidungsfrage

Soll der Bead mit zwei lokalen Editor-Hooks und einem zusammenhängenden Save-Owner umgesetzt werden?

**Empfehlung: Ja.**

- `useRecipeComponentEditor` übernimmt ausschließlich lokalen Zutaten- und Gruppenentwurf.
- `useRecipeStepEditor` übernimmt ausschließlich lokalen Schritt- und Bildentwurf.
- `RecipeSaveCoordinator` übernimmt den vollständigen seriellen Save-Ablauf.
- Ein zusätzlicher Bild-Upload-Hook wird nicht angelegt.
- Die vorhandenen Mutation-, Bild- und Importgrenzen bleiben bestehen.
- Das reduziert den Screen, ohne Zustands- und ID-Verträge zu zerreißen.

## Überschneidungen, Urteil und konkrete Lösungsempfehlung

### Überschneidungen

- Ein neuer Komponenten-Hook darf nicht die vorhandenen Outbox-Mutationen duplizieren.
- Ein neuer Schritt-Hook darf nicht die vorhandene Bild- und Linkpersistenz duplizieren.
- Ein neuer Bild-Hook würde die vorhandene Bildgrenze nur weiterreichen.
- Ein neuer allgemeiner `api.ts`-Wrapper würde die bereits fachlich getrennten Daten-Hooks verschleiern.
- Ein neuer Formular-Wrapper würde `control`, `watch` und `reset` nur weiterreichen.

### Urteil

Der Screen ist fachlich überladen und sollte entflechtet werden.
Die sinnvolle Grenze folgt Zustandsbesitz und Reihenfolge, nicht der Zeilenzahl.
Die ursprüngliche Drei-Hooks-Annahme ist daher zu korrigieren: zwei lokale Editor-Owner, ein Save-Owner, kein Bild-Wrapper.

### Konkrete Lösungsempfehlung

1. Zuerst `useRecipeComponentEditor` extrahieren.
2. Danach `useRecipeStepEditor` extrahieren.
3. Beide Hooks nur auf lokalen Entwurf und UI-Handler begrenzen.
4. Danach den Save-Ablauf unverändert seriell in `RecipeSaveCoordinator` verschieben.
5. Die bestehende Bilddatei und die bestehenden Datenmutationen wiederverwenden.
6. Den Screen auf Route, RHF, Wizard-Seite, Vorschau, Alerts, Analytics und Navigation reduzieren.
7. Die Exports und die fokussierten Tests stabil halten.

Nicht geprüft wurden Build, Tests, vollständige Testsuite und Laufzeitverhalten. Dieses Risiko bleibt bis zur Umsetzung und gezielten Validierung bestehen.
