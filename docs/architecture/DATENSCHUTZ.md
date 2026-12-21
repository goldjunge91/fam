# Datenschutzerklärung

> Stand 21. Dezember 2026. Diese Erklärung beschreibt die Datenverarbeitung der App.
> Sie ist die Quelle für die
> App-Store-Privacy-Labels ([#99](https://github.com/goldjunge91/fam/issues/99))
> und ersetzt die frühere, technisch nicht haltbare Zusage einer
> Ende-zu-Ende-Verschlüsselung (siehe [`docs/features/VISION.md`](../features/VISION.md), Korrekturtabelle).

## Verantwortlicher

Der Betreiber der App (siehe App-Store-Eintrag / Impressum).

## Wie deine Daten geschützt werden

Es gibt **keine Ende-zu-Ende-Verschlüsselung**. Der Server (Supabase/Postgres)
muss Daten lesen können, um sie nach Haushalt zu filtern, Kalorien- und
Gewichtsauswertungen zu berechnen und Änderungen in Echtzeit an andere Geräte
zu verteilen — das ist mit echter E2EE nicht vereinbar. Stattdessen:

- **Transportverschlüsselung (TLS)** für jede Verbindung zwischen App und
  Server.
- **Verschlüsselung at rest** auf Datenbankebene (Supabase/Postgres-Standard).
- **Zugriffstrennung über Row Level Security (RLS):** Jede Tabelle mit
  persönlichen Gesundheitsdaten (Kalorien-Tagebuch, Gewicht, Ziele, Profil)
  ist serverseitig so eingeschränkt, dass nur der jeweilige Account selbst
  darauf zugreifen kann — auch ein Administrator des gemeinsamen Haushalts
  sieht diese Daten nicht.
- **Zugriffstokens** liegen auf dem Gerät ausschließlich im
  Keychain (iOS) bzw. Keystore (Android) über `expo-secure-store`, nicht im
  Klartext-Storage.

## Welche Daten verarbeitet werden

| Kategorie | Beispiele | Zweck | Geteilt mit Haushalt? |
|---|---|---|---|
| Konto | E-Mail-Adresse, Passwort-Hash (verwaltet von Supabase Auth) | Anmeldung, Kontosicherheit; E-Mail zusätzlich zur nutzerbezogenen Feature-Freigabe an PostHog nach Einwilligung | Nein |
| Profil | Anzeigename, gegebenenfalls Vor- und Nachname aus der Apple-Anmeldung, Avatar, Geburtsdatum, biologisches Geschlecht, Größe, Aktivitätslevel | Profilanzeige und Kalorienberechnung | Nur Anzeigename und Avatar |
| KI-Einwilligung | Version, Zeitpunkt der letzten Zustimmung und gegebenenfalls des Widerrufs | Freigabe externer KI-Anfragen pro Konto | Nein |
| Gesundheits-/Ernährungsdaten | Ernährungstagebuch-Einträge, Gewichtsverlauf, Kalorien-/Makroziele | Kern-Feature Kalorien- und Gewichts-Tracking | Nein — technisch über RLS getrennt |
| Kinderprofile | Name, Geburtsdatum eines Kindes, angelegt und verwaltet durch ein Elternteil | Mahlzeiten einem Kind zuordnen können | Innerhalb des Haushalts sichtbar (kein eigener Account, keine Anmeldedaten) |
| Haushaltsdaten | Haushaltsname, Mitgliederliste, Rollen (Admin/Mitglied) | Gemeinsame Verwaltung von Kühlschrank und Einkaufsliste | Ja — mit allen Mitgliedern des jeweiligen Haushalts |
| Kühlschrank-/Einkaufslisten-Daten | Produktname, Menge, Mindesthaltbarkeitsdatum, Lagerort | Gemeinsamer Bestand, Ablauf-Erinnerungen | Ja — mit dem Haushalt |
| Produktdaten | Barcode, Name, Nährwerte pro 100 g | Produktsuche und -anzeige | Nein (öffentliche Produktdatenbank, siehe unten) |
| Geräte-/Diagnosedaten | Push-Token für lokale Erinnerungen, Sync-Zeitstempel | Ablauf-Benachrichtigungen, Offline-Synchronisation | Nein |
| Nutzungs-/Diagnosedaten | App-/Produktinteraktionen, technische Geräte- und Build-Informationen, Fehler- und Absturzberichte | Produktverbesserung, Feature-Flags, Fehlerdiagnose und Stabilität | Nein — an Drittanbieter-SDKs übermittelt |
| Werbe- und Kaufdaten | Werbe-/Gerätekennungen nach Einwilligung, Impressionen, Kauf- und Abo-Status | Werbung in der kostenlosen Version, Premium-Funktionen und Abrechnung | Nein |

## Drittdienste

- **Open Food Facts** (openfoodfacts.org): Bei der Produktsuche und beim
  Barcode-Scan wird der gescannte Barcode bzw. Suchbegriff an die öffentliche
  Open-Food-Facts-API gesendet, um Produktname und Nährwerte zu laden. Es
  werden dabei keine Konto- oder Gesundheitsdaten an Open Food Facts
  übertragen — nur der Barcode/Suchbegriff selbst. Die Nutzungsbedingungen von
  Open Food Facts gelten für diese Anfragen.
- **Supabase** (supabase.com): Hostet Datenbank, Authentifizierung und
  Realtime-Synchronisation. Alle unter „Welche Daten verarbeitet werden"
  genannten Kategorien liegen dort.
- **Google AdMob** (Google): Liefert Werbung in der kostenlosen Version.
  Google kann abhängig von Region, Consent und iOS-ATT-Auswahl personalisierte,
  nicht personalisierte oder eingeschränkte Werbung ausliefern. Die App holt
  den Google-UMP-Consent vor der AdMob-Initialisierung ein und fragt auf iOS
  die App-Tracking-Erlaubnis ab, bevor personalisierte Werbung möglich ist.
- **RevenueCat** (revenuecat.com): Verarbeitet den Kauf- und Abo-Status für
  Premium-Funktionen. Ad-Impression-Umsätze können zur Abo- und
  Monetarisierungsanalyse an RevenueCat übermittelt werden. Die App sendet
  keine Konto-E-Mail an RevenueCat. Für die serverseitige Haushaltszuordnung
  wird ein `household_id`-Subscriber-Attribut verwendet;
  eine RevenueCat-PostHog-Integration darf dieses Attribut nicht weitergeben.
- **Sentry** (sentry.io): Empfängt Fehler-, Absturz- und technische
  Diagnosedaten zur Stabilitätsanalyse mit deaktivierter Standard-PII-Erfassung
  (`sendDefaultPii: false`).
- **PostHog** (posthog.com): Wird erst nach einer ausdrücklichen
  Nutzerentscheidung aktiviert. Die App sendet eine technische Konto-ID,
  kuratierte Nutzungsereignisse und bereinigte Diagnoseereignisse. Zusätzlich
  wird die Konto-E-Mail ausschließlich zur Auswertung nutzerbezogener
  Feature-Freigaben übermittelt. Sie wird nicht als Analyseereignis gesendet.
  Touch-Autocapture, automatische JavaScript-/Native-Fehlererfassung,
  Haushalts-IDs, freie Fehlermeldungen sowie dynamische oder private
  Screenpfade werden nicht an PostHog gesendet. Die Standard-Ingestion ist auf
  den EU-Host ausgerichtet; tatsächliche Cloud-, Retention-, IP- und
  Zugriffseinstellungen müssen im PostHog-Projekt bestätigt werden.
- **Aptabase** (aptabase.com): Ist im aktuellen Build standardmäßig deaktiviert
  und bleibt technisch getrennt von der PostHog-Einwilligung.
- **OpenRouter und Groq** verarbeiten KI-Anfragen nur mit deiner Einwilligung.
  Du kannst beim Einrichten der App oder vor der ersten KI-Nutzung zustimmen.
  Unser Server übermittelt Nachrichten, relevante Gesprächsteile und Anhänge an den jeweiligen Anbieter.
  Je nach Anfrage kommen Haushaltsrezepte, Vorräte und Lebensmittelregeln wie Allergien hinzu.
  Beim Rezeptimport können Anbieter Webseiteninhalte, Texte, Bilder, PDFs oder Videoquellen verarbeiten.
  Unser Server liest strukturierte Rezeptdaten einer Webseite zuerst ohne externes KI-Modell.
  Du kannst unter Einstellungen > Datenschutz jederzeit widerrufen.
  Danach stoppt der Server weitere KI-Aufrufe für dein Konto. Dein Abo und gespeicherte Gespräche bleiben erhalten.
  Wir speichern die aktuelle Version und den Zeitpunkt deiner Zustimmung sowie eines späteren Widerrufs.
  Wenn du dein Konto löschst, löschen wir auch diese Entscheidung.

Es findet kein Verkauf von Daten statt. Die Entscheidung über personalisierte
Werbung wird durch Google UMP und auf iOS zusätzlich durch ATT gesteuert.

## Berechtigungen auf dem Gerät

| Berechtigung | Wofür | Optional? |
|---|---|---|
| Kamera | Barcode-Scan für Produkte, QR-Code-Scan für Haushaltsbeitritt, Rezept- und Kassenbonfotos | Ja - manuelle Eingabe geht immer |
| Mikrofon & Spracherkennung | Spracheingabe für Einkaufslisten | Ja - Roh-Audio wird nicht dauerhaft gespeichert |
| Benachrichtigungen | Lokale Erinnerung, wenn ein Kühlschrank-Artikel bald abläuft | Ja |
| Standort | Prospekte und Märkte in der Nähe | Ja |
| Fotomediathek | Rezept-Titelbild und Kassenbonbilder auswählen | Ja |
| App-Tracking (iOS) | Personalisierte Werbung in der kostenlosen Version | Ja - ATT- und UMP-Auswahl |

Kontakte, Kalender und Bewegungsdaten werden nicht angefordert.

## Deine Rechte (DSGVO)

- **Datenexport** unter Einstellungen → Export erzeugt eine JSON-Datei.
  Sie enthält Profil, Ziele, Ernährungstagebuch, Gewichtsverlauf, verwaltete Kinderprofile, Haushaltsmitgliedschaften und Fortschrittsdaten.
  `aiConsent` enthält den letzten Einwilligungsdatensatz mit Version, Konto-ID, Zustimmungszeit und gegebenenfalls Widerrufszeit.
  Ohne vorherige Zustimmung enthält das Feld `null`. Erneute Zustimmung ersetzt den vorherigen Eintrag.
- **Löschung:** Account- und Datenlöschung über Einstellungen -> Konto löschen
  (siehe [#98](https://github.com/goldjunge91/fam/issues/98)). Bei Sign in with
  Apple widerruft das Backend zusätzlich den gespeicherten Apple-Refresh-Token
  direkt bei Apple (`/auth/revoke`). Geteilte Haushaltsdaten (z. B.
  Kühlschrank-Bestand) bleiben für verbleibende Haushaltsmitglieder bestehen;
  ausschließlich private Daten des gelöschten Accounts werden entfernt. Fehlen
  erforderliche Server-Variablen oder schlägt eine externe Löschung (PostHog
  oder Apple-Widerruf) fehl, bricht die Account-Löschung ab, bis der Löschpfad
  vollständig ausgeführt werden kann.
- **Berichtigung:** Profil- und Tagebuchdaten sind in der App direkt editierbar.

## Kontakt

Fragen zum Datenschutz über den im App-Store-Eintrag hinterlegten Kontaktweg.
