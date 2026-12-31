# iOS-Veröffentlichung

Der historische Stand vom 22. Dezember 2026 meldete HTTP 200 für die Startseite
und vier Pflichtseiten. Der aktuelle Stand vom 28. Dezember 2026 wurde separat geprüft.

## Website prüfen

- Starte `bun run check:ios-release`. Der Befehl prüft die Produktionskonfiguration sowie Startseite und vier Pflichtseiten ohne Build.
- Prüfe [Datenschutz](https://scrappy.tozzi-test.de/datenschutz#ki), [AGB](https://scrappy.tozzi-test.de/agb), [Support](https://scrappy.tozzi-test.de/support) und [Impressum](https://scrappy.tozzi-test.de/impressum).
- Der KI-Abschnitt hat genau ein Sprungziel. Datenschutz, AGB und Impressum senden `noindex`.
- Behalte beim nächsten Deployment die `LEGAL_*`-Variablen in Cloudflare bei. Liefere [Worker](worker.ts) und [Datenschutzseite](datenschutz.html) zusammen aus.
- Fehlende Betreiberangaben führen zu HTTP 503. Prüfe dann Name, Straße, Postleitzahl mit Ort und E-Mail-Adresse.
- Prüfe Speicherfristen und [Datenflüsse](../docs/architecture/PRIVACY_LABELS.md) der tatsächlich eingesetzten Dienste. Der historische Hinweis auf Gateway 141 bleibt als Archivbefund bestehen; der aktuelle Handler prüft die KI-Einwilligung vor dem Anbieteraufruf.
- Die geprüfte Gateway-Zuordnung lautet: Groq nutzt standardmäßig
  `qwen/qwen3.8-27b`. Bild-Rezeptimporte nutzen dieses Modell bei Groq, wenn
  die Bildbedingungen erfüllt sind. Neue Rezeptvorschläge mit Haushaltskontext
  wechseln im strikten Pfad zu `openai/gpt-oss-120b`. Umgebungsvariablen können
  Modellliste und Standardmodell überschreiben. Der Produktionsprovider bleibt Groq.
- Die Groq-Modellseiten führen Qwen als Preview und GPT-OSS 120B als
  Produktionsmodell. Die Vertragsfrage bleibt je tatsächlich eingesetztem
  Modell offen.
- Der Produktionshandler verwendet Groq als Provider. OpenRouter bleibt im
  Code für lokale Tests vorhanden.
- Der Medienfallback ist bei Groq nicht gesetzt. OpenRouter ist daher kein
  unabhängiger Produktionsblocker.
- Belege für Groq zusätzlich den ZDR-Status und den US-Speicherort. Der zuletzt
  geprüfte Stand zeigte Global ZDR und Inference APIs ZDR als deaktiviert.
- Sentry ist technisch und vertraglich geprüft. Das aktuelle SDK nutzt
  `sendDefaultPii: false`, automatische Fehler- und Breadcrumb-Erfassung,
  Navigation sowie Tracing. Native Ebenen können Geräte-, Kontext- und
  native Stackdaten ergänzen. Die lokale JavaScript-Prüfung filtert geprüfte
  Eventfelder. Die gezielte lokale Abnahme bestand mit 17 von 17 Fällen.
  Sie nutzte einen abgefangenen Core-Transport und keinen Geräte-Netzwerkverkehr.
  Biome und der korrigierte Typecheck bestanden um 08:29:14 UTC.
  Ein früherer Typecheck meldete nach dem Versand einen Sentry-Trace-Typfehler.
  Der aktuelle React-Native-Wrapper 7.11.0 deaktiviert Netzwerk-Breadcrumbs,
  Netzwerk-Tracking und fehlgeschlagene Requests. Native Crashdiagnose bleibt
  aktiv. Die Prüfung ersetzt keine native Datenprüfung. Die öffentliche Sentry-
  DPA verbietet besondere Kategorien personenbezogener Daten. DPA 5.1.0 vom
  29.05.2024 wurde am 28.12.2026 für `tozzi` angenommen.
- Der abgegrenzte Build-166-Abgleich vom 28.12. zwischen 11:01 und 11:10 UTC
  fand drei Fehlerereignisse und keine Transaktionen. `user.id`, `extra.user_id`
  und `http.fragment` hatten jeweils null Treffer. `http.query` zeigte `—`.
  Die null Werte stammen aus Serverfiltern. Der Befund enthält keine Rohdaten,
  Ereignisinhalte oder Gerätezuordnung.

## Store-Texte prüfen

- Melde dich in der EAS CLI an. Starte `bun run check:ios-release:store` im Projektordner.
- Das Skript ruft `eas metadata:pull` für das Produktionsprofil auf. Es ändert bei Apple nichts.
- Es prüft Namen, Beschreibung, Suchbegriffe und HTTPS-Adressen für Support und Datenschutz in Deutsch und Englisch.
- Es prüft höchstens 100 Byte für Suchbegriffe. Der Werbetext bleibt optional.
- Der Abruf nutzt einen privaten temporären Ordner. Das Skript entfernt ihn anschließend und gibt keine Feldinhalte aus.

Die [Release-Checkliste](../docs/app-store/RELEASE_CHECKLIST_EXTERNAL.md) enthält den Prüfstand und die offenen Freigaben.
Der letzte dokumentierte App-Store-Abgleich vom 26. Dezember 2026 um 21:34:51 UTC
belegt Version 1.0 mit Build 162. Dieser Eintrag ist ein Prüfbeleg und kein
aktueller Live-Status bei Apple.

## Aktueller Stand · 28. Dezember 2026

- Startseite und vier Pflichtseiten antworteten mit HTTP 200.
- Der Live-Stand enthält die tatsächlichen Betreiberangaben. Der Betreiber
  bestätigte den Eingang der Supportmail am 22. Dezember 2026.
- Laut Betreiber vom 27.12.2026 liegt weder eine USt-IdNr. noch eine
  Wirtschafts-Identifikationsnummer vor.
- Einwilligungsversion, Zustimmungszeit und Widerrufszeit sind im App-Schema
  und in der veröffentlichten Datenschutzerklärung beschrieben. Eine
  produktive Datenbankprüfung der konkreten Einträge erfolgte hier nicht.
- fam-wy2wp belegt getrennte Gesundheits-Einwilligungen, Widerruf und Rollen
  für Kinderprofile. Die Veröffentlichung ist im Prüfstand freigegeben.
- Der öffentliche Supportname nutzt `tozzi.info`. Das MX-Routing zeigt iCloud.
  SPF ist vorhanden. Ein DMARC-Eintrag war öffentlich nicht vorhanden.
- Die veröffentlichten Speicherfristen nennen PostHog, Sentry, Groq und
  Cloudflare. Die Tabelle weist die belegten Fristen aus.
- Die veröffentlichte PostHog-Löschfrist für Ereignisse bleibt ein Jahr.
  Ereignis- und App-Backups sind davon getrennte Providerfristen.
- Vertragshürden bleiben davon getrennt: Groqs Qwen-Preview braucht eine
  ausdrückliche Vertragsabdeckung. Sentry DPA 5.1.0 wurde für `tozzi`
  angenommen. Das ist kein allgemeiner Rechtskonformitätsnachweis.
- Der Website- und Datenschutzabgleich `fam-xs5t` ist abgeschlossen.
  Die fachliche Groq-Antwort bleibt als eigener Folgebead `fam-nzgvt`
  BLOCKIERT. Es wurde keine neue Mail gesendet.
- Der frühere CoreDevice-1011-Befund ist historisch.
  Das Preview-Update wurde am 28.12.2026 um 11:14:20.150 UTC veröffentlicht.
  Gruppe `879c0f31-8e28-41d6-b5a7-494b61c1d533`, ID
  `01a2bc5b-c376-78fe-934f-503df2b6abc6`, Runtime 1.0 und iOS wurden geprüft.
  Der reguläre Expo-Endpunkt lieferte HTTP 200, 101 Assets und 18.269.980
  bytegleiche Bundle-Bytes.
- Das physische iPhone 11 Pro Max aktivierte das Preview-Update um
  11:15:34.862 UTC. Der Preview-Zähler stieg von 0/0 auf 1/0. Der eingebettete
  Eintrag stieg von 3/0 auf 4/0.
- XCTest bestätigte den zweiten Start um 11:17:23.872 UTC.
  Der Preview-Zähler stieg von 1/0 auf 2/0. XCTest zeigte die Übersicht und
  öffnete Einstellungen. „Datenschutz“ war in dieser Ansicht nicht sichtbar.
- Der lesende EAS-Insights-Abruf für Gruppe
  `879c0f31-8e28-41d6-b5a7-494b61c1d533` meldete 1 Download, 0 Fehlstarts und
  1 eindeutigen Nutzer. `installs` bezeichnet laut EAS die Downloads, nicht
  bestätigte Starts.
- Der Sentry-Nachlauf von 11:17 bis 11:21 UTC fand ein Fehlerereignis ohne
  Absturznachweis. `has:user.id` zeigte 0. Die drei Felder
  `extra.user_id`, `http.query` und `http.fragment` zeigten `—`.
  Der engere Filter mit der Update-ID fand zwischen 11:17 und 11:18 UTC ein
  Ereignis. Der größere Zeitraum lieferte keinen Zahlenwert.
- Die Sentry-Zahlen stammen aus Serverfiltern. Sie enthalten keine Rohdaten und
  ordnen kein Ereignis dem iPhone zu. Der zweite Geräte-Start ist bestätigt.
- Der iCloud-Vertragsnachweis für das Supportpostfach bleibt offen.
  RevenueCat-Löschung nach Kontolöschung wurde nicht ausgelöst und bleibt offen.
- Sentry-DPA und technische Auslieferung sind belegt. Das ist kein allgemeiner
  Rechtskonformitätsnachweis. Belegte Speicherfristen ersetzen keine Verträge.

## Anbieterabgleich · interne Akte vom 27. Dezember 2026

Die Tabelle fasst belegte Angaben aus der internen Vertragsprüfung zusammen.
Die [technische Begleitdokumentation](../docs/architecture/DATENSCHUTZ.md)
ordnet Datenflüsse und Schutzmaßnahmen zu.

| Anbieter und Vertrag | Status | Region und Schutz | Frist oder Grenze |
|---|---|---|---|
| [Supabase Terms](https://supabase.com/terms) und [DPA](https://supabase.com/legal/customer-resources/data-processing-addendum) | Belegt | Irland; Verschlüsselung, Zugriffskontrollen und EU-SCC beschrieben | Die Organisation nutzt den Free-Tarif. [Backups](https://supabase.com/docs/guides/platform/backups) empfehlen für Free Exporte; eine feste Backupfrist ist nicht belegt |
| [RevenueCat Terms](https://www.revenuecat.com/terms) und [DPA](https://www.revenuecat.com/dpa) | Teilweise belegt | Das DPA gilt für Kundendaten einschließlich Endnutzern; EU-SCC beschrieben | 30/60/90 Tage gelten nach Vertragsende, nicht automatisch nach App-Kontolöschung. Der lokale Löschpfad ruft keine RevenueCat-Löschung auf |
| [Cloudflare Terms](https://www.cloudflare.com/terms/) und [DPA](https://www.cloudflare.com/cloudflare-customer-dpa/) | Belegt | EU-US-DPF und EU-SCC beschrieben; verschlüsselte Verbindungen | Die App nutzt [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/); die offizielle Doku nennt höchstens 7 Tage. `observability.enabled` ist in `website/wrangler.jsonc` aktiv |
| [PostHog EU Legal](https://eu.posthog.com/organization/legal) und [DPA](https://posthog.com/dpa) | Teilweise belegt | EU-Organisation zeigt unterschriebenen DPA; Anhang nicht exportiert | [Datenaufbewahrung](https://posthog.com/docs/privacy/data-storage) nennt ein Jahr für Free-Ereignisse, Profile bis zur Löschung, Ereignisbackups etwa zwei Wochen und App-Backups etwa zwölf Monate |
| [Sentry DPA](https://sentry.io/legal/dpa/) | Belegt | EU-Speicherregion im Konto; DPA 5.1.0 vom 29.05.2024 am 28.12.2026 für `tozzi` angenommen | [Developer-Frist](https://docs.sentry.io/security-legal-pii/security/data-retention-periods/) nennt 30 Tage für Fehler sowie Spans/Transactions. [Backups](https://sentry.io/security/) löscht Sentry innerhalb von 14 Tagen nach Fristende |
| [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement) und [DPA](https://console.groq.com/docs/legal/customer-data-processing-addendum) | Teilweise belegt | USA; EU-SCC beschrieben; Qwen-Preview-Abdeckung offen | Inferenzdaten standardmäßig ohne Aufbewahrung; Reliability-/Abuse-Logs bis 30 Tage möglich; ZDR deaktiviert |
| [OpenRouter Terms](https://openrouter.ai/terms) und [DPA](https://openrouter.ai/data-processing-agreement) | Nicht im Produktionspfad | Der Produktionshandler nutzt Groq; OpenRouter bleibt für lokale Tests vorhanden | Kein unabhängiger Produktionsnachweis erforderlich; Vertragsprüfung bleibt bei späterer Aktivierung nötig |
| [Expo Terms](https://expo.dev/terms) | Teilweise belegt | Expo nennt Auftragsverarbeitung, eigene Zwecke und EU-SCC | Der produktive Updatefluss ist in [fam-og8pi](../docs/testing/geraetepruefungen/2026-12/fam-og8pi.md) belegt. Die Bedingungen nennen keine feste Speicherfrist |
| [Apple iCloud Terms](https://www.apple.com/legal/internet-services/icloud/) | Routing belegt | Apple nennt iCloud Mail als Teil des Dienstes | MX zeigt iCloud. Die Rolle von Apple als Support-Mailanbieter ist belegt; ein eigener Auftragsvertrag ist nicht belegt |

Die Zuordnung stammt aus der internen Akte. Sie ersetzt keine individuelle
Vertragsannahme oder technische Messung.

## Prüfgrenzen

- `bun run check:ios-release` liest EAS-Produktionsvariablen.
- Der Befehl prüft Supabase-URL, öffentliche Schlüssel, RevenueCat-iOS-Schlüssel,
  Website-Adresse sowie deaktivierte Werbung und Entwicklertools.
- Danach ruft er Datenschutz, AGB, Support und Impressum ab.
- Er prüft HTTP, HTML und die Muster `{{LEGAL_*}}`, `Max Mustermann` und
  `Musterstraße`.
- Der Befehl prüft keinen App-Store-Build, keine Anbieter-Verträge und keine
  Speicherfristen.
- Der separate Live-Check vom 28.12. bestätigte fünf HTTP-200-Seiten.
- `fam-ruy5.9` belegt Widerruf und erneute Freigabe am 25.12.
- `fam-og8pi` belegt Build 162 und den späteren Gerätebefund.
- [PRIVACY_LABELS](../docs/architecture/PRIVACY_LABELS.md) dokumentiert die
  App-Store-Datenangaben und den Netzwerkvergleich.
- Die Anbieterfristen stammen aus öffentlichen Richtlinien. Sie ersetzen keine
  Prüfung der aktuellen Projektpläne und Kontoeinstellungen.
- Das öffentliche MX-Routing belegt iCloud als Support-Mailanbieter. Sein
  Auftragsverarbeitungsvertrag ist nicht belegt. Der Postfacheingang ist davon getrennt nachgewiesen.
