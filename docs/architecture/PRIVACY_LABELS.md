# App-Store- & Play-Store-Formulare: App Privacy & Data Safety

> Stand 22. Dezember 2026. Prüfe die Angaben vor der Einreichung mit den tatsächlich eingesetzten Diensten.
> Maßgebliche Quellen: [DATENSCHUTZ.md](DATENSCHUTZ.md), [app.json](../../app.json) (`NSPrivacyCollectedDataTypes`), [legal-urls.ts](../../src/lib/config/legal-urls.ts).

## 1. URLs für App Store Connect & Google Play Console

| Formularfeld | Aktueller Wert (vorläufige URL) | Hinweis |
| --- | --- | --- |
| Datenschutzerklärung (Privacy Policy URL) | `https://scrappy.tozzi-test.de/datenschutz` | Öffentlich ohne Login aufrufbar |
| Support-URL / Kontaktseite | `https://scrappy.tozzi-test.de/support` | Enthält auch Hinweise zur Kontolöschung |
| Marketing-URL / Website | `https://scrappy.tozzi-test.de` | Öffentliche Startseite |
| Nutzungsbedingungen / AGB | `https://scrappy.tozzi-test.de/agb` | Apple Standard-EULA oder Link auf eigene AGB |
| Kontolöschungs-URL (Google Play) | `https://scrappy.tozzi-test.de/support#konto` | Erklärt `Einstellungen -> Konto löschen` in der App |

Cloudflare liefert die Betreiberangaben aus. Der Empfang im Support-Postfach bleibt ungeprüft.

---

## 2. Apple App Store Connect: App Privacy (Datenschutzfragebogen)

Antwort auf Startfrage **"Do you or your third-party partners collect data from this app?"**: **Yes**.

### Gespeicherter Entwurf in App Store Connect

Apple zeigt 17 ausgefüllte Datentypen. Die Veröffentlichung steht aus.
Der Entwurf berücksichtigt zusätzlich die Datenschutzmanifeste der installierten iOS-Bibliotheken und die Supportfunktion.

| Kategorie -> Datentyp | Collected? | Linked to User's Identity? | Used for Tracking? | Zweck (Purposes) | Quelle im Code |
| --- | --- | --- | --- | --- | --- |
| **Contact Info -> Name** | Ja | Ja | Nein | App Functionality (Profil und Zuordnung im Haushalt) | Apple-Anmeldung mit Vor- und Nachname, Anzeigename, verwaltete Kinderprofile |
| **Contact Info -> Email Address** | Ja | Ja | Nein | App Functionality, Analytics | Supabase Auth, PostHog (optionale Feature-Flags) |
| **Health & Fitness -> Health** | Ja | Ja | Nein | App Functionality (Ernährung und Gewicht) | `food_entries`, `weight_entries`, `user_goals` |
| **Health & Fitness -> Fitness** | Ja | Ja | Nein | App Functionality (Training) | `supabase/schemas/19_workouts.sql` |
| **Location -> Coarse Location** | Ja | Ja | Nein | App Functionality, Analytics, Third-Party Advertising | `expo-location`, Google Mobile Ads |
| **Purchases -> Purchase History** | Ja | Ja | Nein | App Functionality, Analytics | [RevenueCat](https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy) |
| **Identifiers -> User ID** | Ja | Ja | Nein | App Functionality, Analytics (PostHog nur nach Opt-in) | Supabase Auth, RevenueCat, PostHog |
| **Identifiers -> Device ID** | Ja | Ja | **Ja** (bei ATT-Zustimmung) | Third-Party Advertising, Analytics | Google AdMob |
| **Usage Data -> Advertising Data** | Ja | Ja | **Ja** (bei ATT-Zustimmung) | Third-Party Advertising, Analytics | Google AdMob, RevenueCat |
| **Usage Data -> Product Interaction** | Ja | Ja | Nein | App Functionality, Analytics, Third-Party Advertising | PostHog nach Zustimmung, Google Mobile Ads und UMP |
| **Usage Data -> Other Usage Data** | Ja | Ja | Nein | Analytics | PostHog nach Zustimmung |
| **Diagnostics -> Crash Data** | Ja | Nein | Nein | App Functionality, Analytics | Sentry, Google Mobile Ads |
| **Diagnostics -> Performance Data** | Ja | Ja | Nein | App Functionality, Analytics, Third-Party Advertising | Sentry und [Google](https://developers.google.com/admob/ios/privacy/data-disclosure) |
| **Diagnostics -> Other Diagnostic Data** | Ja | Nein | Nein | App Functionality, Analytics, Third-Party Advertising | Sentry, Google Mobile Ads |
| **User Content -> Customer Support** | Ja | Ja | Nein | App Functionality | [Feedback-Tickets](../../supabase/schemas/24_feedback.sql) |
| **User Content -> Photos or Videos** | Ja (optional) | Ja | Nein | App Functionality (Rezeptbilder, Kassenbon-OCR) | Supabase Storage, KI-Rezeptimport |
| **User Content -> Other User Content** | Ja | Ja | Nein | App Functionality (Vorräte, Einkaufslisten, Rezepte, Assistant-Eingaben und KI-Einwilligungsstatus) | `households`, `fridge_items`, `recipes`, `ai-gateway`, `ai_consents` |

**Datenverkauf:** Nein.

Die Tabelle beschreibt den Entwurf. Sie ersetzt keine Messung der produktiven Datenflüsse.
Googles Dokumentation nennt nutzerbezogene Leistungsdaten. Das lokale Google-Manifest markiert diese als nicht verknüpft.
Der Entwurf berücksichtigt den möglichen Personenbezug. Prüfe ihn vor der Veröffentlichung mit der aktiven Anzeigenkonfiguration.
Prüfe auch den Personenbezug von Gerätekennung und Werbedaten gegenüber dem App-Manifest.

---

### KI und Tracking prüfen

- Die optionale Einwilligung gehört zum angemeldeten Konto. Sie gilt für den Assistenten und KI-Rezeptimporte.
- `public.ai_consents` speichert die letzte Zustimmung mit Version und Zeitpunkten für Zustimmung und Widerruf.
- Gateway 140 prüft die Einwilligung vor externen KI-Aufrufen. Die Produktion sperrt den internen Modelltest.
- Das Manifest nennt die Google-Anzeigenserver `googleads.g.doubleclick.net` und `pubads.g.doubleclick.net`.
- Prüfe die tatsächlichen Ziele und das Anzeigenverhalten mit und ohne Tracking-Erlaubnis am Release-Kandidaten.
- Prüfe vor dem Start die Speicherfristen und den Datenschutz aller beteiligten Anbieter.

### Technische Prüfung vom 21. Dezember 2026

- Die Produktionsumgebung aktiviert Werbung. Sie deaktiviert erzwungenes Onboarding, Premium-Zugriff und Debug-Logs.
- EAS liefert für `EXPO_PUBLIC_DEV_TOOLS` beide Wahrheitswerte. Der App-Code verlangt zusätzlich `__DEV__`. Bereinige den Widerspruch vor dem Release.
- [AdMob](../../src/features/ads/ads-service.ts) wartet vor der Initialisierung auf Googles Freigabe für Anzeigenanfragen.
- [Die Einwilligungslogik](../../src/features/ads/ads-consent.ts) nutzt bei Netzwerkfehlern die letzte bekannte Freigabe.
- Bei unbestimmtem iOS-Status fragt die App nach Tracking, sofern die Prüfung zu Zweck 1 dies zulässt.
- Eine Anzeigenfreigabe erlaubt allein kein Tracking. Bei Ablehnung können weiterhin Anzeigen erscheinen.
- Einnahmen pro Anzeigenaufruf gehen bei konfiguriertem RevenueCat mit Werbeplatz, Kennung, Betrag und Währung an RevenueCat.
- [Google](https://developers.google.com/admob/ios/privacy/data-disclosure) nennt auch ungefähren Standort, Interaktionen und Diagnosedaten. Prüfe Zwecke und Personenbezug dieser Kategorien.
- PostHog startet mit `defaultOptIn: false`. Die App aktiviert die Analyse nach Zustimmung. Sitzungsaufnahmen sind aus.
- Aptabase ist standardmäßig aus. Sentry deaktiviert die automatische Übermittlung personenbezogener Standarddaten.
- Prüfe auf einem iPhone beim Erststart, bei Zustimmung, Ablehnung und Widerruf die tatsächlichen Netzwerkziele und Kennungen.
- Prüfe die AdMob-Konsole und vergleiche die Befunde mit Manifest, Website und Apples Formular. Die Simulatorgalerie nutzt keine Werbung.

### Abgleich vom 22. Dezember 2026

Die Produktionskonfiguration enthält die Schlüssel für RevenueCat, PostHog und Sentry. Sie aktiviert Werbung.
Der Simulatorlauf verwendete lokale Daten und deaktivierte Werbung und Analyse.

| Bereich | Geprüftes Verhalten | Grenze der Prüfung |
| --- | --- | --- |
| [Werbung](../../src/features/ads/ads-consent.ts) | Google prüft die Anzeigenfreigabe. Unter iOS berücksichtigt die App die Einwilligung vor der Tracking-Abfrage. | Ein positiver Google-Status ersetzt keine Tracking-Erlaubnis. Prüfe Geräteverkehr und Google-Konfiguration separat. |
| [Analyse](../../src/features/app-shell/posthog-identity-sync.tsx) | Nach Zustimmung erhält PostHog die Konto-ID und die E-Mail-Adresse für Funktionsfreigaben. Aptabase bleibt standardmäßig deaktiviert. | Ein hinterlegter Schlüssel allein belegt keine Übertragung. |
| [Fehlerdiagnose](../../src/lib/observability/providers/sentry.ts) | Sentry deaktiviert Sitzungsaufnahmen und automatische personenbezogene Standarddaten. Die Produktionskonfiguration erfasst 20 Prozent der Leistungsmessungen. | Prüfe tatsächliche Fehlerinhalte im Zielsystem. |
| [Standort](../../src/features/brochures/hooks/use-brochure-postal-code.ts) | Die App ermittelt optional eine Postleitzahl aus Koordinaten oder akzeptiert eine manuelle Eingabe. | Die Website nennt den ungefähren Standort. Sie nennt die manuelle Postleitzahl nicht ausdrücklich. |
| [KI](../../src/features/ai-consent/ai-consent.ts) | Zwei getrennte lokale Sitzungen bestätigten den Widerruf. Die Kontolöschung entfernte den Einwilligungsdatensatz. | Kein externer Modellaufruf mit persönlichen Daten. |
| [Datenexport](../../src/features/settings/data-export.ts) | Tests prüfen den Export der Einwilligung einschließlich Widerruf. | Ein vollständiger Export der Store-Version steht aus. |

Die [Datenschutzerklärung](https://scrappy.tozzi-test.de/datenschutz#ki) enthält den KI-Abschnitt und die geprüften Anbieter.
Die 17 Angaben bei Apple bleiben im Entwurf. Die abschließende Geräteprüfung und Freigabe stehen aus.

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

In Settings > Privacy, AI features are off for this account initially.
Enable them to allow the assistant and AI recipe imports to use OpenRouter or Groq.
You can withdraw consent on the same screen. The privacy link opens the AI section directly.
Consent does not purchase a subscription.

Open Plus & AI to review subscription options, restore purchases or manage a subscription.
The free tier includes ads. Tracking permission is optional.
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
| **App-Aktivitäten -> App-Interaktionen** | Ja | Ja (PostHog nach Opt-in; AdMob für Anzeigen) | Optional (Steuerung unter Datenschutz) | Analyse, Werbung |
| **App-Infos und Leistung -> Absturzprotokolle** | Ja | Ja (Sentry, `sendDefaultPii: false`) | Erforderlich (Stabilität) | Analyse / Fehlerdiagnose |
| **Geräte- oder andere IDs** | Ja | Ja (Google AdMob) | Optional (über UMP-Consent) | Werbung oder Marketing |

---

## 5. Google Play Console: App-Inhalte & Berechtigungen

- **Datenschutzerklärung:** `https://scrappy.tozzi-test.de/datenschutz`
- **Werbung:** **Ja, meine App enthält Werbung** (Google AdMob in der kostenlosen Version).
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
- [ ] Consent-Nachrichten und Anbieter im Google-AdMob-Dashboard prüfen
- [ ] Gespeicherte Datenschutzangaben mit den produktiven Datenflüssen abgleichen und anschließend veröffentlichen
- [x] Betreiberangaben als Cloudflare-Variablen hinterlegen und die öffentliche Ausgabe prüfen
