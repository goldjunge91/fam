# Geräteprüfungen: Quellen und Abdeckung

Diese Übersicht verbindet historische Gerätebelege mit den aktuellen Release-Gates. Jede Aussage verweist auf ein Protokoll oder eine Quellakte. Ein fehlender Beleg gilt nicht als Beweis für einen nicht erfolgten Lauf.

Das [vollständige Verzeichnis](VERZEICHNIS.md) verlinkt alle Einzelakten.

## Abschluss einer Fehlerkorrektur

Die Geräteabnahme gehört immer zum Ziel. Ein erfolgreicher automatisierter Test allein schließt die Abnahme nicht ab.

- Prüfe den korrigierten Stand auf dem passenden Gerät oder Simulator.
- Halte den sichtbaren Ablauf und das Ergebnis im Prüfprotokoll und im Bead fest.
- Fehlt eine passende Installation, kennzeichne die Geräteabnahme als blockiert. Bewahre frühere Kaufbelege getrennt auf.

## Ergänzung vom 26. Dezember 2026

Das Verzeichnis umfasst 225 Akten. Die [App-Links](2026-12/fam-rvzb.2.md), die [Abo-Anzeige](2026-12/fam-x6w7o.md), der [Datenschutzhinweis](2026-12/fam-gfic.md) und die [Textprüfung](2026-12/fam-j587.md) enthalten Ergebnisse vom 26.12.
Die [Haushaltssperre](2026-12/fam-xevd.md) wirkte in der Ansicht. Der [korrigierte Bildabruf](2026-12/fam-17d5.md) verweigert jetzt beide Bilder.
Der [Prüfablauf](../../../scripts/qa/README.md) trennt bestätigte Käufe, Anzeigetests, Geräteversion und [Watch-Versand](2026-12/fam-btp6r.md).
Build 155 zeigte alle vier Europreise und die [Testmeldung #5](2026-12/fam-rvzb.2.1.md) einschließlich Testhinweis.
Um 01:22 UTC erschien die freigegebene Teamantwort sofort auf dem iPhone. Nach erneutem Öffnen blieb die Antwort sichtbar.

## Quellenabgleich vom 25. Dezember 2026

Codex prüfte für `fam-tcpe` die vorhandenen Akten, Beads und Freigabequellen.
Die [Release-Prüfung](../../app-store/RELEASE_CHECKLIST_EXTERNAL.md) trennt den eingereichten Build 155 vom jüngsten Upload 160.

- Die [Bestandsaufnahme](2026-12/fam-6i6u.md) und [Ergänzung](2026-12/fam-lt99.md) dokumentieren die historischen Suchläufe.
- Der damalige Bestand umfasste 218 Akten von August bis Dezember. Zwei Akten enthalten ausschließlich Verweise oder Zusammenfassungen.
- Die Prüfung erfasste lokale Markdown-Ziele, Verzeichniseinträge und Tabellen. Drei relative Quellverweise in [fam-nh70](2026-12/fam-nh70.md) brauchten eine Korrektur.
- Der Abgleich umfasste auch Git-Verlauf, GitHub Actions, lokale Simulatorläufe, Gerätebelege und die im Verzeichnis genannten Fachberichte.
- Die [Datenschutzprüfung](2026-12/fam-ruy5.11.md) vergleicht Build 155 mit PostHog und Sentry. Die Store-App bietet keinen Trackingdialog.
- Der lokale Versuch mit dem echten PostHog-SDK bestätigte den Fehler und die Korrektur. Die Store-Pakete enthalten die Korrektur noch nicht.
- AdMob zeigte für iOS null Anfragen und Einblendungen. Der [Apple-Abgleich](../../app-store/RELEASE_CHECKLIST_EXTERNAL.md) bestätigte 22 Bildprüfsummen.
- Die [Kaufprüfung](2026-12/fam-ruy5.12.md) dokumentiert Monatskäufe, Ablauf, Preisfehler und erfolgreiche Jahreskäufe nach der Serverkorrektur.
- Die [KI-Prüfung](2026-12/fam-ruy5.9.md) belegt Widerruf und erneute Freigabe über den Simulator. Auf 155 blieb der Schalter zeitweise veraltet.
- Die [Meldeprüfung](2026-12/fam-rvzb.2.1.md) belegt auf 155 die Auswahl einer Antwort und den Abbruch ohne Versand.
- Die Quellen enthalten keine vollständige Geräteabnahme für Build 160. Nach der Anmeldung bestätigte Apple [alle 17 Angaben](../../architecture/PRIVACY_LABELS.md).

## Auswahl aus den Protokollen

| Zeitraum | Bead | Inhalt |
| --- | --- | --- |
| 2026-08 | [`fam-lt99`](2026-08/fam-lt99.md) | iOS-Oberfläche und Sync-Berichte. |
| 2026-09 | [`fam-gbv7.12`](2026-09/fam-gbv7.12.md) | iOS-Sprachvorschau und Speichern; Android blieb offen. |
| 2026-09 | [`fam-swdk`](2026-09/fam-swdk.md) | OCR-Fingerprint-Abgleich und offenes iOS-/Android-Gate. |
| 2026-09 | [`fam-lt99`](2026-09/fam-lt99.md) | Siri-Prüfungen vor Korrektur. |
| 2026-10 | [Abgleich auf zwei Geräten](2026-10/fam-uip7.md), [Überschriften](2026-10/fam-hb0j.md) | Offline-Einkauf und Bedienungshilfen. |
| 2026-11 | [`fam-uqat.4`](2026-11/fam-uqat.4.md), [`fam-uqat.10`](2026-11/fam-uqat.10.md), [`fam-uqat.11`](2026-11/fam-uqat.11.md), [`fam-x7rc.6`](2026-11/fam-x7rc.6.md) | Lokale Registrierung, iOS-Anmeldung und Passwort-Reset. `fam-uqat.4` verweist auf den nicht doppelt gezählten Maestro-Bestand. |
| 2026-11 | [`fam-5v10`](2026-11/fam-5v10.md), [`fam-cn75`](2026-11/fam-cn75.md), [`fam-d5rn.17`](2026-11/fam-d5rn.17.md), [`fam-qu0f`](2026-11/fam-qu0f.md), [`fam-t53z`](2026-11/fam-t53z.md), [`fam-zrm5`](2026-11/fam-zrm5.md) | Import, Abo, große Schrift, Hintergrundlauf und offene Grenzen. |
| 2026-11 | [`fam-lt99`](2026-11/fam-lt99.md) | 89 lokale Maestro-Ordner. |
| 2026-12 | [`fam-6i6u`](2026-12/fam-6i6u.md) | Beads-Inventur, Simulator-Artefakte sowie physische iOS-Belege aus November. |
| 2026-12 | [`fam-an1b`](2026-12/fam-an1b.md) | iOS-Prüfungen für Seitentitel und große Schrift. |
| 2026-12 | [`fam-e6gk`](2026-12/fam-e6gk.md), [`fam-usfv.8`](2026-12/fam-usfv.8.md) | iPhone-Simulator-Läufe mit Gateway v99 bis v134. |
| 2026-12 | [`fam-qom1`](2026-12/fam-qom1.md) | Einkaufsverlauf, Nachkauf und Zwei-Konten-Prüfungen im Simulator. |
| 2026-12 | [`fam-ruy5.11`](2026-12/fam-ruy5.11.md), [`fam-ruy5.12`](2026-12/fam-ruy5.12.md) | Datenschutz- und Aboansichten auf iPhone 11 Pro Max, Build 151. |
| 2026-12 | [`fam-z6xs`](2026-12/fam-z6xs.md), [`fam-h4vw`](2026-12/fam-h4vw.md), [`fam-87kd`](2026-12/fam-87kd.md), [`fam-530o`](2026-12/fam-530o.md) | Einwilligung, Datenschutzhinweis und Angebotswechsel. |
| 2026-12 | [`fam-omom`](2026-12/fam-omom.md), [`fam-r00t`](2026-12/fam-r00t.md), [`fam-rvzb.2.1`](2026-12/fam-rvzb.2.1.md) | Gemeinsame iOS-Abnahme, getrennte CI-Belege und offenes Apple-1.2-Gate. |
| 2026-12 | [`fam-lt99`](2026-12/fam-lt99.md) | PR- und Expo-Berichte, darunter Gateway v134. |
| 2026-12 | [Zwei Offline-Installationen](2026-12/fam-3ukk.md), [Kochablauf](2026-12/fam-usfv.18.md) | Nachkauf sowie Gateway v120 bis v128. |
| 2026-12 | [fam-ouhz](2026-12/fam-ouhz.md) | GitHub-Simulator 1.0 (1), Käufe, KI, Bilder, Meldungen, Sperre und Datenschutz. TestFlight 153 bei Apple bestätigt. |
| 2026-12 | [fam-nh70](2026-12/fam-nh70.md) | Ursprünglicher iPhone-12-mini-Simulator und Remote-Datenbank. GitHub-Build `ab69e1e0` startet nach Update zweimal bis zur Anmeldung. Acht relevante Dateien bytegleich. |

## Abdeckung

- Beads: 1.786 Issues im vollständigen JSON-Export.
- Breite Stichwortsuche in ID, Titel, Beschreibung und Notizen: 652 eindeutige Kandidaten.
- Ergebnisbezogene Auswertung des vollständigen Beads-Exports: 325 Issue-Kandidaten. Davon liegen 45 im November- und 103 im Dezember-Zeitfenster. Das sind Issues, keine Prüfläufe.
- Diese Kandidatenmenge umfasst iOS, Android, Simulator, Store, Release und Maestro.
- Die Trefferzahl zählt keine Geräteprüfungen. Beschreibungen erzeugen auch False Positives.
- Gelistete Suchwerte: 506 iOS-/Geräte-, 183 Android-, 165 Simulator-, 149 Store-/Release- und 57 Maestro-Treffer.
- Der spätere Export zu `fam-lt99` erfasste 1.787 Beads mit 148 Kommentaren. Die laufende Aufarbeitung ergänzte den Bestand.
- Lokale Gerätequellen: `docs/testing/`, `docs/app-store/`, `.agents/evidence/`, `agent-output/appwide-headings-qa/`, `build/tmp/local-ios-workflow/runs/` und benannte Fachberichte.
- Flüchtige `.tmp`- und Runner-Caches enthalten viele nicht zuordenbare Logs. Sie zählen nur, wenn ein Ergebnis oder ein Fachbericht den Lauf eindeutig beschreibt.
- Die [Freigabeprüfung](../../app-store/RELEASE_CHECKLIST_EXTERNAL.md) trennt externe Statusabfragen von Geräteprüfungen.
- Android-Läufe erscheinen in den Protokollen. Ein iOS-Deutschland-Release ersetzt keine Android-Verifikation.

## Geltungsbereich der Nachträge

Die historischen Beads bleiben unverändert. `fam-6i6u` und `fam-lt99` verweisen auf die nachgetragenen Protokolle.
Die Akten trennen das Datum der Quelle vom Prüfdatum. Unbekannte Zeiten, Geräte und Versionen bleiben offen.
Neue Prüfungen folgen [AGENTS.md](../../../AGENTS.md) und erhalten ihren Verweis direkt im zuständigen Bead.

## Ergebnisbegriffe

- **BESTANDEN**: Der beschriebene Prüfschritt erreichte sein Ziel. Die Quelle begrenzt die Aussage.
- **FEHLGESCHLAGEN**: Ein Schritt verfehlte sein Ziel. Auch Testskripte können dafür verantwortlich sein.
- **BLOCKIERT**: Ein belegter Vorläufer verhinderte die Prüfung.
- **ABGEBROCHEN**: Die Prüfung endete vor einer belastbaren Aussage.
- Unbekannte Build-, Profil-, OS- oder Backend-Angaben bleiben ausdrücklich unbekannt.
