## 2026-12-23 11:41:15 UTC · Codex · fam-nh70 · Installation über den Altbestand

Die Wiederholung betrifft den ursprünglichen iPhone-12-mini-Simulator mit iOS 26.2. OrbStack meldet seit 11:39 UTC den Zustand „Stopped“.

- Vorlauf [fam-ouhz](fam-ouhz.md) am 23.12.2026 um 10:25:19, 10:27:02 und 10:28:35 UTC. Der Start scheiterte beim Lesen der Sitzung.
- Der Nachtrag um 10:42:05 UTC korrigiert die früheren Serverangaben. Expo verwendete bereits dort die gehostete Adresse.
- Abgleich mit Beads, Git-Verlauf, [Freigabeübersicht](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md) und [GitHub-Lauf 51300844936](https://github.com/goldjunge91/fam/actions/runs/51300844936).
- Gemeinsamer Stand für alle nachfolgenden Prüfungen. Version 1.0 (1), Profil `development-local`, Commit `c43482ad0798186aeeb82d4635cb641919562286`.
- Artefakt 17651107902. Keine lokalen App-Codeänderungen. Kein TestFlight-Build auf diesem Simulator.
- Bestehende Installation, ursprüngliche Kontorolle und Herkunft der Sitzung unbekannt. Kein Abmelden, Zurücksetzen oder Löschen von App-Daten.
- Ausschließlich gehostete Supabase als Ziel. Version des entfernten Auth-Dienstes unbekannt. Keine Anmeldung mit Testdaten. Kein Kauf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| OrbStack anhalten und Status prüfen | Kein lokaler Server im Test | OrbStack gestoppt. Auf Port 54321 lauscht kein Dienst. | BESTANDEN | Status vor und nach Installation geprüft. |
| Archiv prüfen, über bestehende App installieren und ausführbare Datei vergleichen | Neuester Simulator-Build installiert | SHA-256 stimmt. Ausführbare Datei vorher und nachher identisch mit dem GitHub-Paket. | BESTANDEN | simctl und Dateivergleich. Wiederholung desselben Builds. |
| Datenpfad vor und nach Installation vergleichen | Altbestand nachvollziehbar | Pfadvergleich ungleich. Im aktuellen Ordner liegen 122 ältere Dateien unter Application Support. | BESTANDEN | Dateimetadaten vor App-Start. 18 ältere Dateien mit Speicherbezug. Kein Beleg für die Unversehrtheit einzelner Sitzungsdaten. |

## 2026-12-23 11:43:29 UTC · Codex · fam-nh70 · Remote-Konfiguration, Start und Wiederholung

- Gleicher Simulator und Build wie oben. Metro lieferte das JavaScript von `c43482ad` über Port 8081. Kein separates Update ausgewählt.
- Die Entwicklerkonfiguration erzwingt die Einführung. Der Fehler erscheint davor. Konto und Rolle bleiben unbekannt.
- Der Test prüft das Lesen der vorhandenen Sitzung. Eine erfolgreiche Verbindung zum Auth-Dienst ist damit nicht belegt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| JavaScript vorladen und Supabase-Ziel prüfen | Nur das verknüpfte gehostete Ziel | HTTP 200, 31.395.379 Bytes. Eine öffentliche Supabase-URL, passend zum verknüpften Projekt. | BESTANDEN | Metro-Verbindung der App bestätigt. OrbStack meldet weiterhin Stopped. |
| App öffnen und Start abwarten | Anmeldung oder nutzbare App | 11:43:20 UTC. „App konnte nicht gestartet werden“. Metro meldet eine unlesbare gespeicherte Supabase-Sitzung. | FEHLGESCHLAGEN | Agent Device und local-supabase-session-storage.ts:126. Die Meldung allein erklärt die Ursache nicht. |
| „Erneut versuchen“ drücken | Anmeldung oder nutzbare App | 11:43:29 UTC. Gleiches Fehlerbild mit sechs sichtbaren Elementen. | FEHLGESCHLAGEN | Keine Änderung nach der Eingabe. Keine Daten gelöscht. |

## 2026-12-23 11:45:18 UTC · Codex · fam-nh70 · Kaltstart und Fehlerquelle

- Gleicher Altbestand, gleiche Remote-Konfiguration und Metro 8081. App-Prozess beendet und über den Entwicklungsclient neu gestartet.
- Sichtprüfung über Agent Device. Auswertung der Fehlerklasse über die lokale Entwicklungsverbindung. Keine Sitzungsinhalte übernommen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 11:44 UTC. App-Prozess beenden und neu starten | Anmeldung oder nutzbare App | Nach vollständigem Download erscheint dieselbe Startmeldung. „Erneut versuchen“ ändert die Ansicht auch nach dem Neustart nicht. | FEHLGESCHLAGEN | OrbStack weiterhin gestoppt. Kein Beleg für einen Fehler des entfernten Dienstes. |
| Ursprüngliche Fehlermeldung im Diagnoseprotokoll suchen | Technische Ursache sichtbar | Erste Diagnoseverbindung kam nicht zustande. Das iOS-Protokoll lieferte keinen passenden Eintrag. | BLOCKIERT | Werkzeugbefund. Die Wiederholung folgt in der nächsten Zeile. |
| Lokale Entwicklungsverbindung mit Metro herstellen und Fehlerklasse prüfen | Ursache der allgemeinen Meldung eingrenzen | Die App meldet wiederholt CryptoKitError-Fehler 3 und ERR_UNEXPECTED beim Laden der gespeicherten Sitzung. | BESTANDEN | Der konkrete Auslöser im Altbestand bleibt offen. Keine Schlüssel oder Sitzungsdaten ausgelesen. |

Der [Sitzungsspeicher](../../../src/lib/storage/local-supabase-session-storage.ts#L109) meldet den Lesefehler.
Der [Sitzungsstart](../../../src/features/auth/session-provider.tsx#L119) lädt zuerst den lokalen Stand.
Die [Startnavigation](../../../src/features/navigation/root-navigator.tsx#L60) zeigt bei einem Fehler die Ersatzansicht.
Der Fehler betrifft nachweislich diesen Altbestand. Die Prüfung deckt TestFlight 153 und andere Installationen nicht ab.

## 2026-12-23 11:57:23 UTC · Codex · fam-nh70 · Reparatur und Start mit unverändertem Altbestand

- Ursprünglicher iPhone-12-mini-Simulator, iOS 26.2. Agent Device, simctl und SHA-256-Dateivergleich.
- Version 1.0 (1), Profil `development-local`, Commit `c43482ad` mit lokaler JavaScript-Reparatur über Metro 8081. Kein separates Update.
- Nur gehostete Supabase, Version des Auth-Dienstes unbekannt. OrbStack gestoppt. Ursprüngliches Konto und Rolle unbekannt. Keine Anmeldung oder Käufe.
- Vergleich mit dem Fehler um 11:45:18 UTC. Keine Neuinstallation, keine Abmeldung und kein Zurücksetzen.
- Vor dem Start erfasste ich Größe und SHA-256 von 139 Dateien. Der Vergleich umfasst Documents, Application Support und die gemeinsame App-Gruppe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Metro starten und Paket vorladen | Lokale Reparatur und verknüpftes Remote-Projekt | Erste Verbindungen vor Serverstart scheiterten. Danach HTTP 200, 31.396.862 Bytes, ein passendes Ziel und Schlüsselpräfix v2. | BESTANDEN | Vorübergehender Werkzeugstart. Kein lokaler Supabase-Dienst. |
| 11:56:20 UTC. App starten | Einführung oder Anmeldung statt Startfehler | „Willkommen“ mit „Weiter“. Keine Startmeldung. | BESTANDEN | Die Entwicklungskonfiguration erzwingt die Einführung. |
| Zweimal „Weiter“, „Jetzt starten“, dann „Ich habe schon ein Konto“ | Anmeldeformular erreichbar | 11:56:57 UTC. „Anmelden“, E-Mail und Passwort sichtbar. | BESTANDEN | Keine Eingabe. Kein Zugriff auf private Kontoinhalte. |
| Prozess beenden und Dateistand vergleichen | Lokale Kontodaten und Sitzung bleiben erhalten | 139 von 139 Pfaden vorhanden. Alle acht geprüften Dateien zum Konto, zur Datenbank und zur Sitzung bytegleich. | BESTANDEN | Drei Dateien zu `fam-v2.db` einschließlich Schreibprotokoll und gemeinsamem Speicher. Zwei Konto-MMKV-Dateien und drei AsyncStorage-Dateien. |

Andere Dateien änderten sich, darunter Geräteeinstellungen, Metriken und Expo-Dateien.
Der Vergleich umfasst keine Schlüsselbundinhalte. Er belegt keine erfolgreiche Anmeldung oder Synchronisierung.
Die Prüfsummen und Dateinamen mit Kontobezug bleiben lokal.

## 2026-12-23 11:58:00 UTC · Codex · fam-nh70 · Zweiter Kaltstart mit dem Altbestand

- Ursprünglicher iPhone-12-mini-Simulator, iOS 26.2. Agent Device, simctl und SHA-256-Dateivergleich.
- Version 1.0 (1), Profil `development-local`, Commit `c43482ad` mit lokaler JavaScript-Reparatur über Metro 8081. Kein separates Update.
- Nur gehostete Supabase, Version des Auth-Dienstes unbekannt. OrbStack gestoppt. Ursprüngliches Konto und Rolle unbekannt. Keine Anmeldung oder Käufe.
- Wiederholung nach vollständigem Prozessende im vorigen Lauf. Vergleich mit demselben Ausgangsbestand vor dem ersten Start.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 11:57:33 UTC. App erneut öffnen | Kein Startfehler | „Willkommen“ mit „Weiter“. Metro lieferte das Paket erneut. | BESTANDEN | Kein neuer Entschlüsselungsfehler in der Oberfläche. |
| Zweimal „Weiter“, „Jetzt starten“ und „Ich habe schon ein Konto“ wählen | Anmeldung erreichbar | Um 11:58 UTC zeigt die App das Anmeldeformular. | BESTANDEN | App bleibt dort geöffnet. |
| Dateien während der Anmeldung vergleichen | Datenbank, Kontospeicher und Sitzungsdateien unverändert | 139 von 139 Pfaden vorhanden. Dieselben acht Dateien stimmen erneut bytegenau überein. | BESTANDEN | SHA-256 und Größe. Kein Einblick in Inhalte. Keine Anmeldung mit dem ursprünglichen Konto. |

### Ergänzende automatisierte Prüfungen am 23. Dezember 2026

- Die neuen Tests scheiterten zunächst mit dem alten Code. Nach der Reparatur bestanden die 40 gezielten Tests.
- Der vorübergehende Rückbau führte zu acht erwarteten Fehlern. Nach Wiedereinbau bestanden alle 58 Tests einschließlich Abmeldung.
- Prüfumfang unter Jest mit simulierten Speicherzugriffen und Auth-Ereignissen. Kein echter Kontowechsel auf dem Simulator.
- `local-supabase-session-storage.test.ts` prüft alte Sitzungen, fehlende Schlüssel, vorübergehende Lesefehler und die Trennung der Projekte.
- `session-provider.test.tsx` prüft gesperrte Daten, erneute Anmeldung, Kontowechsel und fehlgeschlagene Bereinigung.
- `remote-client.test.ts` und `sign-out.test.ts` prüfen den Client und die reguläre Abmeldung.
- `bun run typecheck`, `bun run check` und `git diff --check` bestanden. Keine vollständige Testsuite und keine GitHub-Prüfung.
- TestFlight 153 enthält diese lokale Änderung nicht. Die Herkunft der beschädigten Sitzung bleibt unbekannt.
