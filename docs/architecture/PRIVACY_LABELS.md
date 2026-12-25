# App-Store- & Play-Store-Formulare: App Privacy & Data Safety

> Stand 22. Dezember 2026. Prüfe die Angaben vor der Einreichung mit den tatsächlich eingesetzten Diensten.
> Maßgebliche Quellen: [DATENSCHUTZ.md](DATENSCHUTZ.md), [app.json](../../app.json) (`NSPrivacyCollectedDataTypes`), [legal-urls.ts](../../src/lib/config/legal-urls.ts).

## 1. URLs für App Store Connect & Google Play Console

| Formularfeld | Aktueller Wert | Hinweis |
| --- | --- | --- |
| Datenschutzerklärung (Privacy Policy URL) | `https://scrappy.tozzi-test.de/datenschutz` | Öffentlich ohne Login aufrufbar |
| Support-URL / Kontaktseite | `https://scrappy.tozzi-test.de/support` | Enthält auch Hinweise zur Kontolöschung |
| Marketing-URL / Website | `https://scrappy.tozzi-test.de` | Öffentliche Startseite |
| Nutzungsbedingungen / AGB | `https://scrappy.tozzi-test.de/agb` | Apple Standard-EULA oder Link auf eigene AGB |
| Kontolöschungs-URL (Google Play) | `https://scrappy.tozzi-test.de/support#konto` | Erklärt `Einstellungen -> Konto löschen` in der App |

Cloudflare liefert die Betreiberangaben aus. Der Betreiber bestätigt den Eingang der Support-Testmail „Scrappy Supporttest EQT5“.

---

## 2. Apple App Store Connect: App Privacy (Datenschutzfragebogen)

Antwort auf Startfrage **"Do you or your third-party partners collect data from this app?"**: **Yes**.

### Veröffentlichte Angaben für die werbefreie Store-Version

Apple bestätigt 17 veröffentlichte Datentypen.
Die Angaben enthalten keine Werbedaten, Werbezwecke oder Tracking-Angaben.

| Kategorie -> Datentyp | Collected? | Linked to User's Identity? | Used for Tracking? | Zweck (Purposes) | Quelle im Code |
| --- | --- | --- | --- | --- | --- |
| **Contact Info -> Name** | Ja | Ja | Nein | App Functionality (Profil und Zuordnung im Haushalt) | Apple-Anmeldung mit Vor- und Nachname, Anzeigename, verwaltete Kinderprofile |
| **Contact Info -> Email Address** | Ja | Ja | Nein | App Functionality, Analytics | Supabase Auth, PostHog (optionale Feature-Flags) |
| **Health & Fitness -> Health** | Ja | Ja | Nein | App Functionality (Ernährung und Gewicht) | `food_entries`, `weight_entries`, `user_goals` |
| **Health & Fitness -> Fitness** | Ja | Ja | Nein | App Functionality (Training) | `supabase/schemas/19_workouts.sql` |
| **Location -> Coarse Location** | Ja | Ja | Nein | App Functionality, Analytics | Postleitzahl für Prospekte. Optionale IP-Ortung durch PostHog. |
| **Purchases -> Purchase History** | Ja | Ja | Nein | App Functionality, Analytics | [RevenueCat](https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy) |
| **Identifiers -> User ID** | Ja | Ja | Nein | App Functionality, Analytics (PostHog nur nach Opt-in) | Supabase Auth, RevenueCat, PostHog |
| **Identifiers -> Device ID** | Ja | Ja | Nein | App Functionality, Analytics | Gerätekennung und Kontozuordnung in App-/SDK-Diagnose. ASC-Entwurf geprüft. |
| **Usage Data -> Advertising Data** | Nein | Nein | Nein | Keine | Werbefunktionen im Store deaktiviert |
| **Usage Data -> Product Interaction** | Ja | Ja | Nein | App Functionality, Analytics | PostHog nach Zustimmung |
| **Usage Data -> Other Usage Data** | Ja | Ja | Nein | Analytics | PostHog nach Zustimmung |
| **Search History -> Search History** | Ja | Ja | Nein | App Functionality | iOS-Sentry-HTTP-Breadcrumbs können den URL-Parameter `q` der Produktsuche mit der aktiven User-ID an Diagnoseereignisse anhängen. |
| **Diagnostics -> Crash Data** | Ja | Ja | Nein | App Functionality, Analytics | Sentry-Fehler enthalten angemeldete User-ID. ASC-Veröffentlichung geprüft. |
| **Diagnostics -> Performance Data** | Ja | Ja | Nein | App Functionality, Analytics | Sentry |
| **Diagnostics -> Other Diagnostic Data** | Ja | Ja | Nein | App Functionality, Analytics | Sentry-Warnungen und Diagnose-Breadcrumbs enthalten angemeldete User-ID. ASC-Veröffentlichung geprüft. |
| **User Content -> Customer Support** | Ja | Ja | Nein | App Functionality | [Feedback-Tickets](../../supabase/schemas/24_feedback.sql) |
| **User Content -> Photos or Videos** | Ja (optional) | Ja | Nein | App Functionality (Rezeptbilder, Kassenbon-OCR) | Supabase Storage, KI-Rezeptimport |
| **User Content -> Other User Content** | Ja | Ja | Nein | App Functionality (Vorräte, Einkaufslisten, Rezepte, Assistant-Eingaben und KI-Einwilligungsstatus) | `households`, `fridge_items`, `recipes`, `ai-gateway`, `ai_consents` |

**Datenverkauf:** Nein.

Die Tabelle beschreibt die veröffentlichten Apple-Angaben. Sie ersetzt keine Messung der produktiven Datenflüsse.
Vergleiche vor der Veröffentlichung das kombinierte Manifest mit dem tatsächlichen Netzwerkverkehr.
Das [Google-SDK](https://developers.google.com/admob/ios/privacy/data-disclosure) bleibt eingebunden. Die App startet es im Store nicht.

Apple zeigt Crash Data, Performance Data, Other Diagnostic Data und Device ID als mit der
Nutzeridentität verknüpft. Der App-Code fügt angemeldete User-IDs in Sentry-Fehler, Warnungen
und Diagnose-Breadcrumbs ein. Sentry übernimmt Breadcrumbs in Events. Die App sendet
Produkt-Suchbegriffe direkt an Open Food Facts. Supabase und die eigentlichen PostHog-Suchereignisse
erhalten den Suchtext nicht. Das iOS-Sentry-SDK führt jedoch automatisch HTTP-Breadcrumbs. Seine
lokale Implementierung schreibt die rohe URL-Abfrage in `http.query`. Die App konfiguriert keinen
Filter dafür. Ein späteres Fehlerereignis kann den Suchbegriff zusammen mit der aktiven User-ID an
Sentry übertragen. Apple definiert Search History als Suchvorgänge in der App. Apple zeigt den
Datentyp als App Functionality, verknüpft, ohne Tracking. OFF-Aufbewahrungsfristen
für Suchanfragen sind öffentlich nicht belastbar belegt.

---

### KI und Tracking prüfen

- Die optionale Einwilligung gehört zum angemeldeten Konto. Sie gilt für den Assistenten und KI-Rezeptimporte.
- `public.ai_consents` speichert die letzte Zustimmung mit Version und Zeitpunkten für Zustimmung und Widerruf.
- Gateway 143 prüft die Einwilligung vor externen KI-Aufrufen. Die Produktion sperrt den internen Modelltest.
- Das App-Manifest enthält keine Tracking-Domains. Die Produktionskonfiguration enthält keinen Text für eine Tracking-Abfrage.
- Prüfe auf dem Gerät, ob Übertragungen an Anzeigenserver ausbleiben.
- Prüfe vor dem Start die Speicherfristen und den Datenschutz aller beteiligten Anbieter.

### Technische Prüfung vom 22. Dezember 2026

- EAS deaktiviert Werbung in allen drei Umgebungen. `EXPO_PUBLIC_DEV_TOOLS` ist in Produktion eindeutig ausgeschaltet.
- [Die App](../../src/lib/config/env.ts) erlaubt Werbetests nur im Entwicklungsmodus.
- [AdMob](../../src/features/ads/ads-service.ts) und [Werbeeinwilligungen](../../src/features/ads/ads-consent.ts) bleiben im Store inaktiv.
- PostHog startet mit `defaultOptIn: false`. Die App aktiviert die Analyse nach Zustimmung. Sitzungsaufnahmen sind aus.
- [PostHog](https://posthog.com/docs/libraries/react-native) erlaubt standardmäßig die ungefähre Ortung per IP-Adresse. Die App deaktiviert diese Option nicht.
- Das belegt keine Übertragung der eingegebenen Postleitzahl an PostHog.
- Aptabase ist standardmäßig aus. Sentry deaktiviert die automatische Übermittlung personenbezogener Standarddaten.
- Prüfe auf einem iPhone beim Erststart, bei Zustimmung, Ablehnung und Widerruf die tatsächlichen Netzwerkziele und Kennungen.
- Vergleiche die Gerätebefunde mit Manifest, Website und Apples Formular.

### Abgleich vom 22. Dezember 2026

Die Produktionskonfiguration enthält die Schlüssel für RevenueCat, PostHog und Sentry. Sie deaktiviert Werbung.
Der Simulatorlauf verwendete lokale Daten und deaktivierte Werbung und Analyse.

| Bereich | Geprüftes Verhalten | Grenze der Prüfung |
| --- | --- | --- |
| [Werbung](../../src/features/ads/ads-consent.ts) | Tests bestätigen die Sperre von Einwilligungsdialogen und SDK-Start. | Im Simulator keine Tracking-Abfrage beobachtet. |
| [Analyse](../../src/features/app-shell/posthog-identity-sync.tsx) | Nach Zustimmung erhält PostHog die Konto-ID und die E-Mail-Adresse für Funktionsfreigaben. Aptabase bleibt standardmäßig deaktiviert. | Ein hinterlegter Schlüssel allein belegt keine Übertragung. |
| [Fehlerdiagnose](../../src/lib/observability/providers/sentry.ts) | Sentry deaktiviert Sitzungsaufnahmen und automatische personenbezogene Standarddaten. Die Produktionskonfiguration erfasst 20 Prozent der Leistungsmessungen. | Prüfe tatsächliche Fehlerinhalte im Zielsystem. |
| [Standort](../../src/features/brochures/hooks/use-brochure-postal-code.ts) | Die App ermittelt optional eine Postleitzahl aus Koordinaten oder akzeptiert eine manuelle Eingabe. | Die Website nennt die manuelle Eingabe, lokale Speicherung und Übertragung an den Server. |
| [KI](../../src/features/ai-consent/ai-consent.ts) | Zwei getrennte lokale Sitzungen bestätigten den Widerruf. Die Kontolöschung entfernte den Einwilligungsdatensatz. | Kein externer Modellaufruf mit persönlichen Daten. |
| [Datenexport](../../src/features/settings/data-export.ts) | Tests prüfen den Export der Einwilligung einschließlich Widerruf. | Ein vollständiger Export der Store-Version steht aus. |

Die [Datenschutzerklärung](https://scrappy.tozzi-test.de/datenschutz#ki) enthält den KI-Abschnitt und die geprüften Anbieter.
### Geräteabgleich vom 22. Dezember 2026

- Das verbundene iPhone zeigte in Version 0.0.6 (151) noch den bisherigen Hinweis auf AdMob.
- Der KI-Direktlink zeigte dort Plus. Die installierte Version enthält die späteren Korrekturen nicht.
- Im iPhone-12-mini-Simulator öffnete der aktuelle JavaScript-Stand Datenschutz, Plus und KI getrennt.
- Die KI-Einwilligung war verfügbar. PostHog war deaktiviert. Es erschien weder eine Werbeoption noch eine Tracking-Abfrage.
- Die iOS-Netzwerkprotokolle der App zeigten beim Test lokale Verbindungen und RevenueCat. Keine der geprüften Werbedomänen erschien.
- Der Test nutzte lokale Supabase-Daten und keine Schlüssel für Sentry oder PostHog. Die Protokolle erfassen nicht jeden Zielhost.
- Die installierte Simulator-App 0.0.6 (1) enthält 35 Datenschutzmanifeste. App und Google-Werbebibliothek deklarieren noch Tracking für die Gerätekennung.
- Das App-Manifest dieser Installation nennt außerdem Werbedaten. Die [aktuelle Konfiguration](../../app.json) entfernt beide Tracking-Angaben.
- Die Angaben einer Bibliothek allein belegen keine Übertragung. Prüfe das kombinierte Manifest und die Verbindungen der endgültigen Store-Version.

## 3. Apple App Store Connect: App-Informationen & App Review Notes

- Apple berechnete 13+. Die [Nutzungsbedingungen](../../website/agb.html) erlauben die Registrierung ab 16 Jahren. Der Store-Entwurf nutzt 16+.
- **Sign in with Apple (Guideline 4.8):** Natives Apple-Login mit 1:1 HIG Logo-Only-Button sowie vollständigem Token-Widerruf (`/auth/revoke`) in `delete-account` bei Kontolöschung (Guideline 5.1.1(v)).
- **Abonnements (Guideline 3.1.2):** Laufzeit, Preis, automatische Verlängerung, Kündigungsfrist und Links zu Datenschutz/AGB stehen sichtbar im Paywall- und Plus-Bereich.

### Prüfhinweise für Apple

Das Prüfkonto nutzt einen eigenen Haushalt mit drei Einkaufsartikeln und zwei Vorräten. Die Anmeldung mit E-Mail und Passwort funktioniert.

- Übertrage die Zugangsdaten ausschließlich in die Anmeldefelder von App Store Connect. Keine Zugangsdaten in Freitext, Tickets oder Git.
- Das Konto hat kein kostenpflichtiges Abo und keine vorab erteilte KI-Einwilligung.
- Prüfe vor dem Einreichen den Zugang zu den Abos über Apples Testkäufe und den vollständigen Ablauf im Store-Build.
- Teste die Kontolöschung mit einem separaten Wegwerfkonto. Das Prüfkonto muss während der Prüfung erreichbar bleiben.
- Prüfe die Anleitung im endgültigen Store-Build. Das Prüfkonto hat anfangs weder ein Abo noch eine KI-Einwilligung.

```text
Sign in with the email address and password in the sign-in fields. No email code is required.
The sample household “Scrappy Demo” contains three shopping items and two pantry items. Onboarding is complete.

Open the shopping list to check off an item. Open the inventory to view quantities and expiration dates.
You can enter items manually without camera or location access.

Testing Scrappy Plus and Scrappy AI

Both subscriptions are available exclusively on the German App Store storefront. Please use the German storefront for sandbox purchases.
The demo account initially has no active subscriptions. Plus and AI are independent subscriptions.

Scrappy Plus
1. Open Settings > Plus & AI.
2. Select Plus and purchase a monthly or annual subscription in the sandbox.
3. Open a recipe and select Start cooking mode.

Scrappy AI
1. Open Settings > Plus & AI.
2. Select AI and purchase a monthly or annual subscription in the sandbox.
3. Open Settings > Privacy and enable AI processing.
4. Open Assistant and ask for a recipe suggestion.

AI processing is off initially. Enabling it allows the assistant and AI recipe imports to use Groq.
You can withdraw consent in Settings > Privacy. The privacy link opens the AI section directly.
Consent does not purchase a subscription.

Open Settings > Plus & AI to restore purchases or manage a subscription.
Settings > Export creates a JSON file. Settings > Delete account starts permanent account deletion.
```

---

## 4. Google Play Console: Data Safety (Datensicherheit)

### Allgemeine Fragen (Overview & Security)

1. **Erhebt oder teilt Ihre App erforderliche Nutzerdaten?** -> **Ja**
2. **Werden alle von der App erhobenen Nutzerdaten bei der Übertragung verschlüsselt?** -> **Ja** (TLS/HTTPS)
3. **Können Nutzer die Löschung ihres Kontos und ihrer Daten anfordern?** -> **Ja**
   - In-App-Löschweg: `Einstellungen -> Konto löschen`
   - Web-Link zur Kontolöschung: `https://scrappy.tozzi-test.de/support#konto`
4. **Haben Sie eine externe Sicherheitsprüfung (MASA) abgeschlossen?** -> **Nein** (sofern nicht durchgeführt)

### Einzutragende Datentypen in Google Play Data Safety

| Kategorie -> Datentyp | Erhoben (Collected)? | Geteilt (Shared with Third Parties)? | Verpflichtend / Optional (User Choice)? | Zwecke |
| --- | --- | --- | --- | --- |
| **Personenbezogene Daten -> E-Mail-Adresse** | Ja | Ja (PostHog nur nach Opt-in für Feature-Flags) | Erforderlich für Konto-Login | App-Funktion, Kontoverwaltung |
| **Personenbezogene Daten -> Nutzer-IDs** | Ja | Ja (RevenueCat; PostHog nach Opt-in) | Erforderlich | App-Funktion, Kontoverwaltung, Analyse (Opt-in) |
| **Gesundheit und Fitness -> Fitness- / Ernährungsdaten** | Ja | Nein (nur eigene KI-Assistent-Anfragen auf Aktion) | Optional | App-Funktion, Personalisierung |
| **Finanzinformationen -> Kaufverlauf** | Ja | Ja (RevenueCat zur Abo-Validierung) | Optional (nur bei Käufen) | App-Funktion, Betrugsprävention |
| **Standort -> Ungefährer Standort** | Ja | Nein | Optional | App-Funktion (Prospekte in der Nähe) |
| **Fotos und Videos -> Fotos** | Ja | Ja (KI-OCR bei Scan/Import) | Optional | App-Funktion |
| **App-Aktivitäten -> App-Interaktionen** | Ja | Ja (PostHog nach Opt-in) | Optional (Steuerung unter Datenschutz) | Analyse |
| **App-Infos und Leistung -> Absturzprotokolle** | Ja | Ja (Sentry, `sendDefaultPii: false`) | Erforderlich (Stabilität) | Analyse / Fehlerdiagnose |
| **Geräte- oder andere IDs** | Ja | Prüfung am Gerät offen | Abhängig vom Dienst | App-Funktion und Analyse |

---

## 5. Google Play Console: App-Inhalte & Berechtigungen

- **Datenschutzerklärung:** `https://scrappy.tozzi-test.de/datenschutz`
- **Werbung:** Im Store deaktiviert.
- **App-Zugriff:** **Alle oder einige Funktionen sind eingeschränkt (Login erforderlich)** -> Für Google Play einen getrennten Testzugang verwenden.
- **Berechtigungen (falls von Play Console abgefragt):**
  - `CAMERA`: Barcodescan von Produkten, QR-Haushaltsbeitritt, Beleg-/Rezeptfotos (optional).
  - `RECORD_AUDIO`: Optionale Spracheingabe für die Einkaufsliste; Roh-Audio wird nicht dauerhaft gespeichert.
  - `ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION`: Prospektsuche nach Standort/Postleitzahl (optional).
  - `POST_NOTIFICATIONS`: Lokale Ablauf-Erinnerungen (optional).

## 6. Offene Betreiber-Schritte vor Store-Einreichung

- [x] Apple-Prüfkonto in Supabase einrichten und Anmeldung prüfen
- [x] Zugangsdaten ausschließlich in den Anmeldefeldern für die App-Prüfung hinterlegen
- [ ] Geräteprüfung mit dem endgültigen Stand abschließen
- [ ] Vor einer späteren Aktivierung die Einwilligungen und Anbieter im Google-AdMob-Dashboard prüfen
- [ ] Gespeicherte Datenschutzangaben mit den produktiven Datenflüssen abgleichen und anschließend veröffentlichen
- [x] Betreiberangaben als Cloudflare-Variablen hinterlegen und die öffentliche Ausgabe prüfen
