# App-Store- & Play-Store-Formulare: App Privacy & Data Safety

> Stand: 2026-12-03. Ausfüllfertige Referenz für **Apple App Privacy** (App Store Connect) und **Google Play Data Safety** (Play Console).
> Maßgebliche Quellen: [DATENSCHUTZ.md](DATENSCHUTZ.md), [app.json](../../app.json) (`NSPrivacyCollectedDataTypes`), [legal-urls.ts](../../src/lib/config/legal-urls.ts).

## 1. URLs für App Store Connect & Google Play Console

| Formularfeld | Aktueller Wert (vorläufige URL) | Hinweis |
| --- | --- | --- |
| Datenschutzerklärung (Privacy Policy URL) | `https://scrappy.tozzi-test.de/datenschutz` | Öffentlich ohne Login aufrufbar |
| Support-URL / Kontaktseite | `https://scrappy.tozzi-test.de/support` | Enthält auch Hinweise zur Kontolöschung |
| Marketing-URL / Website | `https://scrappy.tozzi-test.de` | Öffentliche Startseite |
| Nutzungsbedingungen / AGB | `https://scrappy.tozzi-test.de/agb` | Apple Standard-EULA oder Link auf eigene AGB |
| Kontolöschungs-URL (Google Play) | `https://scrappy.tozzi-test.de/support#konto` | Erklärt `Einstellungen -> Konto löschen` in der App |

*(Offen vor dem Live-Gang: echte Betreiberdaten im Impressum/Datenschutz hinterlegen und funktionierendes Support-Postfach bestätigen.)*

---

## 2. Apple App Store Connect: App Privacy (Datenschutzfragebogen)

Antwort auf Startfrage **"Do you or your third-party partners collect data from this app?"**: **Yes**.

### Einzutragende Datentypen (abgestimmt mit `app.json`)

| Kategorie -> Datentyp | Collected? | Linked to User's Identity? | Used for Tracking? | Zweck (Purposes) | Quelle im Code |
| --- | --- | --- | --- | --- | --- |
| **Contact Info -> Email Address** | Ja | Ja | Nein | App Functionality (Auth, Kontowiederherstellung, optionale Feature-Flags nach Opt-in) | Supabase Auth, PostHog (Opt-in) |
| **Health & Fitness -> Health / Fitness** | Ja | Ja | Nein | App Functionality (Kalorien-, Makro- und Gewichtstracking) | `food_entries`, `weight_entries`, `user_goals` |
| **Location -> Coarse Location** | Ja | Ja | Nein | App Functionality (Prospekte und Märkte in der Nähe) | `expo-location` |
| **Purchases -> Purchase History** | Ja | Ja | Nein | App Functionality (Plus-/AI-Abos, Restore Purchases) | RevenueCat |
| **Identifiers -> User ID** | Ja | Ja | Nein | App Functionality, Analytics (PostHog nur nach Opt-in) | Supabase Auth, RevenueCat, PostHog |
| **Identifiers -> Device ID** | Ja | Nein | **Ja** (bei ATT-Zustimmung) | Third-Party Advertising | Google AdMob (UMP + ATT) |
| **Usage Data -> Advertising Data** | Ja | Nein | **Ja** (bei ATT-Zustimmung) | Third-Party Advertising | Google AdMob |
| **Usage Data -> Product Interaction** | Ja (nach Opt-in) | Ja (nach Opt-in) | Nein | Analytics | PostHog (`Einstellungen -> Datenschutz`) |
| **Diagnostics -> Crash Data** | Ja | Nein | Nein | App Functionality (Stabilität; `sendDefaultPii: false`) | Sentry (`sentry.ts`) |
| **User Content -> Photos or Videos** | Ja (optional) | Ja | Nein | App Functionality (Rezeptbilder, Kassenbon-OCR) | Supabase Storage, KI-Rezeptimport |
| **User Content -> Other User Content** | Ja | Ja | Nein | App Functionality (Vorräte, Einkaufslisten, Rezepte, Assistant-Eingaben) | `households`, `fridge_items`, `recipes`, `ai-gateway` |

**Datenverkauf:** Nein.

**Tracking-Einstellung (`Used for Tracking`):** Ausschließlich **Device ID** und **Advertising Data** über Google AdMob (gesteuert durch UMP-Consent und iOS App Tracking Transparency).

---

## 3. Apple App Store Connect: App-Informationen & App Review Notes

- **Altersfreigabe:** In-App-Konten, Nutzerinhalte (Rezepte/Webseitenimport), Werbung (AdMob), Abonnements (`Plus` / AI-Credits). Keine Gewalt-, Glücksspiel- oder expliziten Inhalte.
- **Sign in with Apple (Guideline 4.8):** Natives Apple-Login mit 1:1 HIG Logo-Only-Button sowie vollständigem Token-Widerruf (`/auth/revoke`) in `delete-account` bei Kontolöschung (Guideline 5.1.1(v)).
- **Abonnements (Guideline 3.1.2):** Laufzeit, Preis, automatische Verlängerung, Kündigungsfrist und Links zu Datenschutz/AGB stehen sichtbar im Paywall- und Plus-Bereich.

### Kopiervorlage für "App Review Information -> Notes"

```text
Demo-Account: <echten Test-Account vor Einreichung hier eintragen>
Passwort: <Passwort hier eintragen>

Hinweise zur Prüfung:
1. Kontolöschung (Guideline 5.1.1(v)): Einstellungen -> Konto löschen entfernt Konto, private Daten, PostHog-Daten und widerruft Sign-in-with-Apple-Tokens serverseitig. Geteilte Haushaltslisten bleiben für verbleibende Mitglieder erhalten (sofern der Nutzer nicht letzter Admin mit anderen Mitgliedern ist).
2. Kamera / Mikrofon / Standort / Fotos: Alle Berechtigungen sind optional. Barcodes, Einkaufsartikel und Rezepte lassen sich auch manuell eingeben.
3. Werbung & Consent: Kostenlose Nutzung enthält AdMob mit vorgeschaltetem Google-UMP-Dialog und iOS ATT.
4. Abonnements: Automatisches Verlängerungshinweis, Restore Purchases, Manage Subscription sowie Links zu Datenschutz und Nutzungsbedingungen befinden sich im Plus-/Abo-Bereich.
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
- **App-Zugriff:** **Alle oder einige Funktionen sind eingeschränkt (Login erforderlich)** -> Dieselben Demo-Zugangsdaten wie in App Store Connect hinterlegen.
- **Berechtigungen (falls von Play Console abgefragt):**
  - `CAMERA`: Barcodescan von Produkten, QR-Haushaltsbeitritt, Beleg-/Rezeptfotos (optional).
  - `RECORD_AUDIO`: Optionale Spracheingabe für die Einkaufsliste; Roh-Audio wird nicht dauerhaft gespeichert.
  - `ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION`: Prospektsuche nach Standort/Postleitzahl (optional).
  - `POST_NOTIFICATIONS`: Lokale Ablauf-Erinnerungen (optional).

## 6. Offene Betreiber-Schritte vor Store-Einreichung

- [ ] Demo-Testnutzer in Supabase anlegen und Zugangsdaten in App Store Connect & Play Console eintragen
- [ ] Consent-Nachrichten und Anbieter im Google-AdMob-Dashboard prüfen
- [ ] Tabellen oben 1:1 in App Store Connect ("App Privacy") und Google Play Console ("Data Safety") übernehmen
- [ ] Echte Betreiberangaben (Name, Anschrift, Support-Mail) in `website/` einsetzen, sobald verfügbar
