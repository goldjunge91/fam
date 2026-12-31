# Datenschutzerklärung

> Stand 28. Dezember 2026. Diese Erklärung beschreibt die Datenverarbeitung der App.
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
| Gesundheitseinwilligungen | Version, Zeitpunkt der Zustimmung und gegebenenfalls des Widerrufs für Tagebuch und Lebensmittelregeln | Getrennte Freigabe vor Gesundheitsverarbeitung | Nein |
| Gesundheits-/Ernährungsdaten | Ernährungstagebuch-Einträge, Gewichtsverlauf, Kalorien-/Makroziele | Kern-Feature Kalorien- und Gewichts-Tracking | Nein — technisch über RLS getrennt |
| Kinderprofile | Name, optionale Angaben zu Geburtsdatum, Geschlecht und Größe | Kinderprofile und getrennte Lebensmittelregeln verwalten | Basisdaten sind im Haushalt sichtbar. Lebensmittelregeln sehen und ändern nur Verwaltung und berechtigte Elternteile |
| Haushaltsdaten | Haushaltsname, Mitgliederliste, Rollen (Admin/Mitglied) | Gemeinsame Verwaltung von Kühlschrank und Einkaufsliste | Ja — mit allen Mitgliedern des jeweiligen Haushalts |
| Kühlschrank-/Einkaufslisten-Daten | Produktname, Menge, Mindesthaltbarkeitsdatum, Lagerort | Gemeinsamer Bestand, Ablauf-Erinnerungen | Ja — mit dem Haushalt |
| Produktdaten | Barcode, Name, Nährwerte pro 100 g | Produktsuche und -anzeige | Nein (öffentliche Produktdatenbank, siehe unten) |
| Geräte-/Diagnosedaten | Push-Token für lokale Erinnerungen, Sync-Zeitstempel | Ablauf-Benachrichtigungen, Offline-Synchronisation | Nein |
| Nutzungs-/Diagnosedaten | App-/Produktinteraktionen, technische Geräte- und Build-Informationen, Fehler- und Absturzberichte | Produktverbesserung, Feature-Flags, Fehlerdiagnose und Stabilität | Nein — an Drittanbieter-SDKs übermittelt |
| Kaufdaten | Kauf- und Abo-Status | Premium-Funktionen und Abrechnung | Nein |
| Postleitzahl | Manuelle Eingabe oder Ableitung aus dem Standort | Regionale Prospekte, lokale Speicherung und Übertragung an den Server | Nein |

Die Prüfung vom 27. und 28.12.2026 trennt die Einwilligung für das Tagebuch
von der Einwilligung für Lebensmittelregeln. Ohne Bestätigung blockiert der
Server neue Gesundheitsangaben und Haushaltsvorschläge. Ein Widerruf leert
Allergien und Unverträglichkeiten. Eine Abneigung bleibt erhalten. Ein
Tagebuchwiderruf stoppt neue Einträge. Vorhandene Tagebucheinträge bleiben
zunächst gespeichert. [fam-wy2wp](../testing/geraetepruefungen/2026-12/fam-wy2wp.md)
belegt diese Abläufe mit lokalen Rollen und synthetischen Daten.

[fam-og8pi](../testing/geraetepruefungen/2026-12/fam-og8pi.md) bestätigt auf
Build 162 die getrennte Tagebuchentscheidung, die Lebensmittelregeln und den
Zugriff auf Kinderprofile. Es wurde kein Kinderprofil angelegt. Kinderregeln
blieben auf die Verwaltung und berechtigte Elternteile begrenzt.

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
- Die geplante Store-Version zeigt keine Werbung und startet Google AdMob nicht.
- **RevenueCat** (revenuecat.com) verarbeitet den Kauf- und Abo-Status für Premium-Funktionen.
  Die App sendet keine Konto-E-Mail an RevenueCat. Für die serverseitige Haushaltszuordnung
  wird ein `household_id`-Subscriber-Attribut verwendet;
  eine RevenueCat-PostHog-Integration darf dieses Attribut nicht weitergeben.
- **Sentry** (sentry.io): Empfängt technische Diagnosedaten zur
  Stabilitätsanalyse mit deaktivierter Standard-PII-Erfassung
  (`sendDefaultPii: false`). Die aktuell veröffentlichte App kann Suchparameter
  aus HTTP-URLs in Diagnose-Breadcrumbs aufnehmen. Eine aktive User-ID kann
  zusammen mit solchen Breadcrumbs an Sentry gehen.
  Die ausgelieferte Änderung filtert geprüfte Felder in
  Fehlern, Breadcrumbs, Transaktionen und Span-Daten. Sie entfernt Nutzer-,
  Anfrage-, Kontext- und Logeintragsdaten sowie Stack-Variablen in diesen
  geprüften JavaScript-Hooks. Native Crashpfade können diese Hooks umgehen.
  Die Sentry-Konsole zeigt die Speicherregion EU. Der Data Processing
  Amendment 5.1.0 vom 29.05.2024 wurde am 28.12.2026 für die Organisation
  `tozzi` angenommen. Die Annahme betrifft die Organisation und nicht nur das
  Projekt `mobil-app`.
  Die Organisation `tozzi` zeigt ein aktives React-Native-Projekt `mobil-app`.
  Die Projekt-ID stimmt mit der lokalen Sentry-ID in `.env.prod` überein.
  Projektbereinigung und Standardbereiniger sind aktiv. IP-Speicherung ist
  für neue Ereignisse abgeschaltet. Das Projekt filtert zusätzlich `user.id`,
  `extra.user_id`, `http.query`, `http.fragment` und `query_string`.
  Acht gezielte Advanced-Data-Scrubbing-Regeln entfernen `user.id`,
  `extra.user_id`, `http.query`, Breadcrumb-Daten für `http.query` und
  `http.fragment`, Span-Daten für `http.query` und `http.fragment` sowie
  `query_string`. Minidump-Anhänge sind deaktiviert. Native
  Fehlerpfade können die lokale JavaScript-Bereinigung umgehen.
- **PostHog** (posthog.com): Wird erst nach einer ausdrücklichen
  Nutzerentscheidung aktiviert. Die App sendet eine technische Konto-ID,
  kuratierte Nutzungsereignisse und bereinigte Diagnoseereignisse. Zusätzlich
  wird die Konto-E-Mail ausschließlich zur Auswertung nutzerbezogener
  Feature-Freigaben übermittelt. Sie wird nicht als Analyseereignis gesendet.
  Touch-Autocapture, automatische JavaScript-/Native-Fehlererfassung,
  Haushalts-IDs, freie Fehlermeldungen sowie dynamische oder private
  Screenpfade werden nicht an PostHog gesendet. Die Standard-Ingestion ist auf
  den EU-Host ausgerichtet. Die Lesesichtung am 28.12.2026 zeigte im
  angemeldeten FoodApp-Konto ein Default-Projekt und einen signierten DPA.
  Die Sicherheitsseite verlangte eine erneute Anmeldung. Die aktuelle
  IP-Verarbeitung wurde deshalb nicht unabhängig aus der Projektseite gelesen.
  PostHog nennt für Free-Ereignisse eine reguläre Frist von einem Jahr.
- **Aptabase** (aptabase.com): Ist im aktuellen Build standardmäßig deaktiviert
  und bleibt technisch getrennt von der PostHog-Einwilligung.
- **Groq** verarbeitet KI-Anfragen nur mit deiner Einwilligung.
  Du kannst beim Einrichten der App oder vor der ersten KI-Nutzung zustimmen.
  Unser Server übermittelt Nachrichten, relevante Gesprächsteile und Anhänge an den jeweiligen Anbieter.
  Je nach Anfrage kommen Haushaltsrezepte, Vorräte und Lebensmittelregeln wie Allergien hinzu.
  Beim Rezeptimport können Anbieter Webseiteninhalte, Texte, Bilder, PDFs oder Videoquellen verarbeiten.
  Unser Server liest strukturierte Rezeptdaten einer Webseite zuerst ohne externes KI-Modell.
  Du kannst unter Einstellungen > Datenschutz jederzeit widerrufen.
  Danach stoppt der Server weitere KI-Aufrufe für dein Konto. Dein Abo und gespeicherte Gespräche bleiben erhalten.
  Wir speichern die aktuelle Version und den Zeitpunkt deiner Zustimmung sowie eines späteren Widerrufs.
  Wenn du dein Konto löschst, löschen wir auch diese Entscheidung.
  Der Gateway-Standard für allgemeine Groq-Anfragen ist
  `qwen/qwen3.8-27b`. Der offizielle Modellkatalog kennzeichnet dieses Modell
  als Preview und nennt es nur für Evaluierungszwecke. Neue Rezeptvorschläge
  mit Haushaltskontext können im strikten Assistentenpfad
  `openai/gpt-oss-120b` nutzen. Das ist keine generelle Zuordnung für
  Rezeptimporte. Für Preview-Dienste
  ist die DPA-Abdeckung nach dem Services Agreement nicht automatisch
  gegeben. Eine Anfrage wurde am 28. Dezember 2026 versendet.
  Die fachliche Antwort steht noch aus.
  Groq dokumentiert standardmäßig keine Aufbewahrung von Inferenzdaten.
  Reliability- und Abuse-Logs können jedoch bis zu 30 Tage bestehen.
  Zero Data Retention kann diese Ausnahme abschalten. Groq nennt GCP-Buckets
  in den USA als Speicherort für Kundendaten.
  Die Vertragsabdeckung dieses Preview-Modells ist nicht bestätigt. Eine
  Live-Sichtung der Data Controls am 28. Dezember 2026 zeigte „Global ZDR
  Disabled“ und „Inference APIs ZDR Disabled“. Diese Einstellungen wurden
  nicht geändert.

Wir verkaufen keine Daten.

## Berechtigungen auf dem Gerät

| Berechtigung | Wofür | Optional? |
|---|---|---|
| Kamera | Barcode-Scan für Produkte, QR-Code-Scan für Haushaltsbeitritt, Rezept- und Kassenbonfotos | Ja - manuelle Eingabe geht immer |
| Mikrofon & Spracherkennung | Spracheingabe für Einkaufslisten | Ja - Roh-Audio wird nicht dauerhaft gespeichert |
| Benachrichtigungen | Lokale Erinnerung, wenn ein Kühlschrank-Artikel bald abläuft | Ja |
| Standort | Prospekte und Märkte in der Nähe | Ja, alternativ Postleitzahl eingeben |
| Fotomediathek | Rezept-Titelbild und Kassenbonbilder auswählen | Ja |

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
