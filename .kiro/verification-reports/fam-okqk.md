# Read-only Codeprüfung: fam-okqk

Ein physischer Split ist zulässig, wenn `ui.tsx` die stabile öffentliche Barrel-Schnittstelle bleibt. Die semantischen UI-Entscheidungen bleiben im gemeinsamen UI-Owner.

## Prüfauftrag und Zustand

- Geprüfter Bead: `fam-okqk`.
- Gebundener Arbeitsauftrag: `it_e7d11d1b`.
- Acceptance: Dieser Bericht muss unter `/Volumes/Programme/github/family_app/fam/.kiro/verification-reports/fam-okqk.md` liegen.
- `bd prime` lief erfolgreich.
- `bd show fam-okqk` meldet den Bead als offen, Priorität P3 und ohne Abhängigkeiten.
- `bd show fam-okqk --json` meldet keine Kommentare und keine verknüpften Beads.
- `git log origin/main -n 5` zeigt `origin/main` bei `3d27a98a`.
- Der Arbeitszweig `main` liegt zwei Commits vor `origin/main`.
- Der Arbeitsbaum enthält bereits Nutzeränderungen.
- Diese Prüfung änderte keine Quelle, keinen Test und keinen Bead.
- `gh pr list --state open` meldet keine offenen Pull Requests.
- Die Suche nach `fam-okqk` in allen Pull Requests meldet keine Treffer.

Geprüfte Quellen:

- `/Volumes/Programme/github/family_app/fam/AGENTS.md`
- `/Volumes/Programme/github/family_app/fam/src/constants/ui.tsx`
- `/Volumes/Programme/github/family_app/fam/src/constants/ui.test.tsx`
- `/Volumes/Programme/github/family_app/fam/src/constants/txt.tsx`
- `/Volumes/Programme/github/family_app/fam/src/components/theme/index.ts`
- `/Volumes/Programme/github/family_app/fam/src/components/theme/ThemeProvider.tsx`
- `/Volumes/Programme/github/family_app/fam/test/conventions/shared-touch-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/test/conventions/product-information-contract.test.ts`
- `/Volumes/Programme/github/family_app/fam/test/conventions/theme-owner-colors.test.ts`
- Zusätzlich: `/Volumes/Programme/github/family_app/fam/src/constants/motion.ts`
- Zusätzlich: `/Volumes/Programme/github/family_app/fam/src/constants/ui-shadow.ts`
- Zusätzlich: `/Volumes/Programme/github/family_app/fam/src/lib/platform/haptics.ts`
- Zusätzlich: `/Volumes/Programme/github/family_app/fam/test/conventions/shared-interaction-primitive-convention.test.ts`
- Zusätzlich: `/Volumes/Programme/github/family_app/fam/test/conventions/section-heading-convention.test.ts`
- Zusätzlich: `/Volumes/Programme/github/family_app/fam/test/conventions/shared-button-contract.test.ts`
- Zusätzlich: `/Volumes/Programme/github/family_app/fam/test/conventions/motion-owner.test.ts`

## Verbindlicher Owner-Vertrag

`/Volumes/Programme/github/family_app/fam/AGENTS.md` beschreibt drei aktive UI-Owner:

1. `/Volumes/Programme/github/family_app/fam/src/components/theme/index.ts` besitzt Themes, Paletten und Design-Tokens.
2. `/Volumes/Programme/github/family_app/fam/src/components/theme/ThemeProvider.tsx` besitzt Präferenz, aktive Theme-Auflösung und `useTheme()`.
3. `/Volumes/Programme/github/family_app/fam/src/constants/ui.tsx`, `/Volumes/Programme/github/family_app/fam/src/constants/ui-shadow.ts` und `/Volumes/Programme/github/family_app/fam/src/constants/motion.ts` besitzen gemeinsame UI-Primitiven, Schatten und Motion-Rollen.

Der Vertrag erlaubt keine zweite Styling-Runtime. Er erlaubt keine Feature-Paletten oder neue Hexwerte in Feature-Komponenten. Ein Split darf deshalb nur die Implementierung der gemeinsamen UI-Quelle zerlegen.

Der aktuelle Code belegt diese Grenzen:

- `/Volumes/Programme/github/family_app/fam/src/components/theme/index.ts` definiert `MIN_TOUCH_SIZE` bei Zeile 222.
- `/Volumes/Programme/github/family_app/fam/src/components/theme/index.ts` leitet `controlSizes.touchTarget` daraus bei Zeile 230 ab.
- `/Volumes/Programme/github/family_app/fam/src/constants/ui.tsx` re-exportiert `MIN_TOUCH_SIZE` bei Zeile 73.
- `/Volumes/Programme/github/family_app/fam/src/components/theme/ThemeProvider.tsx` liefert `colors`, `accent`, `mode`, `pref` und `useTheme()`.
- `/Volumes/Programme/github/family_app/fam/src/constants/txt.tsx` besitzt `TxtVariant`, `TxtTone` und `TxtProps`.
- `/Volumes/Programme/github/family_app/fam/src/constants/txt.tsx` besitzt `inputTextStyles` bei Zeile 240.
- `/Volumes/Programme/github/family_app/fam/src/constants/ui.tsx` re-exportiert `Txt` und diese Texttypen bei Zeile 60.
- `/Volumes/Programme/github/family_app/fam/src/constants/motion.ts` besitzt `motion.spring.press` und `motion.spring.buttonPop`.
- `/Volumes/Programme/github/family_app/fam/src/lib/platform/haptics.ts` kapselt native Haptics und die Nutzereinstellung.
- `/Volumes/Programme/github/family_app/fam/src/constants/ui-shadow.ts` besitzt die Unistyles-Schattenrezepte.

### Entscheidung zum physischen Split

Ein physischer Split mit `ui.tsx` als öffentlichem Barrel ist zulässig. Er ist kein zusätzlicher Design-Owner, wenn alle neuen Dateien interne Module derselben gemeinsamen UI-Quelle bleiben.

Folgende Regeln sind zwingend:

- Alle Produktiv- und Test-Consumer behalten `@/constants/ui`.
- Kein Consumer importiert `ui-buttons.tsx`, `ui-input.tsx` oder `ui-display.tsx` direkt.
- `ui.tsx` re-exportiert jeden bisherigen öffentlichen Namen unverändert.
- `Txt`, `TxtProps`, `TxtTone`, `TxtVariant` und `inputTextStyles` bleiben in `txt.tsx` definiert.
- `MIN_TOUCH_SIZE` bleibt in `theme/index.ts` definiert und wird nur re-exportiert.
- Motion-Werte bleiben in `motion.ts`.
- Haptics bleiben hinter `/Volumes/Programme/github/family_app/fam/src/lib/platform/haptics.ts`.
- Providerfarben bleiben im UI-Owner und wandern nicht in die globale Palette.
- Kein neues `TextInput`-API entsteht ohne separate öffentliche API-Entscheidung.
- Die neuen Module dürfen nicht aus der Barrel-Datei zurück importieren.

### Abhängigkeitsmodell

```mermaid
graph TD
  C[Produktiv- und Test-Consumer] --> B[constants/ui.tsx<br/>öffentlicher Barrel]
  B --> BT[ui-buttons.tsx]
  B --> IN[ui-input.tsx]
  B --> DI[ui-display.tsx]
  B --> TX[constants/txt.tsx]
  B --> TH[components/theme/index.ts]
  BT --> DI
  IN --> DI
  BT --> TH
  BT --> TP[components/theme/ThemeProvider.tsx]
  BT --> MO[constants/motion.ts]
  BT --> HA[lib/platform/haptics.ts]
  IN --> TH
  IN --> TP
  IN --> TX
  DI --> TH
  DI --> TP
  DI --> TX
```

Die Richtung verhindert einen Barrel-Zyklus. `ui-display.tsx` kann gemeinsame Erfolg- und Flächenrezepte intern bereitstellen. `ui-buttons.tsx` und `ui-input.tsx` können diese Rezepte nutzen.

## Vollständige Export- und Consumer-Matrix

Die aktuelle Datei hat 1.140 Zeilen. Die direkte Suche findet 255 Alias-Importdateien aus `@/constants/ui` im `src`-Baum. `ui.test.tsx` importiert zusätzlich relativ aus `./ui`.

Die Matrix deckt jeden öffentlichen Export ab. Ubiquitäre Consumer sind nach Produktbereich zusammengefasst. Seltene Consumer sind mit absoluten Pfaden belegt.

| Öffentlicher Export | Aktuelle Definition | Empfohlenes internes Modul | Consumer und Vertrag |
|---|---:|---|---|
| `Txt` | `ui.tsx:60`, Definition in `txt.tsx` | Barrel-Reexport aus `txt.tsx` | Sehr breit: Auth, Einstellungen, GLP1, Prospekte, Kalorien, OCR, Navigation, Feedback, Dashboard, Einkaufsliste, Rezepte, Inventar, Profil und Tests. Beispiel: `/Volumes/Programme/github/family_app/fam/src/features/settings/privacy-screen.tsx`. |
| `TxtProps` | `ui.tsx:60`, Definition in `txt.tsx:179` | Barrel-Reexport aus `txt.tsx` | Keine direkte produktive Nutzung gefunden. Öffentliche Typkompatibilität bleibt erhalten. |
| `TxtTone` | `ui.tsx:60`, Definition in `txt.tsx:35` | Barrel-Reexport aus `txt.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/settings/sync-debug-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/design-system/showcase-foundations.tsx`. |
| `TxtVariant` | `ui.tsx:60`, Definition in `txt.tsx:18` | Barrel-Reexport aus `txt.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/recipes/components/step-rich-content.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/components/step-mention-text.tsx`; Design-System-Showcases. |
| `inputTextStyles` | `ui.tsx:60`, Definition in `txt.tsx:240` | Barrel-Reexport aus `txt.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/auth/components/email-verification-panel.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipes-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipe-log-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-steps.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-search-field.tsx`; `/Volumes/Programme/github/family_app/fam/src/components/ui/quantity-stepper.tsx`. |
| `PRESS_SPRING` | `ui.tsx:63` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/auth/components/auth-provider-icon-button.tsx`; `/Volumes/Programme/github/family_app/fam/src/components/ui/floating-action-button.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-icon-button.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-tab-bar.ios.tsx`. |
| `MIN_TOUCH_SIZE` | Theme-Definition; Reexport `ui.tsx:73` | Barrel-Reexport aus `theme/index.ts` | Direkte UI-Consumer in Prospekte, Meal Planner, Rezepte, Inventar, Formulare, `header-icon-button.tsx`, `compact-action-button.tsx` und zugehörigen Tests. `/Volumes/Programme/github/family_app/fam/src/components/layout/page-header.tsx` importiert die Quelle bereits direkt aus dem Theme. |
| `providerColors` | `ui.tsx:76` | `ui-buttons.tsx` oder interne UI-Color-Datei | Ein direkter Consumer: `/Volumes/Programme/github/family_app/fam/src/features/auth/components/auth-provider-icon-button.tsx`. Die vier Google-Farben bleiben unverändert. |
| `iconButtonStyles` | `ui.tsx:105` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/components/ui/header-icon-button.tsx`. `CloseButton` nutzt zusätzlich `modalClose`. |
| `floatingActionButtonStyles` | `ui.tsx:124` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/components/ui/floating-action-button.tsx`. |
| `compactActionButtonStyles` | `ui.tsx:144` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/components/ui/compact-action-button.tsx`. |
| `backButtonStyles` | `ui.tsx:173` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/components/layout/back-button.tsx`. |
| `profileButtonStyles` | `ui.tsx:192` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/components/layout/profile-button.tsx`. |
| `moduleLockedOverlayStyles` | `ui.tsx:205` | `ui-display.tsx` | Ein direkter Consumer: `/Volumes/Programme/github/family_app/fam/src/components/module-locked-overlay.tsx`. |
| `onboardingStyles` | `ui.tsx:237` | `ui-display.tsx` | Ein direkter Consumer: `/Volumes/Programme/github/family_app/fam/src/features/onboarding/components/household-step.tsx`. Die semantische Regel bleibt im gemeinsamen UI-Owner. |
| `Row` | `ui.tsx:313` | `ui-display.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/settings/sync-debug-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/ocr/ocr-inspector-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/ocr/ocr-inspector-output-actions.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/plus-and-ai-promo-card.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/auth/components/email-verification-panel.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/stores-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-mode-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-item-group-sheet.tsx`; `/Volumes/Programme/github/family_app/fam/src/components/layout/screen.tsx`. |
| `Surface` | `ui.tsx:348` | `ui-display.tsx` | Breit: App Shell, Onboarding, Dashboard, Feedback, OCR, Einkaufsliste, Meal Planner, Inventar, Rezepte, Profil und Settings-Showcases. Beispiele: `/Volumes/Programme/github/family_app/fam/src/features/app-shell/app-providers.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/shopping-mode-screen.tsx`. |
| `Spacer` | `ui.tsx:363` | `ui-display.tsx` | Kein direkter Import aus `@/constants/ui` gefunden. Export bleibt aus Kompatibilitätsgründen erhalten. |
| `Divider` | `ui.tsx:367` | `ui-display.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/settings/sync-debug-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/screens/stores-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/inventory-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/screens/recipe-import-screen.tsx`. |
| `Card` | `ui.tsx:373` | `ui-display.tsx` | Breit: Settings, GLP1, Kalorien, Auth, Gamification, Einkaufsliste, Profil, Rezepte, Inventar und `ContentCard`. Beispiele: `/Volumes/Programme/github/family_app/fam/src/components/ui/content-card.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-summary-card.tsx`. |
| `Press` | `ui.tsx:395` | `ui-buttons.tsx` | Zentrale Interaktionsgrenze. Breit in allen Produktbereichen, darunter Auth, Prospekte, Kalorien, OCR, Navigation, Feedback, Dashboard, Einkaufsliste, Rezepte, Inventar, Onboarding und Profil. Beispiele: `/Volumes/Programme/github/family_app/fam/src/features/recipes/wizard/recipe-wizard-step-basics.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/forms/edit-item-form.tsx`. |
| `CloseButton` | `ui.tsx:476` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/add-food-entry-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/ocr/processing/review/receipt-review-modal.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/sheets/complete-run-sheet.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/shopping-list/modals/move-items-modal.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/profile/tracking-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/components/recipe-picker-modal.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/household/household-switcher-modal.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/product-information.tsx`. |
| `Button` | `ui.tsx:510` | `ui-buttons.tsx` | Breit: alle Hauptflüsse, Dev-Tools und Showcases. Varianten `primary`, `secondary`, `ghost`, `danger`, `accent`, `link`; Größen `sm`, `md`, `lg`; Loading, Disabled, Full, Flat, Haptic und `AccentKey` müssen unverändert bleiben. |
| `IconButton` | `ui.tsx:683` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/calorie-tracking/diary-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-history-sheet.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/inventory-item-actions-sheet.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/inventory/components/edit-inventory-item-sheet.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/household/invite-modal.tsx`; `/Volumes/Programme/github/family_app/fam/src/components/ui/menu-button.tsx`; `/Volumes/Programme/github/family_app/fam/src/components/layout/screen.tsx`. |
| `Badge` | `ui.tsx:739` | `ui-display.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/design-system/design-system-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/design-system/showcase-shadows.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/design-system/showcase-components.tsx`. |
| `Pill` | `ui.tsx:771` | `ui-buttons.tsx` | `Pill` ruft `Press` auf und ist deshalb interaktiv. Consumer: `/Volumes/Programme/github/family_app/fam/src/features/ai-assistant/screens/assistant-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/design-system/showcase-patterns.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/design-system/showcase-components.tsx`. |
| `SegmentedControlOption<T>` | `ui.tsx:821` | `ui-buttons.tsx` | Typ-Consumer: `/Volumes/Programme/github/family_app/fam/src/features/glp1/forms/injection-form.tsx` und `/Volumes/Programme/github/family_app/fam/src/features/glp1/forms/injection-plan-form.tsx`. |
| `SegmentedControlProps<T>` | `ui.tsx:828` | `ui-buttons.tsx` | Kein direkter Import gefunden. Der Typ bleibt für externe generische Consumer öffentlich. |
| `SegmentedControl` | `ui.tsx:839` | `ui-buttons.tsx` | `/Volumes/Programme/github/family_app/fam/src/features/settings/notification-settings-card.tsx`; Dev-Tools und OCR-Inspector; GLP1-Formulare; `/Volumes/Programme/github/family_app/fam/src/features/brochures/screens/brochures-overview-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/brochures/screens/brochures-overview-screen.android.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipes-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/meal-planner/meal-planner-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/feedback/feedback-form-screen.tsx`; `/Volumes/Programme/github/family_app/fam/src/features/premium/plus-and-ai-screen.tsx`. |
| `TextFieldProps` | `ui.tsx:893` | `ui-input.tsx` | Kein direkter Import gefunden. Die öffentliche Typdefinition muss trotzdem identisch bleiben. |
| `TextField` | `ui.tsx:902` | `ui-input.tsx` | Breit in Auth, GLP1, Prospekte, Kalorien, OCR, Einkaufsliste, Profil, Rezepte, Inventar, Meal Planner, Onboarding, Haushalt, Feedback und Dev-Tools. Beispiele: `/Volumes/Programme/github/family_app/fam/src/features/auth/forms/sign-in-form.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/inventory/add-product-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/recipe-import/screens/recipe-import-screen.tsx`. |
| `SectionHeading` | `ui.tsx:1010` | `ui-buttons.tsx` wegen optionalem `Press`-Action | Consumer: `/Volumes/Programme/github/family_app/fam/src/features/recipes/screens/recipes-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/components/recipe-filter-modal.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/recipes/catalog/recipe-catalog-screen.tsx`, `/Volumes/Programme/github/family_app/fam/src/features/settings/dev/design-system/showcase-components.tsx`. Produktionsconsumer verwenden derzeit nur Titel und `titleVariant`; das Action-API bleibt öffentlich. |
| `FeatherName` | `ui.tsx:103` und Reexport bei Zeile 1140 | `ui-display.tsx` oder internes UI-Typmodul | Kein direkter externer Type-Import gefunden. `Badge`, `Button` und `IconButton` benötigen den Typ intern. Der Reexport bleibt unverändert. |

Nicht öffentlich sind `HapticKind`, `ButtonVariant`, `ButtonSize`, `SurfaceTone`, `POP_SPRING`, `PRESSED_OPACITY` sowie die privaten Style-Objekte `surfaceStyles`, `dividerStyles`, `cardStyles`, `pressSelectionStyles`, `pressSuccessStyles`, `pressInteractionStyles`, `sectionHeadingStyles` und `controlStyles`. Diese Namen dürfen nicht versehentlich über das Barrel exportiert werden.

## Abhängigkeiten und Überschneidungen

### Theme und Farben

`ui.tsx` verwendet Theme-Tokens aus `/Volumes/Programme/github/family_app/fam/src/components/theme/index.ts`. Dazu gehören `AccentKey`, `BUTTON_DEPTH`, `borderWidth`, `font`, `MIN_TOUCH_SIZE`, `radius`, `space` und `withAlpha`.

`useTheme()` kommt aus `/Volumes/Programme/github/family_app/fam/src/components/theme/ThemeProvider.tsx`. `Button`, `IconButton`, `Badge`, `Pill`, `CloseButton`, `TextField` und `SectionHeading` benötigen diese Laufzeitauflösung.

Die Farben in `providerColors` sind feste Provider-Identitätsfarben. Sie sind keine neue globale Fam-Palette. Sie dürfen beim Split nicht in `theme/index.ts` oder eine Feature-Datei wandern.

`product-information-contract.test.ts` prüft bei `/Volumes/Programme/github/family_app/fam/test/conventions/product-information-contract.test.ts:155`, dass `NUTRI_BADGE_COLORS` und `Open Food Facts` nicht in den globalen Ownern stehen. Nach dem Split muss die Prüfung auch `ui-buttons.tsx`, `ui-input.tsx` und `ui-display.tsx` abdecken.

`theme-owner-colors.test.ts` schützt die Palette vor Domain-Ownership. Der Split darf diesen Vertrag nicht umgehen. Neue UI-Module dürfen keine Domainpalette definieren.

### Typography und Input

`Txt` und `inputTextStyles` gehören nachweislich zu `txt.tsx`. `ui-input.tsx` darf `Txt` direkt aus `txt.tsx` importieren. Es darf nicht den Barrel importieren.

Der Bead nennt `TextInput` als Input-Kandidat. Der aktuelle Code exportiert `TextInput` nicht. `/Volumes/Programme/github/family_app/fam/src/constants/ui.tsx` importiert `TextInput` nur aus React Native und verwendet es intern in `TextField`. Eine Suche fand keinen Import von `TextInput` aus `@/constants/ui`. Deshalb darf der Split kein neues `TextInput`-API hinzufügen.

### Motion und Haptics

`PRESS_SPRING` zeigt direkt auf `motion.spring.press`. `Press` verwendet zusätzlich `motion.pressFeedback` und `motion.spring.buttonPop`. `Button` verwendet `motion.pressIn` und `PRESS_SPRING`.

`ui-buttons.tsx` darf nur `motion` importieren. Es darf keine Easing- oder Spring-Werte duplizieren. Der Motion-Owner-Test in `/Volumes/Programme/github/family_app/fam/test/conventions/motion-owner.test.ts` erkennt solche Duplikate.

`fireHaptic()` übersetzt `HapticKind` in `light`, `medium`, `heavy`, `selection` und `success`. Diese fünf Adapter kommen aus `/Volumes/Programme/github/family_app/fam/src/lib/platform/haptics.ts`. Die Übersetzung muss beim Split in `ui-buttons.tsx` identisch bleiben.

### Interaktive Abhängigkeiten

`Press` ist die zentrale native Interaktionsgrenze. `Pill`, `SegmentedControl`, `CloseButton` und die optionale `SectionHeading`-Action verwenden `Press`.

Darum ist `Pill` nicht als rein statisches Display-Primitive einzuordnen. Ein Display-Modul mit `Pill` müsste `ui-buttons.tsx` importieren. Das würde bei `Button` und `SectionHeading` schnell einen Zyklus erzeugen.

Die kleinste zyklusfreie Zuordnung ist:

- `ui-display.tsx`: `Row`, `Surface`, `Spacer`, `Divider`, `Card`, `Badge`, `moduleLockedOverlayStyles`, `onboardingStyles` und gemeinsame Flächenrezepte.
- `ui-buttons.tsx`: `Press`, `CloseButton`, `Button`, `IconButton`, `Pill`, `SegmentedControl`, `SectionHeading`, Button-Style-Rezepte, `PRESS_SPRING` und `providerColors`.
- `ui-input.tsx`: `TextField` und `TextFieldProps`.
- `ui.tsx`: nur öffentliche Reexports und Theme-/Typography-Reexports.

`ui-buttons.tsx` darf `Row` und gemeinsame Erfolg-Rezepte aus `ui-display.tsx` beziehen. `ui-input.tsx` darf gemeinsame Erfolg-Rezepte aus `ui-display.tsx` beziehen. `ui-display.tsx` darf nicht aus `ui-buttons.tsx` oder `ui-input.tsx` importieren.

## Dateipfadbasierten Konventionstests

Der Split ist ohne Testanpassungen nicht vollständig. Die aktuellen Gates enthalten absichtliche Pfadannahmen:

1. `/Volumes/Programme/github/family_app/fam/test/conventions/shared-touch-contract.test.ts:9` führt `src/constants/ui.tsx` in einer festen Prüfliste.
   - Ergänze `src/constants/ui-buttons.tsx`.
   - Prüfe weiterhin alle zentralen Press-Dateien auf dynamische Pressed-Styles.

2. `/Volumes/Programme/github/family_app/fam/test/conventions/shared-interaction-primitive-convention.test.ts:33` schließt nur `src/constants/ui.tsx` aus.
   - Eine Verschiebung von `Press` in `ui-buttons.tsx` würde den neuen Import von React Native `Pressable` als Verstoß melden.
   - Aktualisiere die Canonical-Owner-Ausnahme auf `src/constants/ui-buttons.tsx`.
   - Die Ausnahme muss weiterhin genau einen zentralen Pressable-Owner sichern.

3. `/Volumes/Programme/github/family_app/fam/test/conventions/section-heading-convention.test.ts:7` definiert `src/constants/ui.tsx` als Canonical Owner.
   - Bei der empfohlenen Zuordnung muss der Pfad auf `src/constants/ui-buttons.tsx` wechseln.
   - Die Retired-Module-Prüfung für `src/components/layout/section-heading.tsx` bleibt bestehen.

4. `/Volumes/Programme/github/family_app/fam/test/conventions/product-information-contract.test.ts:155` prüft bisher nur `ui.tsx` gegen Nutri-Score-Ownership.
   - Erweitere die Liste auf die drei neuen UI-Implementierungsmodule.
   - Dadurch bleibt der Domain-Owner-Vertrag auch nach dem Split wirksam.

5. `/Volumes/Programme/github/family_app/fam/test/conventions/shared-button-contract.test.ts` verbietet nur `src/components/ui/buttons` als veraltete Modulgrenze.
   - `src/constants/ui-buttons.tsx` ist davon nicht betroffen.
   - Die neue Datei darf keine zweite Styling-Runtime einführen.

6. `/Volumes/Programme/github/family_app/fam/test/conventions/shopping-list-batch-c-unistyles-convention.test.ts` verlangt für den Move-Modal weiterhin `from '@/constants/ui'`.
   - Dieser Import darf nicht auf ein internes Modul wechseln.

7. `/Volumes/Programme/github/family_app/fam/test/conventions/motion-owner.test.ts` prüft den exklusiven Motion-Owner.
   - Reexports und `motion`-Imports sind zulässig.
   - Duplizierte Durations, Easings oder Springs sind nicht zulässig.

8. `/Volumes/Programme/github/family_app/fam/src/constants/ui.test.tsx` importiert bei Zeile 79 aus `./ui`.
   - Dieser Import bleibt unverändert.
   - Die vorhandenen Jest-Mocks für ThemeProvider, Reanimated, Vector Icons und Haptics bleiben wirksam.
   - Die Tests decken Button, Press, Card, Surface, TextField, SegmentedControl, Pill, Badge, CloseButton, IconButton, SectionHeading und Txt ab.

## Entscheidungsfrage

Die offene Entscheidungsfrage lautet nicht, ob ein Barrel technisch möglich ist. Die offene Frage lautet, ob neue interne Dateien weiterhin als dieselbe gemeinsame UI-Quelle behandelt werden.

Das ist mit dem bestehenden Vertrag vereinbar, wenn die folgende Auslegung festgeschrieben wird:

> `src/constants/ui.tsx` ist der öffentliche UI-Entry-Point. `ui-buttons.tsx`, `ui-input.tsx` und `ui-display.tsx` sind interne Implementierungsdateien desselben UI-Owners. Feature-Code importiert ausschließlich das Barrel.

Ohne diese Auslegung wäre ein reiner Barrel-Split ein Owner-Verstoß. Dann müssten die semantischen Regeln in `ui.tsx` verbleiben. Das würde den praktischen Split stark begrenzen und die zyklischen Abhängigkeiten nicht lösen.

## Urteil

**Urteil: physischer Split zulässig, aber nur als kompatibler interner Split.**

Die öffentliche API ist groß und breit genutzt. Ein direkter Importwechsel wäre unnötig und riskant. Ein Barrel erhält die bestehenden Imports und reduziert den Änderungsradius.

Die Bead-Zuordnung muss fachlich angepasst werden:

- `Pill` gehört wegen seiner `Press`-Abhängigkeit zum Button-Modul.
- `SectionHeading` gehört wegen seiner optionalen `Press`-Action ebenfalls zum Button-Modul.
- `TextInput` ist kein bestehender öffentlicher Export.
- `Txt` und `inputTextStyles` bleiben im bestehenden Typography-Owner `txt.tsx`.
- `MIN_TOUCH_SIZE` bleibt im Theme-Owner.
- Providerfarben bleiben im UI-Owner.

Ein Split ohne Anpassung der Pfad-Gates wäre nicht vollständig. Ein Split ohne zyklusfreie interne Importregeln wäre nicht sicher.

## Kleinste Lösungsempfehlung

1. Teile die Implementierungen in `ui-buttons.tsx`, `ui-input.tsx` und `ui-display.tsx` auf.
2. Halte `ui.tsx` als öffentliche Barrel-Datei.
3. Re-exportiere jeden Namen aus der Matrix unverändert.
4. Lasse alle bestehenden Consumer bei `@/constants/ui`.
5. Ordne `Pill` und `SectionHeading` `ui-buttons.tsx` zu.
6. Ordne `Row`, `Surface`, `Spacer`, `Divider`, `Card` und `Badge` `ui-display.tsx` zu.
7. Ordne `TextField` und `TextFieldProps` `ui-input.tsx` zu.
8. Re-exportiere `Txt` und `inputTextStyles` weiterhin direkt aus `txt.tsx`.
9. Re-exportiere `MIN_TOUCH_SIZE` weiterhin aus `theme/index.ts`.
10. Belasse `PRESS_SPRING`, `providerColors` und Button-Style-Rezepte im Button-Teil.
11. Belasse `moduleLockedOverlayStyles` und `onboardingStyles` im gemeinsamen UI-Teil.
12. Aktualisiere die vier Pfad-Gates für Touch, Interaction, SectionHeading und Domain-Color-Ownership.
13. Ergänze keine Palette, keine Styling-Runtime und keine neue öffentliche `TextInput`-API.
14. Prüfe danach gezielt `ui.test.tsx`, die geänderten Convention-Tests und den Typecheck.

Diese Lösung verändert weder Rendering-Verhalten noch Themewerte. Sie verändert nur die interne Dateigrenze und die zugehörigen Prüfpfade.

## Überschneidungen und nicht erledigte Prüfungen

- Nicht geprüft wurden Builds.
- Nicht ausgeführt wurden Tests.
- Nicht ausgeführt wurde die vollständige Test-Suite.
- Nicht geändert wurden Quelle, Tests und Beads.
- Die Empfehlung setzt die bestehende Unistyles- und Theme-Architektur unverändert fort.
- Restrisiko: Ein späterer Split kann durch unbemerkte externe Tiefenimporte scheitern. Die aktuelle Repository-Suche fand keine solchen UI-Tiefenimporte.
