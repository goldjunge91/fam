# App-Store- & Play-Store-Formulare: App Privacy & Data Safety

> Stand 28. Dezember 2026. Der [Netzwerkvergleich auf Build 161](#netzwerkvergleich-auf-build-161) bleibt ein historischer Beleg.
> Der historische Apple-Nachweis bestätigt [Version 1.0 mit Build 162](../testing/geraetepruefungen/2026-12/fam-ym4fc.md) seit 21:35 UTC.
> Alle 42 Datenschutzdateien stimmten damals mit 161 überein. Die Netzwerkmessung stammt von 161.
> Maßgebliche Quellen: [DATENSCHUTZ.md](DATENSCHUTZ.md), [app.json](../../app.json) (`NSPrivacyCollectedDataTypes`), [legal-urls.ts](../../src/lib/config/legal-urls.ts).

## Aktueller Sentry-Abgleich vom 28. Dezember 2026

Die historische Messung auf Build 161 bleibt unverändert. Sie beschreibt den
damaligen Netzwerkstand und die damaligen Sentry-Felder.

Die spätere lokale Abnahme prüfte die aktuellen JavaScript-Hooks mit einem
abgefangenen Sentry-Core-Transport. 17 von 17 gezielten Fällen bestanden.
Biome und der korrigierte Typecheck bestanden um 08:29:14 UTC.
Ein früherer Typecheck meldete nach dem Versand einen Sentry-Trace-Typfehler.
Rohdaten enthielten die Marker. Gefilterte Pakete entfernten sie. Trace-IDs
blieben erhalten. Der Lauf nutzte keinen Geräte-Netzwerkverkehr.

Der aktuelle React-Native-Wrapper 7.11.0 deaktiviert Netzwerk-Breadcrumbs,
Netzwerk-Tracking und die Erfassung fehlgeschlagener Requests. Native
Crashdiagnose bleibt aktiv. Diese Abnahme ändert die historische Build-161-
Messung nicht und beweist keine vollständige native Bereinigung.

## Geräte- und Auslieferungsabgleich Build 166 vom 28. Dezember 2026

Der alte Update-Eintrag `01a2ba10…` enthielt drei erfolgreiche Starts und null
Fehlstarts. Dieser Zähler gehört nicht zu Build 166.
Im neuen Lauf wurde Build 166 nicht gestartet.

GitHub-Lauf `52212874351` belegt Build 166 aus `98b9622b`.
Die einzige Differenz zur Basis `82e647b3` war `AGENTS.md`.
Die EAS-Erstauslieferung lief um 08:22:55 UTC auf iOS Runtime 1.0 production.
Manifest und 18.269.911 Bytes waren identisch.

Um 08:34:15 UTC ersetzte die EAS-Gruppe
`81c4c44d-14f0-4b5b-a1b1-27d6b250d163` diese Auslieferung.
Das Update `01a2bbc9-0663-7cbb-a3c4-4b548c0a24f1` blieb auf Runtime 1.0
und production. Quellhashes und Manifest-Hash entsprachen dem lokalen Export.
Das Paket hatte 18.269.910 Bytes. Beide Abrufe antworteten mit HTTP 200.
CoreDevice 1011 meldete um 08:32:36 und 08:34:47 UTC erneut ein unerreichbares
iPhone. Build 166 wurde nicht gestartet. Es gab keine neue Apple-Einreichung.

Die unabhängige lokale Prüfung um 08:29:14 UTC bestand mit 31 Tests,
Typecheck, Biome und `git diff --check`. Der Typecheck-Nachtrag korrigierte
ein unvollständiges Trace-ID-Paar. Der entfernte CI-Lauf `52212874300` blieb
unverändert rot. Eine spätere Auslieferung bleibt ein eigener Nachweis.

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

Am 25.12.2026 um 22:59 UTC bestätigte [App Store Connect](https://appstoreconnect.apple.com/apps/6803078545/distribution/privacy) alle 17 Einträge der Tabelle.
Alle 17 sind mit der Identität verknüpft. Apple zeigt weder Tracking noch Werbedaten oder Werbezwecke.

- Sieben Datentypen dienen ausschließlich der App-Funktionalität.
- Neun dienen der App-Funktionalität und der Analyse.
- Nur sonstige Nutzungsdaten dienen ausschließlich der Analyse.
- Der [Prüflauf](../testing/geraetepruefungen/2026-12/fam-ruy5.11.md) trennt diese Veröffentlichung vom tatsächlich beobachteten Datenverkehr.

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

### Netzwerkvergleich auf Build 161

Auf dem iPhone stoppte der PostHog-Versand nach beiden Widerrufen. Die Funktionsdienste und Sentry blieben aktiv.

- [Geräteprotokoll vom 26.12.](../testing/geraetepruefungen/2026-12/fam-ruy5.11.md) mit 2.848 Anfragen, TestFlight 1.0 (161), production, `dae8d4ca`.
- Die 42 geprüften Manifeste entsprechen Build 160. Die Apple-Spalte bezieht sich auf den Live-Abgleich vom 25.12.
- Apple verknüpft alle 17 Kategorien mit der Identität. F bedeutet App-Funktionalität. A bedeutet Analyse.
- Die Tabelle unterscheidet Anfragen, Serverantworten und Deklarationen. Ein empfangenes Bild belegt keinen Upload.

| Apple | Manifest im Paket | Messung und Einordnung |
|---|---|---|
| 1. Name · F | App, verknüpft | Supabase erhielt einen Profilfilter und lieferte `display_name`. Kein Profil geändert. |
| 2. E-Mail · F+A | App, nur F | Neun von zwölf PostHog-Flag-Abfragen enthielten `email`. Kein E-Mail-Feld in 17 Ereignispaketen. Der zusätzliche Analysezweck deckt die Funktionsfreigaben ab. |
| 3. Gesundheit · F | App, verknüpft | Supabase-Zugriffe auf `food_entries`, `weight_entries` und `user_goals`. Keine neuen Gesundheitswerte eingetragen. |
| 4. Fitness · F | App, verknüpft | Keine Anfrage an `workout_sessions` beobachtet. [Trainingsschema](../../supabase/schemas/19_workouts.sql) und [Funktionsschalter](../../src/constants/feature-registry.ts) vorhanden. Kein aktiver Trainingsablauf belegt. |
| 5. Ungefährer Standort · F+A | App, nur F | Prospektanfrage mit `zip_code` an Supabase. Der PostHog-Befund zur IP-Ortung vom 25.12. erklärt A. Kein GPS-Nachweis. |
| 6. Kaufverlauf · F+A | App, nur F. RevenueCat unverknüpft | Zwei Belegabgleiche mit `app_user_id`, `price`, `product_id`, `transaction_id`. Antworten mit Kaufzeit, Ablauf und Sandbox-Feld. Kaufanalyse siehe 25.12. |
| 7. Nutzer-ID · F+A | App, verknüpft | Profil-ID stimmte im Speicher mit RevenueCat `app_user_id`, PostHog `distinct_id` und Sentry `extra.user_id` überein. |
| 8. Geräte-ID · F+A | App verknüpft. Google nennt Tracking. | Sentry übermittelte eine technische `user.id` und Gerätekontext. Kein Nachweis einer Werbekennung an den geprüften Google-Zielen. |
| 9. Produktinteraktion · F+A | App, nur A | PostHog erhielt `event` und `properties`. Sentry übermittelte Navigationstransaktionen zur Diagnose. |
| 10. Sonstige Nutzungsdaten · A | PostHog, unverknüpft | Ereignispakete enthielten `$session_id`, `timestamp` und `distinct_id`. Die App stellt nach Zustimmung einen Kontobezug her. |
| 11. Suchverlauf · F | Kein Eintrag | Zwei ausdrückliche Onlinesuchen mit `q` an Open Food Facts. Sentry enthielt `http.query`. Der synthetische Suchtext war dort nicht nachweisbar. |
| 12. Absturzdaten · F+A | App und Sentry, unverknüpft | Sentry übermittelte Fehler mit `exception`. Kein Absturz provoziert. Fehlerdiagnosen können eine Konto-ID enthalten. |
| 13. Leistung · F+A | Sentry und Expo Observe, unverknüpft | Sentry übermittelte `transaction`, `spans` und `trace_id`. Die Diagnose blieb bei ausgeschaltetem PostHog aktiv. |
| 14. Sonstige Diagnose · F+A | Sentry und Expo Observe, unverknüpft | 37 Sentry-Sendungen. App-, Betriebssystem- und Gerätefelder. Bei Analyse an auch eine bestätigte Konto-ID. |
| 15. Kundensupport · F | Kein Eintrag | Fünf Aufrufe von `feedback_tickets`. Antworten mit `subject`, `status` und `user_id`. [Ticketprobe](../app-store/CONTENT_SAFETY_1_2.md) vom 26.12. |
| 16. Fotos oder Videos · F | App, verknüpft | 128 bestätigte Bildantworten im zweiten Teil der Messung. [Früherer Bildtest](../testing/geraetepruefungen/2026-12/fam-17d5.md). Kein neuer Upload. |
| 17. Sonstige Inhalte · F | App, verknüpft | Abfragen für Haushalt, Vorrat, Rezepte und `ai_consents`. Antworten mit Titel, Rezept-ID und Einwilligungsversion. |

Die Herstellerangaben beschreiben auch mögliche Betriebsarten. Für die App zählt zusätzlich die tatsächliche Zuordnung durch Scrappy.
Die veröffentlichten Angaben berücksichtigen den Kontobezug und zusätzliche Zwecke. Die Manifestunterschiede bleiben im Archiv sichtbar.
Die neun geprüften Google-Werbeziele erhielten weder Leistungsdaten noch Gerätekennungen oder Werbedaten im beobachteten Verkehr.
Die beiden Antworten auf Apples Trackingdialog betreffen eine spätere Werbeversion. Der Schalter in Scrappy regelt ausschließlich PostHog.
Die Messung betrifft Build 161. Sie bestätigt die PostHog-Korrektur für diesen Stand. Build 155 und 160 enthalten sie nicht.

### Archivprüfung vom 25. Dezember 2026

Codex prüfte die exportierten Installationspakete aus [Build 155](https://github.com/goldjunge91/fam/actions/runs/51392508585) und [Build 160](https://github.com/goldjunge91/fam/actions/runs/51722576160).
Die 42 Manifeste je Paket stimmen bei Datentypen, Verknüpfungen, Zwecken, Tracking und Tracking-Domains überein.

- GitHub-Artefakte `17689938553` und `17828118091`. Beide SHA-256-Prüfsummen stimmen mit GitHub überein.
- Beide Haupt-Apps nutzen iPhoneOS 27.1, Gerätefamilie 1 und den Produktionskanal. Haupt-App, Watch, Widget und Siri tragen jeweils dieselbe Versionsnummer.
- Der Schlüssel `NSUserTrackingUsageDescription` fehlt. `GADDelayAppMeasurementInit` steht auf `true`. Die App deaktiviert Werbung über [die Entwicklungsabfrage](../../src/lib/config/env.ts).
- Die [Geräteakte](../testing/geraetepruefungen/2026-12/fam-ruy5.11.md) beschreibt den Lauf auf 155. Der Archivvergleich belegt keine tatsächlich gesendeten Daten.
- Die Apple-Schnittstelle lieferte keine Datenschutzangaben. Nach der Anmeldung gelang der vollständige Abgleich über die Weboberfläche.

| Gruppe der 17 Angaben | Befund in den Paketen |
|---|---|
| Name, Gesundheit, Fitness, Fotos oder Videos, andere Nutzerinhalte, Nutzer-ID und Geräte-ID | Die sieben Einträge im Hauptmanifest entsprechen den dokumentierten Verknüpfungen und Zwecken. Die Google-Abweichung steht unten. |
| E-Mail, ungefährer Standort und Kaufverlauf | Das Hauptmanifest nennt App-Funktionalität. Apple nennt zusätzlich Analyse. |
| Produktinteraktion | Das Hauptmanifest nennt Analyse. Apple nennt zusätzlich App-Funktionalität. |
| Absturzdaten | Die App und Sentry melden unverknüpfte Funktionsdaten. Apple nennt verknüpfte Funktions- und Analysedaten. Die App ergänzt Nutzerkennungen. |
| Leistungsdaten und sonstige Diagnosedaten | Das Hauptmanifest enthält beide nicht. Unter anderem Sentry und Expo Observe nennen unverknüpfte Daten. Apple dokumentiert beide als verknüpft. |
| Sonstige Nutzungsdaten | PostHog meldet unverknüpfte Analyse. Die App ordnet nach Zustimmung eine technische Nutzerkennung zu. |
| Suchverlauf und Kundensupport | Kein entsprechender Eintrag in den geprüften Manifesten. Siehe Suchdiagnose und Feedback-Tickets oben. |

Das eingebettete Google-Werbe-SDK nennt zusätzlich Werbedaten und Werbezwecke.
Es kennzeichnet die Geräte-ID für Tracking. Das Hauptmanifest verneint Tracking und nennt keine Tracking-Domains.
Diese Abweichung braucht den Abgleich mit den [tatsächlichen Datenflüssen](https://developer.apple.com/app-store/app-privacy-details/).
Der PostHog-Schalter erteilt keine [Apple-Trackingfreigabe](https://developer.apple.com/support/user-privacy-and-data-use/).
Die App startet in beiden Produktionsständen weder die [Werbeeinwilligung](../../src/features/ads/ads-consent.ts) noch die [Anzeigeninitialisierung](../../src/features/ads/ads-service.ts).
Auch eine gespeicherte [Entwicklereinstellung](../../src/features/ads/ads-override.ts) kann Werbung dort nicht aktivieren.
Damit entfällt die Dialogauswahl für Apples Trackingfreigabe (ATT) im Store-Ablauf. Das belegt keine vollständige Funkstille des eingebetteten SDK.

Der [iOS-Bericht vom 25.12.](../testing/geraetepruefungen/2026-12/fam-ruy5.11.md) zeigt für Scrappy unterschiedliche Kontaktzeiten.
Bei ausgeschalteter Analyse blieb der letzte PostHog-Kontakt trotz erfolgreichem Rezeptimport bei 09:18 UTC.
Nach erneuter Zustimmung zeigte iOS 09:21 UTC. Der Bericht erfasst Minuten und Domains. Er zeigt keine übertragenen Felder.
Vier Google-Werbeziele zeigten bis 09:24 UTC weiterhin frühere Kontakte vom 22. und 23.12.
RevenueCat bestätigte vier Sandbox-Abos des Testkontos samt Kaufzeit, Ablauf und Transaktionskennung.
Nach HTTP 403 gelang der [Abgleich der Dienstansichten](../testing/geraetepruefungen/2026-12/fam-ruy5.11.md) von PostHog und Sentry.

- PostHog zeigte 667 Ereignisse mit 80 Feldnamen für das Testkonto auf 155. Alle enthielten einen aus der IP abgeleiteten Breitengrad.
- Von 09:19:10 bis vor 09:21:40 UTC entstanden keine zugeordneten Ereignisse. In diesen 150 Sekunden trafen auch keine ein.
- Zwei vorher erfasste Ereignisse tragen die Versandzeit 09:19:07,840 UTC. Die protokollierte Abschaltung liegt 1,84 Sekunden davor.
- Sechs Ereignisse tragen die Zeit 09:21:44 UTC. Der Versand erfolgte um 09:21:54,317 UTC, nach der protokollierten Zustimmung um 09:21:46.
- Die genaue Reihenfolge an den Schaltgrenzen bleibt ungeklärt. Eine direkte Zuordnung zum lokalen Test ist nicht möglich.
- Sentry enthielt bei ausgeschalteter Analyse weiter eine stabile technische Kennung. In zwei Stichproben fehlte das zusätzliche Feld `user_id`.
- Der lokale Transporttest mit dem echten SDK zeigte Konfigurations- und Flag-Anfragen vor Zustimmung. Beim Widerruf folgte eine weitere Flag-Anfrage.
- Vor dem Widerruf gepufferte Ereignisse erreichten danach beim expliziten Versand noch den lokalen Testempfänger.
- Diese Anfragen für Funktionsfreigaben erscheinen nicht als gewöhnliche Analyseereignisse. Der lokale Test belegt keinen Versand vom iPhone.

### Nachkontrolle vom 25.12. um 23:21 UTC

Die [AdMob-Ansicht und der SDK-Test](../testing/geraetepruefungen/2026-12/fam-ruy5.11.md) ergänzen die Gerätebelege.
Die lokale [PostHog-Korrektur](POSTHOG.md) fehlt weiterhin in beiden Store-Paketen.

- Die AdMob-ID von „Haushaltsapp“ stimmt mit der iOS-Konfiguration überein. Google zeigt keine Shopverknüpfung und begrenzte Anzeigenbereitstellung.
- Für „Gestern“ und „Letzte 7 Tage“ meldete Google jeweils null Anzeigenanfragen und null Einblendungen.
- Die europäische Auswahl umfasst 198 gängige Werbepartner. Das belegt keine Übertragung an diese Partner.
- Die Konsole bot die Erstellung einer EU-Mitteilung und einer Erklärung zur iOS-Werbekennung an. Keine veröffentlichte Mitteilung war sichtbar.
- Die lokale App startet PostHog erst nach Zustimmung. Bei Widerruf leert sie den Puffer und blockiert neue Aufrufe direkt vor dem Versand.
- Alle drei neuen SDK-Tests erkannten den alten Fehler. Mit der Korrektur bestanden sie. Der Gerätevergleich am korrigierten Stand fehlt.
- Um 23:30 UTC bestätigte ein vierter Test die Sperre nach Netzfehler, Widerruf und schneller erneuter Zustimmung.

### KI und Tracking prüfen

- Die optionale Einwilligung gehört zum angemeldeten Konto. Sie gilt für den Assistenten und KI-Rezeptimporte.
- `public.ai_consents` speichert die letzte Zustimmung mit Version und Zeitpunkten für Zustimmung und Widerruf.
- Die Geräteprüfung vom 24.12. betraf Gateway 143. Am 25.12. entsprach Gateway 147 dem Stand von `main` auf `b736c8bd`.
- Am 25.12. blockierte [Build 155](../testing/geraetepruefungen/2026-12/fam-ruy5.9.md) den Versand nach dem Widerruf im Simulator. Der strukturierte Linkimport gelang ohne KI.
- Nach erneuter Zustimmung protokollierte Gateway 147 zwei Groq-Aufrufe für dieselbe Frage und verbuchte einen Credit.
- Der Einwilligungsdialog nennt OpenRouter oder Groq. Die [Website](https://scrappy.tozzi-test.de/datenschutz) nennt nur Groq. Die geprüfte Anfrage enthält keinen OpenRouter-Eintrag.
- Der Schalter auf 155 konnte in beiden Richtungen veralten. Ein App-Wechsel aktualisierte ihn. Die Prüfung vor dem Versand blieb wirksam.
- Die [lokale Änderung](../../src/features/ai-consent/ai-consent-switch.tsx) aktualisiert offene Ansichten alle fünf Sekunden. Der Simulator bestätigte beide Richtungen.
- Bei einem Lesefehler deaktiviert die App den Schalter und zeigt einen Fehler. Sie übernimmt keine frühere Zustimmung als bestätigten Zustand.
- Das App-Manifest enthält keine Tracking-Domains. Die Produktionskonfiguration enthält keinen Text für eine Tracking-Abfrage.
- Prüfe auf dem Gerät, ob Übertragungen an Anzeigenserver ausbleiben.
- Prüfe vor dem Start die Speicherfristen und den Datenschutz aller beteiligten Anbieter.

### Technische Prüfung vom 22. Dezember 2026

- EAS deaktiviert Werbung in allen drei Umgebungen. `EXPO_PUBLIC_DEV_TOOLS` ist in Produktion eindeutig ausgeschaltet.
- [Die App](../../src/lib/config/env.ts) erlaubt Werbetests nur im Entwicklungsmodus.
- [AdMob](../../src/features/ads/ads-service.ts) und [Werbeeinwilligungen](../../src/features/ads/ads-consent.ts) bleiben im Store inaktiv.
- PostHog startet mit `defaultOptIn: false`. Diese Option allein verhindert keine Konfigurationsanfragen. Sitzungsaufnahmen sind aus.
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
- [x] Alle 17 veröffentlichten Angaben mit dem [Netzwerkvergleich auf Build 161](#netzwerkvergleich-auf-build-161) abgleichen. Messgrenzen und Unterschiede stehen in der Tabelle.
- [x] Betreiberangaben als Cloudflare-Variablen hinterlegen und die öffentliche Ausgabe prüfen
