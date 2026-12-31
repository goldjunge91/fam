# Abhängigkeitsprüfung für `fam-aja5`

Wrangler 4.177.0 und die freigegebenen Werkzeugupdates reduzieren 51 auf 20 hohe OSV-Paare. Die Artefaktprüfung belegt keine aktive fremde Datenkette, lässt aber Lockfile-Risiken offen.

## Umfang

- Ausgangspunkt: `bun.lock` nach dem Lauf vom 26.12.2026.
- Kandidat: `fam-audit-candidate-aja5`.
- Kandidat enthielt nur `package.json`, `bun.lock`, `patches/` und lokale Bun-Artefakte.
- Der Hauptarbeitsbaum blieb bis zur bestätigten Integration unverändert.
- Keine Konten, keine App-Anmeldung, keine Datenbankabfrage, kein Build und kein Deployment.

```mermaid
flowchart LR
  A[Wrangler 4.127.0] --> B[Wrangler 4.177.0]
  B --> C[Miniflare 5.20261217.1]
  C --> D[Undici 8.13.1]
  C --> E[Sharp 0.35.5]
  C --> F[ws 8.23.1]
  D --> G[OSV: neun hohe Werkzeugpaare entfernt]
```

## Kandidatenlauf

1. `bun update wrangler --lockfile-only --cache-dir .tmp/bun-audit-cache --no-progress`
2. `bun install --frozen-lockfile --ignore-scripts --cache-dir .tmp/bun-audit-cache --no-progress`
3. `bun x wrangler --version` meldete `4.177.0`.
4. `bun .tmp/codex-ac51/aja5/scan.ts` und der Lauf mit `--production` nutzten OSV `https://api.osv.dev/v1/querybatch`.

## OSV-Vergleich

| Lauf | Versionen | Fehlend | Hohe Paare | Produktionspaare |
|---|---:|---:|---:|---:|
| Vorher, 26.12. | 1.779 | 0 | 51 | 16 |
| Kandidat, Wrangler 4.177.0 | 1.813 | 0 | 42 | 16 |
| Integriert, 28.12. | 1.808 | 0 | 20 | 16 |

Der Kandidat entfernt diese Werkzeugtreffer:

- `ws@8.21.0`: 1 Paar
- `undici@7.29.0`: 6 Paare
- `sharp@0.35.2`: 2 Paare

Nach der Integration verbleiben:

- `domutils@3.2.2`: 2 Paare
- `decode-uri-component@0.2.2`: 1 Paar
- `@xmldom/xmldom@0.7.13`: 13 Paare
- `zod@3.25.76`, `image-size@1.2.1`, `parse5@7.3.0`: 4 Paare

`tar` ist nach der Integration als `tar@8.2.3` aufgelöst und erscheint nicht mehr im OSV-Ergebnis.

## Integrierter Paketstand

- `@swmansion/argent` bleibt bei `0.18.0`.
- Die beiden WebTransport-Pakete stehen auf `1.6.14` innerhalb des vorhandenen Bereichs `^1.6.3`.
- `cmake-js` steht auf `9.0.0`.
- `tar` steht auf `8.2.3`.
- Es gibt keinen Override.
- Argent meldete bei `--version` und `--help` Erfolg.
- Die lokale Installation nutzte `--ignore-scripts`.
- Quiche ist keine `trustedDependency` des Projekts.
- Eine native WebTransport-Binärdatei fehlt lokal.
- Der native Transport wurde nicht geprüft.
- Es gibt keinen Build- oder Deploy-Nachweis für diese Prüfung.

## Technische Anwendbarkeit der 20 verbleibenden OSV-Paare

Der OSV-Lauf zählt aufgelöste Lockfile-Versionen, nicht ausgeführte Codepfade.
Die Auflösung ist lokal in `node_modules` vorhanden, aber kein abschließender Beleg für eine Auslieferung im iOS-Bundle.

| Paket und Version | Hohe Paare | Technischer Pfad | Einordnung |
|---|---:|---|---|
| `@xmldom/xmldom@0.7.13` | 13 | `@bacons/apple-targets@5.0.0` → `@bacons/xcode@1.0.0-alpha.32` → `@expo/plist@0.0.18` | Im Produktionsgraphen aufgelöst, aber der Pfad ist ein Expo-/Native-Buildpfad. |
| `domutils@3.2.2` | 2 | `react-native-svg@15.15.4` → `css-select@5.2.2` | Produktionsabhängigkeit; kein direkter Import in `src/` gefunden. |
| `decode-uri-component@0.2.2` | 1 | `expo-router@57.0.32` → `query-string@7.1.3` | Produktionsabhängigkeit; Expo Router nutzt den Parserpfad indirekt. |
| `image-size@1.2.1`, `parse5@7.3.0`, `zod@3.25.76` | 4 | Repack/Metro, jsdom und Expo-/MCP-Werkzeuge | Werkzeugpfade; nicht als ausgelieferter App-Code belegt. |

Im Lockfile bleiben 16 Paare im Produktionsgraphen: 13 `@xmldom/xmldom`, 2 `domutils` und 1 `decode-uri-component`.
Die vier übrigen Paare liegen im Werkzeuggraphen oder in Entwicklungsabhängigkeiten.

Vor der Artefaktprüfung begrenzten technische Gegenbelege die Aussage. Die beiden Auslieferungsartefakte erlauben nun eine engere Einordnung:

- `rg` fand keine direkten App-Imports von `domutils`, `decode-uri-component` oder `@xmldom/xmldom`.
- `bun pm why` bestätigt die indirekten Elternpfade aus `bun.lock`.
- Die Auslieferungsartefakte werden im Abschnitt „Auslieferungsnachweis“ ausgewertet.
- Die reale Laufzeitnutzung wird dort pro Pfad getrennt bewertet.

Die vier Paare liegen auf diesen Werkzeugpfaden:

- `image-size@1.2.1`: zwei Treffer im Bundler über `@callstack/repack` und Metro-nahe Bundler-Abhängigkeiten.
- `parse5@7.3.0`: ein Treffer über `jsdom` und dessen HTML-Parserpfad.
- `zod@3.25.76`: ein Treffer über Expo-/MCP-Werkzeuge; die App nutzt direkt `zod@4.6.7`.

Der Produktionsgraph bleibt bei `domutils`, `decode-uri-component` und `@xmldom/xmldom` unverändert.

## Auslieferungsnachweis: IPA 162 und OTA 165

Die beiden vorhandenen Artefakte wurden nur gelesen und nicht neu gebaut:

- IPA: `.tmp/codex-ac51/delivery/fam.ipa`, `CFBundleVersion` 162.
- OTA: `.tmp/codex-ac51/wy2wp/ota165c/_expo/static/js/ios/index-37eaead32b32d65658749f09553e2f4d.hbc`.
- Beide Dateien sind Hermes-Bytecode Version 98.
- Die Hermes-Dumps haben unterschiedliche Source-Hashes.
- Beide Dumps enthalten keine eindeutigen Strings für `@xmldom/xmldom`, `xmldom`, `domutils`, `decode-uri-component`, `query-string`, `parse5` oder `DOMParser`.

Das ändert die Anwendbarkeit der Gruppen:

- `@xmldom/xmldom` (13 Paare): Im Lockfile bleibt der Buildpfad aufgelöst. Im IPA und OTA fehlt jedoch ein belastbarer Laufzeitnachweis. Für diese beiden ausgelieferten Varianten sind die 13 Paare daher nicht als aktive App-Funktion belegt.
- `domutils` (2 Paare): `react-native-svg` ist im Bytecode belegt. Zusätzlich enthält der Bytecode die `css-select`-Diagnosepfade. Die zwei Paare bleiben deshalb als mögliche Laufzeitabhängigkeit offen. Die konkrete Paketversion lässt sich aus minifiziertem Hermes-Bytecode allein nicht beweisen.
- `decode-uri-component` (1 Paar): Expo Router ist durch Assets, Pfade und Laufzeitmeldungen belegt. Die getrennte Helper-Identität `query-string` oder `decode-uri-component` erscheint nicht. Das Paar bleibt als indirekter Produktionspfad ungeklärt.
- Werkzeuggruppen (4 Paare): `parse5` und die Repack-Pfade sind nicht als App-Code belegt. `zod`-Symbole sind im Bytecode vorhanden, aber die App nutzt direkt `zod@4.6.7`; das OSV-Paar betrifft `zod@3.25.76` aus Werkzeugabhängigkeiten. Die vier Paare sind für den ausgelieferten App-Code nicht bestätigt.

Damit sind in den beiden geprüften Artefakten 13 `@xmldom`-Paare nicht als aktive App-Funktion belegt. Drei Paare bleiben als indirekte Produktionsrisiken offen: 2 `domutils` und 1 `decode-uri-component`. Die 13 `@xmldom`-Paare bleiben als Lockfile- und Buildumgebungsrisiko dokumentiert.

## Keychain- und Typecheck-Nachweis

- Das IPA trägt eine app-spezifische `keychain-access-groups`-Berechtigung.
- Das Profil setzt `get-task-allow` auf `false` und `aps-environment` auf `production`.
- Das belegt die Produktionssignierung und die Keychain-Gruppe. Es belegt keine Laufzeitabfrage eines konkreten Eintrags.
- `.tmp/release-check/check-status.json` meldet `typecheck: 0`, `tests: 0`, `biome: 0` und `transport: 0`.
- Die frühere Typecheck-Fehlermeldung stammt daher nicht aus dem aktuellen Abschlussstand.

## Semantische Prüfung der drei Produktionspfade

### `domutils` über `react-native-svg`

Die App nutzt `react-native-svg` an mehreren Stellen mit statischen Komponenten:

- `src/components/icons/fam-icon.tsx` nutzt `Svg`, `Circle` und `Path`.
- `src/components/ui/progress-ring.tsx` nutzt `Svg` und `Circle`.
- Rezeptkarten und Kochmodus nutzen `Svg`, `Defs`, `LinearGradient`, `Rect`, `Stop` und `Circle`.
- Auth-Icons und der OCR-Inspector nutzen weitere statische Formen.

Kein App-Entrypoint importiert `SvgXml`, `SvgCss`, `SvgUri`, `LocalSvg` oder `SvgFromXml` direkt.
Die einzige indirekte Logo-Option kommt aus `react-native-qrcode-svg`.
`src/features/household/invite-modal.tsx` übergibt dort nur `value` und `size`.
Es fehlen `logo` und `logoSVG`.
Der QR-Wert enthält einen intern erzeugten Einladungs-Link.
Er ist kein SVG- oder CSS-Dokument.

`react-native-qrcode-svg` importiert seine Logo-Komponente trotzdem statisch.
Die Bedingung `displayLogo = logo || logoSVG` verhindert ihren Aufruf in diesem Entrypoint.
Damit erreichen fremde Haushaltsdaten weder `SvgXml` noch den CSS-Parser.
`domutils.getFeed` wird von diesem Pfad nicht aufgerufen.
`removeSubsets` gehört zum CSS-Selektor-Adapter, bleibt ohne `SvgCss`-Verbrauch unaufgerufen.

### `decode-uri-component` über Expo Router

Der React-Navigation-Kern enthält einen `query-string.parse`-Pfad.
Expo Router 57 bindet für die App jedoch `build/fork/getStateFromPath-forks.js` ein.
Dieser Fork liest Suchparameter über `URLSearchParams`.
Der App-Linking-Code nutzt zusätzlich `expo-linking` und `URL`.

Relevante reguläre Eingänge sind:

- Supabase-Auth-Callbacks mit `access_token`, `refresh_token` oder Fehlerparametern.
- Einladungslinks mit dem Parameter `token`.
- iOS-Initial-URLs und spätere `url`-Events aus `expo-linking`.
- Intern erzeugte Routen mit bekannten Parametern, etwa `date`, `mealType` oder `tier`.

Der direkte `query-string.parse`-Pfad des React-Navigation-Kerns wird vom Expo-Linking-Fork nicht aufgerufen.
Im App-Code gibt es keinen direkten Aufruf von `query-string` oder `decode-uri-component`.
Die OSV-Warnung bleibt deshalb im Lockfile relevant, aber für die geprüften Linkeingänge ohne aktive Aufrufkette.

## Zusammenfassung der übrigen Audit-Kriterien

- Die 16 abhängigen Beads von `fam-aja5` sind geschlossen.
- Der historische Keychain-Lauf `docs/testing/geraetepruefungen/2026-11/fam-pbd8.2.md` meldet Offline-Zugriff, Neustart, Siri und Kontotrennung als bestanden.
- Der Lauf nennt Build 108. Er ist kein Nachweis für IPA 162 oder OTA 165.
- Supabase meldete den Tarif `free`. Leaked Password Protection bleibt deshalb ohne Tarifwechsel nicht verfügbar.
- RevenueCat TRANSFER ist laut Prüfnotizen aktiviert. Zehn Eventtypen und 46 Webhook-Tests sind belegt.
- Die Sandbox bleibt nach Marcos Vorgabe unangetastet.
- Build 162 und OTA-Quellstand 165 liefern den aktuellen Produktionsnachweis.

Ergebnis: Keine der drei Warnungen besitzt eine belegte aktive Aufrufkette aus fremden SVG-, CSS- oder URI-Daten.
Die Lockfile-Risiken bleiben dokumentiert. Ein Paket-Override oder Major-Update ist nicht begründet.

## Fam-aja5: Prüfung der drei Akzeptanzkriterien

| Kriterium | Belegter Stand | Bewertung |
|---|---|---|
| 1. Befunde technisch behoben oder widerlegt | 20 OSV-Paare bleiben. Die 13 `@xmldom`-Paare erreichen nur den Expo-/Native-Buildpfad. `image-size`, `parse5` und `zod@3` bleiben Bundler-, jsdom- oder Expo-/MCP-Pfade. Die drei Produktionsgruppen haben keine aktive Aufrufkette aus fremden SVG-, CSS- oder URI-Daten. | Für IPA 162 und OTA 165 ist keine aktive Ausnutzung belegt. Die Lockfile-Versionen bleiben als Wartungsrisiko offen. |
| 2. App-, Edge-, Typ-, Generierungs- und Keychain-Gates | `check:ios-release`, Biome, Typecheck, `check:functions`, 171 fokussierte App-Tests und 335 Funktionstests waren am 27.12. grün. `.tmp/release-check/check-status.json` meldet aktuell alle vier Statuswerte mit `0`. Die Keychain-Abnahme `fam-pbd8.2` besteht historisch für Build 108. IPA 162 belegt Produktionssignierung und eine app-spezifische Keychain-Gruppe. | Gates sind belegt. Der aktuelle IPA-Lauf beweist keine neue Keychain-Laufzeitabfrage. |
| 3. Produktionskonfiguration, begrenzter Check und Abbruchpfad | Supabase war `ACTIVE_HEALTHY`, 219/219 Migrationen waren abgeglichen, `db:check -- --remote` meldete keinen Rechteverstoß. Gateway-Ablehnungen `401`, `400`, `403 household_forbidden`, `403 ai_entitlement_missing` und `403 model_testing_unavailable` sind belegt. Der Live-Check brach beim früheren abweichenden AI-Flag ab. Der finale grüne Live-Abgleich vom 28.12. bestätigte beide Konten, den gemeinsamen Haushalt und abgelaufene Plus-/AI-Statuswerte. TRANSFER ist am 28.12. aktiv und 46/46 Webhook-Tests bestanden. | Konfiguration und Abbruchschutz sind belegt. Ein positiver Groq-Aufruf nach Zustimmung und aktivem AI-Entitlement ist nur für Build 155 dokumentiert. |

### Konkrete verbleibende Lücken

- `@xmldom/xmldom` bleibt in der lokalen Buildauflösung. Der Pfad verarbeitet Projektdateien im Native-Tooling, nicht App-Nutzdaten. Eine sichere Elternaktualisierung fehlt.
- `tar@8.2.3` wird beim Auflösen oder Bauen nativer Entwicklungswerkzeuge verwendet. Es wird nicht beim App-Start und nicht im OTA-Code verwendet. Der integrierte Wechsel erfolgte ohne Override.
- Die vier weiteren Werkzeugpaare haben keinen bestätigten App-Einstieg. Sie bleiben wegen der Lockdatei im Audit, obwohl der ausgelieferte App-Code sie nicht bestätigt.
- Supabase Advisor meldet 11 Tabellen ohne eigene RLS-Policies und 21 `SECURITY DEFINER`-Hinweise. Schemas und pgTAP belegen die gewollte Reichweite. Der Advisor bleibt damit ein Konfigurationshinweis, kein nachgewiesenes Datenleck.
- Leaked Password Protection bleibt im Free-Tarif nicht verfügbar. Eine Aktivierung hätte Nutzer- und Kostenwirkung.
- Der aktuelle positive KI-Nachweis fehlt für Build 162 und OTA 165. Build 155 belegt einen früheren erfolgreichen Groq-Aufruf.

### Begrenzter Live-Abgleich vom 28.12.2026

Der vorhandene read-only Lauf `bun scripts/qa/household-live.mjs` lief ohne Argumente.
Er nutzte ausschließlich die beiden bestehenden QA-Konten.
Er prüfte Zielprojekt, Kontorollen, gemeinsamen Haushalt und RevenueCat-Status.
Er führte keinen Kauf, Restore, Rechtewechsel, Einwilligungswechsel oder KI-Aufruf aus.

- Beide Rollen und der gemeinsame Haushalt bestanden.
- Plus war für Käufer und Mitglied abgelaufen.
- AI war für Käufer und Mitglied abgelaufen.
- Beide Konten hatten keinen eigenen Mitgliedsplan.
- Der Lauf bestand ohne Statusabweichung.
- Akte: [fam-aja5](../testing/geraetepruefungen/2026-12/fam-aja5.md).

Der Lauf bestätigt den aktuellen Normalzustand nach aktiviertem TRANSFER.
Er ersetzt keine Geräteabnahme und keinen Keychain-Lauf.
Der frühere Abbruchweg bei einem veralteten AI-Flag bleibt als historische Grenze dokumentiert.

### Zeitvergleich zur Keychain-Abnahme

`2ce12402` ist der eindeutige Abschluss-Commit von `fam-pbd8.2`.
Bis `228c61ec` blieb `src/lib/apple/shared-app-group.ts` unverändert.
Die Diff-Kette änderte keine Keychain-Gruppen oder Zugriffsgruppen.
Sie ergänzte nur Writer-Leases, SQLite-Lock-Erkennung, WAL-Checkpoint und Datenbank-Identitätsprüfung.
Siri erzwingt zusätzlich `journal_mode = WAL`.
Sichtbare Siri-Labels wechselten von „fam“ zu „Scrappy“.
Der Build-108-Keychain-Nachweis bleibt damit fachlich gültig.
Ein neuer Gerätetest ist ohne neues signiertes Artefakt nicht erforderlich.

Eine Schließung ist als Audit-Kontrollpunkt vertretbar, wenn das Audit ausdrücklich zwischen App-Laufzeitbefunden und Lockfile-Wartungsrisiken trennt. Die 20 OSV-Paare bleiben als konkrete Wartungsgrenze offen. Ein positiver KI-Nachweis für Build 162 oder OTA 165 gehört nicht zu den drei Akzeptanzkriterien und wird deshalb nicht als Abnahme behauptet. Build 155 bleibt der letzte positive KI-Nachweis.

## Direkte Eltern der 16 Produktionspaare

Die drei Produktionspfade wurden mit `bun pm why` und öffentlichen Registry-Metadaten geprüft.
Kein Pfad hat ein belegtes, kompatibles Elternupdate ohne Major-Wechsel oder Override.

| Befund | Auflösung | Elternprüfung | Ergebnis |
|---|---|---|---|
| `decode-uri-component@0.2.2` (1 Paar) | `query-string@7.1.3` → `expo-router@57.0.32` | `expo-router` endet in der 57er-Reihe bei `57.0.32`; Root verlangt `~57.0.32`. | Kein kompatibles Update. |
| `domutils@3.2.2` (2 Paare) | `css-select@5.2.2` → `react-native-svg@15.15.4` | `react-native-svg@15.16.2` ist verfügbar, behält aber `css-select: ^5.1.0`; der Befund bleibt. Das wäre zudem ein natives Paketupdate. | Nicht übernommen. |
| `@xmldom/xmldom@0.7.13` (13 Paare) | `@expo/plist@0.0.18` → `@bacons/xcode@1.0.0-alpha.32` → `@bacons/apple-targets@5.0.0` | `@bacons/apple-targets@5.0.0` ist aktuell und pinnt `@bacons/xcode` exakt. `@bacons/xcode@1.0.0-alpha.33` existiert, wäre aber ein Override außerhalb des Elternvertrags. `@expo/plist` bietet neuere Major-Versionen, nicht denselben kompatiblen Pfad. | Kein sicherer kompatibler Kandidat. |

Die Registryangaben stammen aus `bun pm view`; die Pfade stammen aus `bun pm why`.
Es gab deshalb keine Änderung an diesen Produktionsabhängigkeiten.

## Tar-Prüfung

- `tar@8.2.3` ist die integrierte und aufgelöste Version.
- Der betroffene Pfad führt über die Entwicklungswerkzeuge `cmake-js` und `@swmansion/argent`.
- `cmake-js@9.0.0` ist ebenfalls integriert.
- Der Tar-Befund ist im finalen OSV-Abgleich nicht mehr enthalten.
- Es gibt keinen Override und keinen nativen Zusatz.

## Prüfungsergebnis

- `check:functions`: BESTANDEN.
- `bun run typecheck`: BESTANDEN, Exit-Code 0.
- `bun run check`: BESTANDEN, 1.760 Dateien geprüft.
- `website/worker.test.ts`: BESTANDEN, 1 Suite und 7 Tests über `bun run test website/worker.test.ts`.
- `src/lib/telemetry/telemetry.test.ts` und `src/lib/observability/providers/sentry.test.ts`: BESTANDEN, zusammen mit der Website-Suite 3 Suiten und 24 Tests.
- Wrangler-Dry-Run: BESTANDEN, `bun x wrangler deploy --config wrangler.jsonc --dry-run --no-bundle`.
- Der Dry-Run las 29 Dateien und beendete sich vor Upload und Veröffentlichung.
- `typecheck`: AKTUELL BESTANDEN laut `.tmp/release-check/check-status.json` (`typecheck: 0`).
- Ein früher Zwischenlauf meldete einen Fehler im parallelen Sentry-Entwurf.
- Dieser Zwischenlauf gehört nicht zum aktuellen Abschlussstand.
- Kein gezielter App-Test wurde gestartet.

## Supabase-Passwortschutz

Der Connector meldet den Organisationstarif `free`.
Supabase dokumentiert Leaked Password Protection als Pro-Funktion.
Die Funktion nutzt die Pwned Passwords API von HaveIBeenPwned.
Eine Aktivierung ohne Tarifwechsel steht daher nicht zur Verfügung.

Quellen:

- [Supabase Password Security](https://supabase.com/docs/guides/auth/password-security)
- [Supabase Pricing](https://supabase.com/pricing)
- [OSV Querybatch API](https://api.osv.dev/v1/querybatch)

## Reichweite und Grenzen

- Die Prüfung erfasst Lockfile-Versionen und Advisory-Zuordnung.
- Sie beweist keine tatsächliche Ausführung eines betroffenen Werkzeugpfads.
- Der Produktionsgraph enthält indirekte Parser-Abhängigkeiten.
- OSV meldete für den Kandidaten keine fehlenden Versionen.
- Die drei Produktionsgruppen bleiben als Lockfile-Befunde bestehen. Ihre aktive Nutzung aus fremden SVG-, CSS- oder URI-Daten ist in IPA 162 und OTA 165 nicht belegt.

## Nachtrag Sentry-Prüfung

- `bun run typecheck`: BESTANDEN, Exit-Code 0, nach Korrektur von `SpanJSON.data`.
- Gezielte Sentry- und Telemetrie-Prüfung: BESTANDEN, 17 Tests in zwei Suites.
- Biome für die betroffenen Dateien: BESTANDEN, Exit-Code 0.
- Echte `@sentry/core`-Transportprüfung: BESTANDEN, ein lokaler abgefangener
  Envelope, kein externer Versand.
- Der korrigierte Entwurf steht in `src/lib/observability/providers/sentry.ts`.
