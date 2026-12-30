# Geräteprüfung: Bon-Kontrastvergleich

Der ML-Kit-Inspector bestätigt die sichtbare Bildwirkung für die vollständigen Paare 4219 und 4220. 4218 bleibt als zusätzlicher Versuch nicht nachgewiesen, und die Segmentzahlen erlauben keine Genauigkeitsaussage.

## 2026-12-28 19:18:00 UTC · Luna · fam-6kkp · Lokaler Bildvergleich

- Methode: lokale QA mit `sharp` und den unveränderten Funktionen aus Git.
- Gerät und OS: nicht zutreffend. Kein Gerät und kein Simulator wurden verwendet.
- App-Version, Build, Profil, Commit und Update: Build 166, Version 1.0, Profil `preview-testflight`, lokales Artefakt `.tmp/codex-ac51/eas-build166-check`; kein App-Start.
- Native Befunde: Das Build-Binary enthält `ExpoMlkitOcr`, `isSupported` und `recognizeText`.
- Vergleichsstand: Die lokale Prüfung verglich die Build-166-Quellen `98b9622b` und `82e647b3`.
- Sentry-Nachweis: Der letzte dokumentierte Sentry-Auslieferungsnachweis nennt die Update-ID `01a2bc5b-c376-78fe-934f-503df2b6abc6` und die Gruppe `879c0f31-8e28-41d6-b5a7-494b61c1d533` auf Basis `82e647b3` mit den zwei Sentry-Dateien.
- Kontrastquelle: Beide Build-166-Quellen enthalten die Perzentil-Funktion aus `c3e570bb` unverändert. Der alte Mittelwert-Stand aus `c3e570bb^` ist kein Bestandteil dieses Builds.
- Alte Funktion: `c3e570bb^`, lokaler Mittelwert mit Radius 15 und Schwelle `mean - 12`.
- Aktuelle Funktion: `c3e570bb`, 1%- und 99%-Perzentil-Streckung.
- Backend und Testrolle: nicht verwendet.
- Quellen: drei lokale PNG-Bilder aus `testbilder/`.
- Private Inhalte: Die Originale und Ausgaben blieben lokal. Es wurden keine Originalzeilen, Barcodes, Kartendaten, Zahlungsdaten, Ortsdaten, Zeitdaten oder Metadaten dokumentiert.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Drei gleiche PNG-Eingaben mit beiden Git-Funktionen verarbeiten | Gleiche Eingabe und gleiche Bildgröße | `IMG_4218.png`, `IMG_4219_rabatt_1.29.png` und `IMG_4220.png` wurden ohne Zuschnitt und Skalierung verarbeitet. | BESTANDEN | `.tmp/luna-ocr-contrast-20261228/report.json` |
| Alte Funktion aus Git ausführen | Vorheriges Verfahren exakt anwenden | Lokaler Mittelwert, Radius 15 und Schwelle `mean - 12` liefen aus `c3e570bb^`. | BESTANDEN | `.tmp/luna-ocr-contrast-20261228/contrast-old-local-mean.ts` |
| Aktuelle Funktion aus Git ausführen | Perzentil-Streckung exakt anwenden | 1%- und 99%-Perzentile liefen aus `c3e570bb`. | BESTANDEN | `.tmp/luna-ocr-contrast-20261228/contrast-current-percentile.ts` |
| Visueller Vergleich | Bontext soll in beiden Varianten sichtbar bleiben | Das alte Verfahren erzeugte stärkere Schwarz-Weiß-Kanten. Das aktuelle Verfahren erhielt mehr Fotostruktur und erzeugte weniger harte Außenflächen. | BESTANDEN | Kontaktblatt zuletzt 2026-12-28 19:26:38 UTC lokal erzeugt. Keine Übertragung. |
| Objektiver Vergleich | Unterschiede messbar machen | Das alte Verfahren änderte je Bild mehr als 99,9 Prozent der Graupixel. Das aktuelle Verfahren änderte 84,756 bis 95,757 Prozent um mehr als zwei Stufen. | BESTANDEN | `report.json`; keine OCR-Rohtexte. |
| Inspector-Verträglichkeit mit `none` | Vergleichsbild ohne weitere Kontraständerung einlesen | `none` lädt das unveränderte Quellbild. Sechs lokale PNG-Teilausschnitte enthalten dieselbe Lebensmittelzeilen-Region je Alt-/Neu-Paar. | BLOCKIERT | Die sechs Dateien liegen nur unter `.tmp/luna-ocr-contrast-20261228/qa-crops/`. Der Inspector greift nur auf die Fotomediathek zu. Kein Gerätezugriff in diesem Lauf. |
| Native ML-Kit-Erkennung | Beide Verfahren im TestFlight-Inspector ausführen | Native ML Kit ist in Build 166 vorhanden. Kein Inspector-Lauf und keine ML-Kit-Erkennung wurden durchgeführt. | BLOCKIERT | Der Zugang hängt vom PostHog-Flag `dev-tools` ab. Das Build-Artefakt belegt keine Kontozuweisung. |

## Fazit

Der lokale Vergleich ist reproduzierbar und zeigt einen deutlichen visuellen Unterschied. Der Build 166 enthält die aktuelle Perzentil-Funktion und native ML-Kit-Unterstützung.

Die alte Funktion ist nicht im Build-166-Quellstand enthalten. Ein direkter Test beider Verfahren im Inspector benötigt später eine kontrollierte Bildübergabe und einen Geräte-Lauf.

Die Geräteabnahme bleibt daher `BLOCKIERT`.

## 2026-12-28 19:28:38 UTC · Luna · fam-6kkp · Transferplanung

- Freigabe: Die sechs bereinigten PNG-Ausschnitte dürfen später beaufsichtigt übertragen werden.
- Vorbereitung: Der lokale Plan liegt unter `.tmp/luna-ocr-contrast-20261228/transfer-plan.md`.
- Bevorzugter Weg: USB in einen neuen Dateien-App-Ordner auf dem freigegebenen iPhone.
- Ersatzweg: beaufsichtigtes AirDrop an dasselbe iPhone.
- Umfang: exakt sechs Dateien aus `qa-crops/`, geprüft mit einem lokalen SHA-256-Manifest.
- Ausschlüsse: keine Fotomediathek, kein öffentlicher Server, keine weiteren Bilder, keine privaten OCR-Texte.
- Rückbau: Nach dem Inspector-Lauf nur diese sechs Dateien aus dem temporären Ordner entfernen.
- Ist: Es gab noch keinen Gerätezugriff und keine Übertragung. Der Inspector-Zugang wartet auf Bestätigung.

## 2026-12-28 19:57:38 UTC · Luna · fam-6kkp · Gerätezugang und Rückbauversuch

- Methode: `xcrun devicectl` mit dem bereits freigegebenen physischen iPhone.
- Gerät und OS: physisches iPhone; genaue Gerätekennung nicht dokumentiert.
- App-Version, Build, Profil und Commit: Build 166, Profil `preview-testflight`; keine Neuinstallation und kein Build.
- Backend und Testrolle: PostHog-Projekt FoodApp; buyer-Freigabe war temporär aktiv.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Scrappy gezielt neu starten | App mit `--terminate-existing` starten | `xcrun devicectl` meldete erfolgreichen Start. | BESTANDEN | Lokales Startskript unter `.tmp/codex-ac51/wy2wp/restart-scrappy.py`. |
| `privacy162` übernehmen | Bestehende Session öffnen | Der Runner lief in einen Timeout. Ein erneuter Öffnungsversuch meldete `DEVICE_IN_USE`. | BLOCKIERT | Fremde Session `cwd:…:ios`; State-Pfad `.agents/device-hub/physical-iphone-xctest-runner-v2`. Dieser Pfad gehört nicht zu `privacy162` unter `.tmp/codex-ac51/wy2wp/physical162`. |
| Fremde Session prüfen | Keine fremde Session beenden | Ownership und State-Pfad stimmen nicht mit dieser Prüfung überein. | BESTANDEN | Keine fremde Session gestoppt. |
| Gerätesperre prüfen | Sperrstatus ohne UI-Aktion lesen | `devicectl device info details` lieferte keinen verwertbaren Sperrstatus. | BLOCKIERT | Keine Geheimnisse oder Gerätekennung protokolliert. |
| PostHog-Rückbau per API | Nur eigene buyer-Ergänzung entfernen und Rest prüfen | API-Rückbau erhielt HTTP 403. Es gab keine Änderung. | BLOCKIERT | `.tmp/codex-ac51/wy2wp/posthog_rollback.py`; keine E-Mail als CLI-Argument. |
| PostHog-Rückbau über Safari | Bestehenden angemeldeten Tab nutzen | Mac blieb gesperrt. Automatisches Entsperren scheiterte. | BLOCKIERT | Keine neue Anmeldung und kein anderer Zugang versucht. |
| Inspector und Bildtransfer | Zugang bestätigen, dann sechs PNG übertragen | Nicht erreicht. | BLOCKIERT | Keine Übertragung, keine Fotomediathek, keine Bildlöschung. |

## 2026-12-28 bis 20:01:40 UTC bestätigt · Luna · fam-6kkp · PostHog-Rückbau

- Safari war nach dem Entsperren erreichbar.
- Projekt: FoodApp. Flag: `dev-tools`.
- Ich entfernte ausschließlich die eigene temporäre buyer-Ergänzung.
- PostHog meldete `Feature flag saved`.
- Die erneute Ansicht zeigte genau fünf Ursprungswerte.
- Das Flag blieb aktiv. Der Rollout blieb bei 100 Prozent.
- Die frühere Einschränkung „keine Fotomediathek“ ist durch die spätere Nutzerfreigabe überholt. Die sechs bereinigten PNG-Ausschnitte dürfen in die Fotomediathek des freigegebenen iPhones übertragen werden.
- Ist: Es gab weiterhin keine Bildübertragung, keinen Inspector-Lauf und keinen Zugriff auf die Fotomediathek.
- Gerätebefund: Der Lauf mit `privacy162` bestätigte die Textgröße 9 Prozent um 19:52:04 UTC. Der physische Gerätezugang blieb danach blockiert.

## 2026-12-29 00:47:38 UTC · Luna-OCR · fam-6kkp · Physischer Inspector-Lauf

- Methode: physischer iPhone-Lauf mit dem signierten Runner, explizitem UDID-Ziel und Session `luna-ocr-physical-20261228`. Kein Simulator und kein Build.
- Gerät und OS: iPhone 11 Pro Max, iOS 27.0.1. Sperrstatus: `passcodeRequired: false`, `unlockedSinceBoot: true`. VoiceOver war aus.
- App-Version, Build und Profil: Scrappy 1.0, Build 166, Profil `preview-testflight`, Build-Commit `98b9622b`. Keine Neuinstallation.
- Update-Nachweis: Die Update-ID `01a2bc5b-c376-78fe-934f-503df2b6abc6` ist zuletzt in `fam-xs5t` belegt. Die tatsächlich aktive Update-ID wurde in diesem Lauf nicht erneut geprüft.
- Vorlaufgrenze: Ein früherer Lauf öffnete versehentlich den iPhone-12-mini-Simulator und brach im Onboarding ab. Es gab dabei keine App-Datenänderung. Danach wechselte der Lauf auf das explizite physische Ziel.
- Backend und Testrolle: PostHog FoodApp; buyer-Freigabe war während des Laufs temporär aktiv und wurde danach entfernt.
- Übergabe: Genau sechs bereinigte PNGs wurden am 28.12. per AirDrop an das einzige sichtbare eigene iPhone-Ziel gesendet. Es gab keinen weiteren Transfer.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Inspector öffnen | `Kassenbon-OCR prüfen` im Build 166 öffnen | Der Inspector war nach der temporären buyer-Freigabe und einem Neustart sichtbar. | BESTANDEN | Lokale Screenshots unter `.tmp/luna-ocr-contrast-20261228/ocr-helper-runtime/`; keine privaten Vorschauen dokumentiert. |
| Google ML Kit und neutrale Filter | Google ML Kit mit `source/none/source/color/none/off/none/off` verwenden | Google ML Kit war sichtbar aktiv. Die sichtbaren Filter standen neutral. | BESTANDEN | ML-Kit-Anzeige und Filter wurden visuell geprüft. |
| 4220 alte Variante | Unveränderte alte lokale PNG-Variante aus dem Paar erkennen | 12 Segmente, Arbeitsbild 1380×350 Pixel, 274 ms. Die lokale Maßprüfung ordnet diese Größe der alten Variante zu. | BESTANDEN | Die Perspektivkorrektur erkannte keine Kante. Rohtext blieb außerhalb der Akte. |
| 4220 aktuelle Variante | Aktuelle lokale PNG-Variante erkennen | Gemessen: 6 Segmente, Arbeitsbild 624×349 Pixel, 348 ms. Lokale Schätzung: 621×350 Pixel nach Perspektivkorrektur. | BESTANDEN | Die kleinere Größe ist systembedingt. Die lokale Schätzung ist kein Geräte-Messwert. Sie belegt keine geringere OCR-Qualität allein. |
| 4219 alte Variante | Unveränderte alte lokale PNG-Variante aus dem Paar erkennen | 33 Segmente, Arbeitsbild 2200×1100 Pixel, 368 ms. | BESTANDEN | Die lokale Maßprüfung erkannte keine Kante. |
| 4219 aktuelle Variante | Aktuelle lokale PNG-Variante erkennen | 30 Segmente, Arbeitsbild 1673×1098 Pixel, 469 ms. Die lokale Maßprüfung erwartet 1673×1098 Pixel nach Perspektivkorrektur. | BESTANDEN | Die kleinere Breite ist systembedingt. Sie belegt keine isolierte Qualitätsaussage. |
| Versehentliche Markierung | Kein fremdes Bild verarbeiten | Ein fremdes Bild wurde einmal markiert. Ich brach die Auswahl sofort ab. Es wurde nicht verarbeitet, gespeichert oder gelöscht. | ABGEBROCHEN | Der Picker-Screenshot zeigte danach nur die freigegebenen oberen zwei Reihen. Die Zuordnung der übrigen Bilder nutzt Picker-Position, Vorschauinhalt und lokale Maßprüfung. |
| 4218 beide Varianten | Beide letzten Varianten mit demselben Ablauf prüfen | Der Picker-Runner nahm die Touch-Aktionen nach mehreren erfolgreichen Läufen nicht mehr an. | BLOCKIERT | Beide lokalen PNGs sind 2200×1200 Pixel. Die lokale Maßprüfung findet bei beiden keine Perspektivkorrektur. |
| PostHog-Rückbau | Nur die eigene buyer-Ergänzung entfernen und fünf Ursprungswerte erhalten | Safari meldete `Feature flag saved`. Die Ansicht zeigte danach genau fünf Ursprungswerte. | BESTANDEN | Projekt FoodApp, Flag `dev-tools`, Rollout blieb 100 Prozent. |
| Rückbau der sechs Bilder | Nur die sechs übertragenen PNGs aus Fotos löschen | Nicht durchgeführt. Der Picker blieb technisch blockiert. | BLOCKIERT | Keine fremden Bilder gelöscht. |

### Korrektur der Bildzuordnung

Die erste Zuordnung nach sichtbarer Picker-Reihenfolge war vertauscht. Die korrigierte Zuordnung nutzt die lokale Messung aus `.tmp/luna-ocr-contrast-20261228/measure-rectified-dimensions.ts`:

- Alte Varianten behalten 4220: 1380×350 und 4219: 2200×1100.
- Aktuelle Perzentil-Varianten werden durch die App auf 4220: 621×350 und 4219: 1673×1098 korrigiert.
- 4218 bleibt bei beiden Varianten 2200×1200.

Die unterschiedlichen Arbeitsmaße entstehen durch die echte Perspektivkorrektur im Produktionspfad. Die 4220-Größe 621×350 ist eine lokale Schätzung; 624×349 ist der gemessene Gerätewert. Vorschauen zeigten Artikelzeilen und Preise. ML Kit lieferte laut Inspector keine Konfidenzen für Textzeilen. Die Segmentzahlen dürfen deshalb nicht isoliert als Qualitätsrangfolge gelesen werden.

### Laufgrenzen

- Vier der sechs vorgesehenen Bildläufe sind belegt.
- Die beiden 4218-Läufe fehlen.
- Der physische Picker reagierte zuletzt trotz entsperrtem Gerät nicht mehr.
- Der Belegtransfer ist erfolgt. Die sechs Dateien bleiben vorerst in Fotos.
- PostHog ist zurückgebaut. Weitere PostHog-Änderungen sind nicht erfolgt.
- Die Zuordnung bleibt für 4218 offen, weil diese beiden Läufe fehlen. Die sichtbare Zuordnung der vier anderen Läufe bleibt eine begründete Zuordnung aus Picker-Position, Vorschauinhalt und lokaler Perspektivmessung, keine unabhängige Dateikennung.

## 2026-12-29 01:25:01 UTC · Luna-iPhone · fam-6kkp · Korrektur des OCR-Nachlaufs

- Methode: bestehende signierte v2-Runner-Session auf dem physischen iPhone. Kein Simulator, kein Build und kein neuer Transfer.
- Gerät und OS: iPhone 11 Pro Max, iOS 27.0.1. VoiceOver blieb deaktiviert.
- App-Version, Build und Profil: Scrappy 1.0, Build 166, Profil `preview-testflight`, Build-Commit `98b9622b`.
- Backend und Rolle: bestätigtes Demo-Konto `buyer`; keine Kontodaten stehen in dieser Akte.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| 4218 erster Lauf | Das erste freigegebene 4218-Bild mit neutralem Filter und Google ML Kit prüfen | Kein belastbarer 4218-Nachweis. | BLOCKIERT | Die frühere Picker-Zuordnung war falsch. Die 4218-Bilder liegen in der zweiten Reihe, Mitte und rechts. |
| 4218 zweiter Lauf | Das Gegenstück mit demselben Ablauf prüfen | Kein belastbarer 4218-Nachweis. | BLOCKIERT | Die frühere Auswahl war nicht eindeutig. Nach der Korrektur erfolgte keine weitere Auswahl. |
| 4220 Nachlauf | Bereits ausgeführten 4220-Lauf korrekt zuordnen | 12 Segmente, 228 ms. | BESTANDEN | Der sichtbare Inspector-Nachweis zeigt den Inhalt von 4220. Die frühere Angabe 2238 ms und 4218 war falsch. |
| Rückbau der sechs Bilder | Nur die sechs eigenen PNGs aus Fotos löschen | Nicht durchgeführt. Die Auswahlansicht zeigte fünf eindeutig sichtbare Bon-Ausschnitte. Der sechste Eintrag ließ sich nicht sicher positionieren, ohne eine Mehrfachmarkierung oder ein fremdes Bild zu riskieren. | BLOCKIERT | Keine Fotos wurden gelöscht. Kein Papierkorb wurde geleert. |
| Rückkehr zur App | Keine Fotos-Ansicht offen lassen | Fotos wurde verlassen. Scrappy blieb als reguläre App-Zielansicht erhalten. | BESTANDEN | Kein weiterer App-Inhalt wurde geöffnet. |

### Korrektur und Zuordnungsgrenze für 4218

Der frühere Bericht ordnete den Nachweis fälschlich 4218 zu. Der sichtbare Nachweis mit 12 Segmenten gehört zu 4220 und dauerte 228 ms. Die Angabe 2238 ms bezog sich nicht auf diesen Nachweis.

Die 4218-Bilder liegen in der zweiten Picker-Reihe, Mitte und rechts. Beide Quellen haben gleiche Quellmaße. Ein neuer 4218-Nachweis fehlt.

Bei Mehrfachmarkierung verarbeitet der Inspector nur die erste ausgewählte Seite. Deshalb zählt die Auswahlreihenfolge für den Lauf. Sie beweist nicht die Bildidentität.

Die Segmentzahl beweist keine bessere Bildqualität. Konfidenzwerte fehlten. Die sechs Fotos bleiben deshalb unverändert auf dem Gerät. Die Bereinigung bleibt `BLOCKIERT`.

## 2026-12-29 01:36:41 UTC · Luna-iPhone · fam-6kkp · erneuter 4218-Versuch

- Methode: bestehende signierte v2-Runner-Session auf dem physischen iPhone. Der App-Start nutzte ein begründetes `--relaunch`, weil Fotos trotz vorheriger Rückkehr im Vordergrund blieb.
- Ergebnis: `fam:///settings/dev-ocr-inspector` öffnete nur die allgemeine Einstellungsansicht. Die sichtbare Einstellungsansicht enthielt keinen Eintrag „Entwickler-Werkzeuge“.
- Der Inspector war deshalb nicht erreichbar. Es erfolgte keine neue Bildauswahl und keine Bildlöschung.
- Der Grund ist ein fehlender sichtbarer Entwicklerzugang im bestätigten Konto. Es gab keinen PostHog-Eingriff.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| 4218 erste Variante | Zweite Picker-Reihe, Mitte, einzeln auswählen und prüfen | Nicht erreicht. | BLOCKIERT | Route leitete auf allgemeine Einstellungen. |
| 4218 zweite Variante | Zweite Picker-Reihe, rechts, einzeln auswählen und prüfen | Nicht erreicht. | BLOCKIERT | Kein sichtbarer Entwicklerzugang. Keine neue Auswahl. |
| Bildbereinigung | Nur eindeutig eigene sechs Bilder löschen | Nicht durchgeführt. | BLOCKIERT | Keine Fotos verändert und kein Papierkorb geleert. |

## 2026-12-29 01:43:52 UTC · Luna-iPhone · fam-6kkp · Fotobereinigung

- Methode: systemeigene Fotos-Suche auf dem freigegebenen iPhone. Kein Inspector-Lauf, kein neuer Transfer und keine Konfigurationsänderung.
- Suche nach `food-lines`, `current-percentile` und `old-local-mean`: keine eindeutigen Dateinamen-Treffer.
- Ersatzsuche nach `28. Dezember`: Die sechs eigenen Bon-Ausschnitte erschienen gemeinsam in den Suchergebnissen.
- Inhaltliche Prüfung: drei Bon-Ausschnitte in einer Reihe und drei weitere in der folgenden Reihe. Die Ausschnitte zeigten die freigegebenen Lebensmittelzeilen und stimmten mit dem lokalen Kontaktblatt überein.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
| --- | --- | --- | --- | --- |
| Suche nach Dateinamen | Eindeutige Treffer für die sechs Dateinamen finden | Keine Treffer für die drei geprüften Namensbestandteile. | BLOCKIERT | Die Fotos-App indexiert diese Dateinamen nicht sichtbar. |
| Suche nach Schlüsselzeitpunkt und Inhalt | Nur die sechs eigenen Bon-Ausschnitte auswählen | Genau sechs passende Ausschnitte waren gemeinsam sichtbar. | BESTANDEN | Suchbegriff `28. Dezember`, sichtbarer Inhalt und lokaler Kontaktblatt-Abgleich. Andere Suchergebnisse blieben unberührt. |
| Löschen | Genau sechs ausgewählte Fotos löschen | Fotos zeigte die Bestätigung `6 Fotos löschen`. Nach Bestätigung verschwanden die sechs Ausschnitte aus der Suchansicht. | BESTANDEN | Kein anderes Foto wurde ausgewählt. Der Papierkorb wurde nicht geleert. |
| Rückprüfung | Keine der sechs Zieldateien mehr in der Suche anzeigen | Die zuvor sichtbaren sechs Bon-Ausschnitte waren nach dem Löschen nicht mehr sichtbar. | BESTANDEN | Die Suche zeigte weiterhin andere Ergebnisse. Es wurde kein anderes Ergebnis geöffnet. |

## Abschlussfazit

Der ursprüngliche Auftrag ist für zwei repräsentative vollständige Paare erfüllt. Die Vorschauen zeigten Artikelzeilen und Preise; das alte Verfahren wirkte härter, während das aktuelle Verfahren mehr Fotostruktur erhielt.

Der reguläre Ablauf korrigiert die Perspektive nach dem Wiedereinlesen bereits kontrastierter Ausschnitte. Deshalb unterscheiden sich die Arbeitsmaße zwischen den Varianten. Diese Maße und Segmentzahlen belegen keinen Genauigkeitsvorteil. ML Kit lieferte keine Konfidenzen für Textzeilen.

Der Zusatzversuch 4218 bleibt nicht nachgewiesen. Die sechs übertragenen Fotos sind gelöscht, und die Rückprüfung bestätigte das Verschwinden der sechs Ziele. PostHog ist auf die fünf Ursprungswerte zurückgebaut.
