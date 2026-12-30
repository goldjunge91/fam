# Bonerkennung mit Google ML Kit · fam-jh361

Scrappy soll bei unbekannten Bons weniger Artikelnamen falsch übernehmen.
Die korrekten Preise und Mengen bleiben geschützt.

## Namensvergleich vom 29.12.2026 um 23:25 UTC

- 88 von 98 Namen stimmen nach Vereinheitlichung. 79 stimmen zeichengetreu.
- Die zehn übrigen Abweichungen tragen einen Prüfhinweis. Keine richtige Lesung erhielt einen zusätzlichen Hinweis.
- Die acht Aufnahmen benötigen 34,67 statt 32,27 Sekunden. Preise, Mengen und Endsummen bleiben unverändert.
- [Geräteprotokoll zu fam-2oxqo](../docs/testing/geraetepruefungen/2026-12/fam-2oxqo.md) · [Vergleichsregel ausprobieren](bonpruefung.html)

**Gerätevergleich vom 29.12.2026 um 19:34 UTC.** Die Namensauswahl verbessert die Treffer bei Kaufland von 9 auf 11 von 17.

- Alle 83 früheren Namen bleiben richtig. Zwei weitere Namen stimmen jetzt durch mehrfach belegte Lesungen.
- 85/98 Namen stimmen nach Vereinheitlichung und 76/98 zeichengetreu. Drei Abweichungen tragen keinen Prüfhinweis.
- [Abnahme von fam-0ey1k mit Google ML Kit](../docs/testing/geraetepruefungen/2026-12/fam-0ey1k.md)

## Händlerregeln vom 29.12.2026 um 19:23 UTC

- Bei Kaufland stehen Menge, Einzelpreis und Zeilenpreis auch gemeinsam unter dem Artikelnamen.
- Bei ALDI kann die Zeile mit Menge und Einzelpreis vor dem Artikel stehen.
- Acht vollständige Aufnahmen liefern 98 richtige Zeilenpreise. Einen davon berechnet Scrappy und kennzeichnet ihn zur Prüfung.
- Alle 31 Sollmengen, 30 lesbaren Einzelpreise und acht Endsummen stimmen. 83 von 98 Namen stimmen nach Vereinheitlichung.

[Zeilenfolge ausprobieren](bonspalten.html) · [Gerätevergleich mit acht Aufnahmen](../docs/testing/geraetepruefungen/2026-12/fam-jh361.md)

[Abnahme mit korrigierter Referenz](../docs/testing/geraetepruefungen/2026-12/fam-wf2l0.md) · [Erster Vergleich](../docs/testing/geraetepruefungen/2026-12/fam-jh361.md)
Beads führt die Aufgaben, Abhängigkeiten, Prüfschritte und Abnahmekriterien.
[Interaktive Auswertung öffnen](bonpruefung.html) · [Geräteprotokoll](../docs/testing/geraetepruefungen/2026-12/fam-eyyxp.md) · [Referenzumfang](../testbilder/README.md)

## [Zeilen und Zeichengröße · fam-2b94i](../docs/testing/geraetepruefungen/2026-12/fam-2b94i.md)

- Alle 57 früheren Treffer bleiben erhalten. Ein weiterer Name stimmt jetzt. 58/64 normalisiert und 53/64 zeichengetreu.
- 1 Namensfehler ohne Hinweis. Alle 64 Zeilenpreise und sechs Endbeträge stimmen.
- Das iPhone hat das Update ohne Prüfzugang gestartet. Die sechs Aufnahmen stammen aus fünf bekannten Einkäufen.

## Voriger Vergleich um 16:50 UTC · fam-wf2l0

- Beide Referenzdateien enthalten vier korrigierte Abschriften. Dadurch steigen die bisherigen Treffer von 50 auf 52.
- Google ML Kit liest auf fünf Seiten einmal zusätzlich. Die Auswahl verbessert das Ergebnis von 52 auf 57 richtige Namen.
- Alle 64 Zeilenpreise, sechs Endbeträge und je 15 Sollmengen und Stückpreise stimmen. Keine Position geht verloren.
- Sieben Namen weichen ab. Zwei davon tragen keinen Hinweis. Insgesamt steigt die Zahl markierter Artikel von 30 auf 32.
- Die sechs Bilder stammen aus fünf bekannten Einkäufen. Aussagen über andere Einkäufe bleiben offen.
- Das iPhone hat das Update ohne Prüfzugang gestartet. Der Prüfordner fehlt nach der Bereinigung.

## Frühere Geräteabnahme · fam-jh361 · 16:29 UTC mit damaliger Referenz

Beide Auswahlen erreichten 50/64 normalisierte Namen. Die neue Auswahl erzeugte einen zusätzlichen Prüfhinweis und korrigierte keinen Namen.
Die bisherige Namensauswahl blieb damals aktiv. Alle 64 Zeilenpreise, sechs Endbeträge sowie je 15 Mengen und Stückpreise stimmen.
Am 29.12. um 16:30 UTC startete das abschließende iOS-Update auf `preview-testflight`.
Die sechs Vollbilder decken fünf bekannte Einkäufe ab. Unabhängige Einkäufe lagen nicht vor.

## Ursprüngliche Entscheidung vor dem Vergleich

Wir behalten Google ML Kit und die Kontrastvariante A.
Wir vergleichen die vorhandene Erkennung des vollständigen Bildes mit den drei internen Lesungen derselben Seite.
Der erste Versuch nutzt die bereits gelieferten Wortpositionen. Er benötigt keine weiteren Erkennungsdurchläufe.
Bei unklaren Widersprüchen bleibt die bisherige Lesart sichtbar und erhält einen Prüfhinweis.

Der Plan verändert keine Referenztexte, Preise, Nutzerkonten oder Serverdaten.
Keine Regeln für einzelne Händler, Bons, Artikel oder feste Bildkoordinaten.
Keine Wörterbuchkorrektur, keine zweite Erkennungssoftware und keine Übertragung von Bonbildern.

## Frühere Belege mit ursprünglicher Abschrift

Am 29.12.2026 prüfte Codex Scrappy 1.0, Build 166, auf einem iPhone 11 Pro Max mit iOS 27.0.1.
Der Vergleich kombiniert den Lauf von 07:17 UTC mit der Nachprüfung von 4231 um 07:22 UTC.
Die letzte Änderung betraf zusammenhängende Zeichen zwischen Preis und Menge.
Um 07:24 UTC bestätigte Expo den Start des Updates ohne Prüfzugang. Das war kein weiterer Bonlauf.

| Messung | Ergebnis | Bedeutung |
|---|---:|---|
| Vollständige Bilder / verschiedene Einkäufe | 6 / 5 | Beide Zoomstufen von 4232 zeigen denselben Einkauf. |
| Namen im exakten Zeichenvergleich | 44/64 | Unveränderter Vergleich an derselben Position. |
| Namen nach bisheriger Normalisierung | 50/64 | Die Auswertung vereinheitlicht Großschreibung, Akzente und Trennzeichen. |
| Zusätzlich ohne Wortabstände | 53/64 | Nur Diagnose. Die strengere bisherige Wertung bleibt unverändert. |
| Abweichende Namen mit / ohne Prüfhinweis am Artikel | 12 / 2 | Der Hinweis kann auch einen Preis oder eine Menge betreffen. |
| Übereinstimmende Namen mit Prüfhinweis am Artikel | 18/50 | Keine pauschale Aussage über Fehlalarme möglich. |
| Zeilenpreise / Endbeträge | 64/64 und 6/6 | Auch der separate Abgleich mit Pfand und Rabatten geht auf. |
| Ausdrücklich hinterlegte Mengen / Stückpreise | 15/15 und 15/15 | Eine zusätzliche Gewichtsangabe besitzt keinen Sollwert. |
| Strenger Vergleich aller ausgeschlossenen Beträge | 0/6 | Die Vergleichslisten decken verschiedene Inhalte ab. |
| Endbeträge mit Prüfhinweis | **5/6** | Der frühere Bericht nennt irrtümlich vier. |

**Korrektur vom 29.12.2026.** Die gespeicherten Felder `totalReview` zeigen fünf markierte Endbeträge.
Vier Aufnahmen enthalten mindestens eine Couponzeile ohne eigenen Betrag. Das betrifft 4219, 4231 und beide 4232.
[checkBalance](../src/features/ocr/processing/domain/parser/common.ts#L259) setzt bei null oder mehreren Beträgen einen Hinweis.
Auf 4220 fehlt die bestätigte Lesesicherheit bei beiden beobachteten Vorkommen des Endbetrags.
Eine korrekte Rechnung entfernt den vorhandenen Hinweis nicht. Die alten Berichte speichern keinen eindeutigen Ursachencode.
Die Summe auf 4218 trägt keinen Hinweis.

Die zwei unmarkierten Namensabweichungen betreffen 4219, Positionen 14 und 15.
Der spätere [Referenzabgleich](../docs/testing/geraetepruefungen/2026-12/fam-wf2l0.md) korrigiert die Abschrift von Position 14.
Nach Entfernung der Wortabstände bleiben elf Unterschiede. Sieben davon betreffen jeweils ein Zeichen.
Diese Zählung sagt nichts darüber aus, welcher Text auf dem Papier steht.

Lokale Quellen unter `.tmp/fam-sdgti/eyyxp6/` und `.tmp/fam-sdgti/eyyxp7/` sind `device-runs-a.json`, `evaluation-a.json` und `article-line-evidence-a.json`.
Die Nachprüfung ersetzt ausschließlich den Datensatz zu 4231. Private Rohdaten bleiben außerhalb von Git.
Die [Wertung](../scripts/receipt-ocr-evaluate.ts#L179) und ihr [Test](../test/receipt-ocr-evaluate.test.ts) liegen aktuell lokal ohne Commit vor.
Die frühere [Planung](Receipt-OCR-plan.md) beschreibt eine andere Anbieterwahl. Für diese Aufgabe gilt ausschließlich Google ML Kit.

## Lösung und Verantwortlichkeiten

~~~mermaid
flowchart TD
    A["Vollständiger Bon auf dem iPhone"] --> B["Google ML Kit liest Vollbild und interne Bereiche"]
    B --> C["Wörter und Zeilen auf dieselbe Seite abbilden"]
    C --> D["Bisherige Auswahl als Vergleich behalten"]
    C --> E{"Gehören die Textstellen eindeutig zur selben Artikelzeile?"}
    E -->|Nein| F["Bisherige Zeile behalten und Konflikt markieren"]
    E -->|Ja| G["Beobachtete Namen vergleichen"]
    G -->|Mehrdeutig| F
    G -->|Eindeutiger Beleg| H["Beobachtete Lesart verwenden"]
    D --> I["Beide Ergebnisse lokal getrennt bewerten"]
    F --> I
    H --> I
    I --> J["Preise, Mengen, Summen und Hinweise je Einkauf vergleichen"]
~~~

### 1. Die Messung vor der Auswahl korrigieren

- Der [Vergleich](../scripts/receipt-ocr-evaluate.ts#L220) verlangt identische Namen und Beträge für alle ausgeschlossenen Zeilen.
  Die Referenz beschreibt finanzielle Anpassungen. Der Geräteexport berücksichtigt auch Steuern und Zahlungen und verpasst manche Beträge mit Nachzeichen.
- Zwei Auswertungen getrennt führen. Erstens die alte Liste zum Vergleich. Zweitens die wirksamen Änderungen als Art, vorzeichenbehaftete Centbeträge und Häufigkeit.
  Fehlende Kategorien als unbekannt kennzeichnen. Keinen unbekannten Betrag als null Euro zählen.
- [Die bisherige Prüfung](../scripts/receipt-ocr-evaluate.ts#L569) akzeptiert nur ganze Mengen. Der Geräteexport übermittelt bislang keine Einheit.
  Die [Datenbank](../supabase/schemas/26_receipts.sql#L70) und der [Speicherpfad](../src/features/ocr/processing/workflow.ts#L254) kennen Gewichte und Volumen.
  Eine fehlende Referenz bleibt ungeprüft. Sie erweitert keinen Nenner.
- Zum bisherigen Vergleich je Position kommen drei unabhängige Zähler hinzu.
  Sie zählen abweichende Namen ohne Warnung, alle markierten Artikel und Endbeträge je Prüfgrund.
  Eine fehlende oder doppelte Zeile zählt separat. Eine nachträgliche Ausrichtung dient nur der Diagnose.

### 2. Die Rechnung und die Sicherheit der Lesung trennen

- Das Ergebnis der Rechnung ist ausgeglichen, abweichend oder unvollständig. Die Lesesicherheit bleibt eine eigene Eigenschaft.
- Eine Couponüberschrift ohne Betrag zählt nur dann als Text, wenn ein eindeutiger Zusammenhang die Buchung belegt.
  Bei möglicher fehlender Buchung bleibt die Rechnung unvollständig. Eine passende Summe allein genügt nicht.
- Gedruckte Gesamtersparnis und einzelne Rabatte dürfen denselben Abzug nur einmal erklären.
  Bei widersprüchlichen Angaben bleibt der Hinweis erhalten. Positive und negative Pfandbewegungen getrennt berücksichtigen.
- Den Grund vom [Entwurf](../src/features/ocr/processing/domain/parser.ts) bis zum [Prüfzustand](../src/features/ocr/processing/review/model.ts#L156) nachvollziehen.
  Die bisherige Oberfläche und die gespeicherten Daten bleiben unverändert. Keine künstliche Erhöhung der Lesesicherheit.

### 3. Wortpositionen nutzen, bevor der Parser Text verwirft

- Das installierte Modul liefert je Zeile Textelemente mit Rechtecken.
  [native.ts](../src/features/ocr/processing/native.ts#L566) übernimmt bisher nur Text und Zeilenrahmen. Die Sicherheit startet unbekannt.
- [receipt-page-sections.ts](../src/features/ocr/processing/receipt-page-sections.ts#L98) projiziert Zeilen auf die Gesamtseite.
  Dieselbe Abbildung muss auch für die Wortelemente gelten. Seitenwechsel und Bereichsgrenzen dürfen keine Duplikate erzeugen.
- [Die Zusammenführung](../src/features/ocr/processing/receipt-page-sections.ts#L152) bevorzugt bisher zusätzliche Preisfragmente.
  Sie verwirft viele alternative Namen vor dem Parser. Die feste Bildhälfte eignet sich nicht als Grenze für Artikelnamen.
- Zuerst pro Seite mögliche Namensbereiche aus vorhandenen Artikelzeilen und Preisspalten bestimmen.
  Nur eindeutige Paarungen anhand überlappender Wortpositionen und benachbarter Zeilen zulassen.
  Keine Zuordnung allein per Reihenfolge, gleichem Preis oder gleichem Namen.
- Ein zusätzlich erkanntes Wort benötigt räumlichen Platz innerhalb derselben Artikelzeile und eine passende Nachbarschaft.
  Bei konkurrierenden Buchstaben, fehlenden Rechtecken oder mehreren Kandidaten keine automatische Ersetzung.
  Identische Wiederholungen derselben Erkennung zählen nicht als unabhängige Stimmen.
- Eine vollständige beobachtete Lesart bevorzugen. Keine neu zusammengesetzten Produktnamen, erfundenen Buchstaben oder automatisch ergänzten Einheiten.
  Der bisherige Zahlenpfad bleibt unverändert. Der [Seitenübergang](../src/features/ocr/processing/workflow.ts#L75) braucht nur die ausgewählte Lesart.
- Vor der Übernahme messen, wie oft eine bessere Lesart überhaupt unter den beobachteten Alternativen vorkommt.
  Fehlt sie, kann die Auswahl diesen Fall nicht lösen. Keine neue Regel allein für diesen Bon.

## Geordneter Beads-Index

| Schritt | Bead | Ergebnis | Benötigt |
|---|---|---|---|
| 1 | `fam-jh361.1` | Getrennte Messwerte und Einheiten | nichts |
| 2 | `fam-jh361.2` | Unabhängige Kontrollgruppe und erster Kontrollpunkt | nichts |
| 3 | `fam-jh361.3` | Erklärbare Summenprüfung | .1 |
| 4 | `fam-jh361.4` | Verfügbare Wortpositionen und zweiter Kontrollpunkt | .1 |
| 5 | `fam-jh361.5` | Belegbare Auswahl der Artikelbezeichnung | .4 |
| 6 | `fam-jh361.6` | Geräteabnahme und Entscheidung | .2, .3, .5 |

Die Zwischenkontrollen gehören zu den genannten Beads. Der erste Abgleich verbindet .1 und .2, der zweite .3 und .4.
Die getrennten Arbeitspakete erlauben Fortschritt bei der Fehleranalyse, während unabhängige Bilder fehlen.
Alle Arbeiten bleiben sequenziell bei einem Agenten. Die Freigabe umfasst ausschließlich iOS-Updates auf `preview-testflight`.

## Vergleich und Abnahme für unabhängige Einkäufe

1. Die bekannten fünf Einkäufe dienen der Entwicklung. Die zwei Zoomstufen zählen für den Vergleich der Aufnahmen getrennt.
   Für Aussagen über Einkäufe zählt derselbe Einkauf nur einmal. Beide Ansichten bleiben in derselben Gruppe.
2. Als erste unabhängige Stichprobe schlage ich drei neue Einkäufe mit unterschiedlichen Layouts vor.
   Sinnvoll sind Gewichtsware, mehrfach gedruckte Artikel und ein Rabatt mit Pfand.
   Diese Auswahl ist ein Vorschlag. Sie erlaubt keine allgemeine Prozentangabe zur Erkennungsqualität.
3. Vollständige Originale und geprüfte Referenzen vorab lokal festlegen.
   Die Kontrollgruppe bleibt bis zur Entscheidung ungenutzt. Nach einer Anpassung an ihre Fehler gilt sie als Entwicklungsbestand.
4. Eine Erkennung je Bild liefert beiden Auswahlverfahren dieselbe Eingabe.
   Nur der lokale Prüflauf vergleicht beide Varianten. Die App behält danach genau eine Auswahl.
   Beide Varianten dürfen keine Referenzdaten lesen. Lokale Auswertung und App bleiben getrennt.
5. Die bisherigen 64 Zeilenpreise, 15 Mengen, 15 Stückpreise und sechs Endbeträge müssen richtig bleiben.
   Der alte Ausgangswert betrug 50 von 64 Namen. Mit der korrigierten Referenz beträgt er 52 von 64 Namen.
   Zusätzliche Artikel, neue unmarkierte Namensfehler oder neue Betragsfehler verhindern die Übernahme.
6. Auf unabhängigen Einkäufen muss die neue Auswahl mindestens einen belegten Vorteil zeigen.
   Dafür zählen mehr richtige Namen oder weniger unmarkierte Abweichungen bei gleichbleibender Namensqualität.
   Keine zusätzlichen Geldfehler, verlorenen Positionen oder pauschale Erhöhung der Hinweise zulassen.
   Unbegründete zusätzliche Hinweise verhindern die Übernahme. Laufzeit je Bild getrennt aufnehmen.
7. Ohne Vorteil bleibt die bisherige Namensauswahl erhalten. Verbesserungen der Messung und Summenprüfung separat beurteilen.
   Unbekannte Formate ohne Kontrollmaterial bleiben ausdrücklich ungeprüft.

**Gerätegrenze.** Der [reguläre Prüfpfad](../src/features/ocr/processing/review/receipt-capture-review-flow.tsx#L98) kann einen anderen Anbieter wählen.
Für diese Abnahme müssen die native Verfügbarkeit und der tatsächliche Aufruf von Google ML Kit feststehen.
Bei abweichender Auswahl den Lauf abbrechen. Keine alternative Erkennung und kein Simulator als Ersatz.
Nur vollständige Originale im privaten App-Speicher verwenden. Keine Fotomediathek, keine Cloud und kein Speichern als Haushaltsbon.
Nach dem Abgleich die Prüfdaten entfernen. Nur bereinigte Nachweise im [Verzeichnis](../docs/testing/geraetepruefungen/VERZEICHNIS.md) verlinken.
Nur iOS auf `preview-testflight` aktualisieren. Vorher Kanal, Runtime und Rückkehr zum letzten sauberen Stand prüfen.
Ein neuer Start muss die tatsächliche Update-ID ohne Prüfzugang bestätigen.

## Quellen und Grenzen

- [Projektversionen](../package.json) und lokaler Paketstand ergeben Expo 57.0.34 bei Vorgabe ~57.0.33, React 19.2.3 und React Native 0.86.3.
  Hinzu kommen expo-updates 57.0.29 und das lokal angepasste expo-mlkit-ocr 0.2.7.
- [Google zur Bilderkennung auf iOS](https://developers.google.com/ml-kit/vision/text-recognition/v2/ios) beschreibt Eingabe, Bildausrichtung und Bildqualität.
  Die aktuellen Beispiele nennen GoogleMLKit 8.0.0. Das lokale Podspec verlangt bei aktivierter Integration die Reihe 7.x.
  [Google führt unterschiedliche Versionen der Komponenten](https://developers.google.com/ml-kit/release-notes).
  Die exakte native Unterversion in Build 166 bleibt unbelegt. Der Plan sieht kein Paketupdate vor.
- [TextLine](https://developers.google.com/ml-kit/reference/swift/mlkittextrecognitioncommon/api/reference/Classes/TextLine) liefert Elemente.
  [TextElement](https://developers.google.com/ml-kit/reference/swift/mlkittextrecognitioncommon/api/reference/Classes/TextElement) liefert Text und Lage eines Textsegments.
  Das ist keine Garantie für korrekte Artikelnamen. Ein Wortrechteck belegt keine fehlenden Buchstaben.
- Die lokale Schnittstelle steht in `node_modules/expo-mlkit-ocr/ios/ExpoMlkitOcrModule.swift` und `build/ExpoMlkitOcr.types.d.ts` desselben Pakets.
  Das tatsächlich geladene Modul muss die Daten auf dem iPhone bestätigen.
  [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/) und [Runtime-Kompatibilität](https://docs.expo.dev/eas-update/runtime-versions/) begrenzen spätere Updates.
  Neue native Fähigkeiten erfordern eine gesonderte Entscheidung.
- Zuordnung, Vergleichsregeln und Freigabegrenzen sind Projektentscheidungen. Die Herstellerdokumentation bestätigt diese Heuristiken nicht.

---

Der folgende abgeschlossene Dashboard-Plan bleibt als historischer Beleg erhalten. Seine Beads und der Watch-Folgepunkt sind geschlossen.

# Implementierungsplan: Dashboard ohne Netz beim Start

Status: Plan zur Maintainer-Freigabe
Spec: [docs/specs/dashboard-offline-start/SPEC.md](../docs/specs/dashboard-offline-start/SPEC.md)
Parent-Bead: `fam-gfyi`

Die Umsetzung ist als MEDIUM eingestuft. Die niedrigste ausreichende
Planungs-/Coding-Lane ist empfohlen. Ein Modellwechsel wurde nicht behauptet,
weil die Codex-Oberfläche ihn nicht bestätigt.

## Ziel und Grenzen

Der lokale, accountgebundene Präferenzwert muss beim Start ohne Netz verfügbar
sein. Das Dashboard darf nicht wegen einer pausierten Remote-Abfrage leer
rendern. Die einmalige Startauswahl besteht aus Vorrat, Einkaufsliste und
Essensplaner. Rezepte und Kalorientracking starten inaktiv. Spätere
Nutzerauswahl bleibt unverändert möglich.

Enthalten sind der Read-Pfad, die bestehende verschlüsselte Query-Persistenz,
die Startauswahl und der Dashboard-Konsument. Nicht enthalten sind
Offline-Mutationen, Outbox-Synchronisierung, ein SQLite-Profilspiegel,
Supabase-Schemaänderungen, Routing aus `fam-ho6e`, neue Abhängigkeiten und
visuelle Neugestaltung.

## Reihenfolge und Unabhängigkeit

Die Beads sind die maßgebliche Aufgabenliste. Dieser Plan ist nur der
geordnete Index mit Grenzen und Abhängigkeiten.

| Reihenfolge | Bead | Arbeitsfläche | Abhängigkeit | Parallelisierbar |
| --- | --- | --- | --- | --- |
| 1 | `fam-gfyi.1` | Einmalige Startauswahl im Modul-Owner, Onboarding und Feature-Access | keine | ja, mit `fam-gfyi.2` |
| 2 | `fam-gfyi.2` | Persistenz und Hydration der erfolgreichen Settings-Query | keine | ja, mit `fam-gfyi.1` |
| 3 | `fam-gfyi.4` | Local-first Hook: Snapshot, Startauswahl, Refresh und Fehlererhalt | `.1` und `.2` | nein, nutzt beide Verträge |
| 4 | `fam-gfyi.6` | CardList ohne leeren Renderpfad und Dashboard-Nachweis | `.4` | nein, konsumiert die Hook-Garantie |
| 5 | `fam-gfyi.7` | MealPlannerScreen ohne eigenen Präferenz-Fallback | `.4` | ja, mit `fam-gfyi.6` |

Die Aufgaben sind separat implementierbar, weil jede Aufgabe einen eigenen
Owner, einen begrenzten Dateisatz, eigene Akzeptanzkriterien und eigene
fokussierte Nachweise besitzt. Vollständige Parallelität wäre fachlich nicht
ehrlich: Der Hook darf die Startauswahl und die Persistenz nicht duplizieren,
und CardList sowie MealPlannerScreen dürfen keine eigene Fallback-Regel
einführen. Die Abhängigkeiten sind daher bewusst explizit und azyklisch.

Der Kontext-Scan hat zusätzlich den direkten Produktionskonsumenten
`src/features/meal-planner/meal-planner-screen.tsx` gefunden. Er ist als
`fam-gfyi.7` separat erfasst, damit die Dashboard-Aufgabe klein bleibt und
beide Konsumenten nach dem Hook-Vertrag parallel angepasst werden können.

## Kontrollpunkte

Nach `fam-gfyi.1` und `fam-gfyi.2` wird unabhängig geprüft, dass Startauswahl
und Persistenz jeweils für sich funktionieren. Dafür werden nur die in den
Beads genannten fokussierten Tests sowie `bun run check` und
`bun run typecheck` ausgeführt.

Nach `fam-gfyi.4` wird der lokale Read-Vertrag geprüft. Danach können
`fam-gfyi.6` und `fam-gfyi.7` unabhängig voneinander umgesetzt werden. Der
abschließende fokussierte Nachweis muss Snapshot, Startauswahl, Offline-Pause,
Reconnect-Erfolg, Reconnect-Fehler, Accountgrenze, Dashboard-Render und den
MealPlanner-Rezeptzugriff abdecken. Ein manueller Flugmodus-Nachweis kann
anschließend mit dem vorhandenen Dev Client erfolgen; eine native
Neuerstellung ist für reine JS-/TS-Änderungen nicht vorgesehen.

## Verbindliche Umsetzungsregeln

- `src/features/settings/module-preferences.ts` bleibt der einzige Owner der
  Modulbedeutung und der einmaligen Startauswahl.
- Die Konstante für die einmalige Startauswahl wird fachlich präzise benannt;
  ein all-true-Produktionsfallback bleibt entfernt.
- Dashboard- und MealPlanner-Konsument prüfen nicht selbst auf fehlende
  Remote-Daten und erfinden keine zweite Startauswahl.
- Die Persistenz bleibt verschlüsselt und accountgebunden.
- Offline-Mutation und Outbox werden als Folgearbeit behandelt.
- Es werden keine Supabase-Migrationen, SQLite-Schemata oder neuen Pakete
  angelegt.
- Vor Änderungen an React-Native-Tests wird
  `node_modules/@testing-library/react-native/docs/guides/llm-guidelines.md`
  gelesen.

## Verifikation durch Jev

Jev wurde mit diesem konkreten Plan, dem Dependency-Graphen und den
fokussierten Verifikationsbefehlen befragt. Die Prüfung ist eine begrenzte
Einschätzung von Komplexität, Trennbarkeit und möglichem Scope-Leak. Test-,
Typecheck-, Lint- und Diff-Aussagen bleiben deterministischen Werkzeugen
vorbehalten.

Ergebnis vom 2026-09-28 mit `typesafe/jev-1.13-20260917`: 5 von 5 bounded
Checks waren positiv.

- Getrennte Implementierungspassagen: `0.75`
- Unabhängigkeit der Wurzelaufgaben `.1` und `.2`: `0.89`
- Notwendigkeit und ausreichende Reichweite der Kanten `.4` und `.6`: `0.88`
- Einhaltung der Scope-Grenzen: `0.94`
- Plausibilität der Einstufung MEDIUM: `0.79`

Diese Wahrscheinlichkeiten sind Evidenz für die Planqualität und keine
Beweise. Die Abhängigkeitsrichtung und die Anzahl der Aufgaben wurden separat
mit Beads geprüft.

Nach der Ergänzung von `fam-gfyi.7` wurde die Zerlegung am 2026-09-28 erneut
geprüft. Auch diese fünf Checks waren positiv: Unabhängigkeit von `.1` und
`.2` `0.86`, Parallelisierbarkeit von `.6` und `.7` nach `.4` `0.93`,
begrenzter Scope von `.7` `0.88`, Scope-Grenzen `0.97` und MEDIUM-Lane `0.82`.

## Source-Driven-Basis

Der Stack wurde aus `package.json` und dem Laufzeitcode geprüft:

- Expo `~57.0.19`, React `19.2.3`, React Native `0.86.3`.
- TanStack React Query `^5.102.3`.
- Die App bindet `onlineManager` bereits über `expo-network` an den nativen
  Netzwerkstatus.
- Die bestehende Persistenz ist ein eigener accountgebundener Persister über
  `dehydrate` und `hydrate`; es wird kein neues Persistenzpaket eingeführt.

Für die spätere Umsetzung gelten diese offiziellen TanStack-Query-Quellen:

- `placeholderData` stellt Daten für den Render bereit, ohne sie im Cache zu
  persistieren. Das passt zur einmaligen Startauswahl, die nicht als
  Nutzersnapshot gespeichert werden soll:
  https://tanstack.com/query/latest/docs/framework/react/guides/placeholder-query-data
- `initialData` wird dagegen im Cache persistiert; deshalb ist es für den
  fachlichen Startfallback nicht die passende Option:
  https://tanstack.com/query/latest/docs/framework/react/reference/interfaces/QueryOptions
- Das Standard-`networkMode: 'online'` pausiert Remote-Abfragen offline und
  setzt sie bei Verbindung fort. Die vorhandene React-Native-Anbindung des
  `onlineManager` ist dafür der maßgebliche Integrationspunkt:
  https://tanstack.com/query/latest/docs/framework/react/react-native
  und https://tanstack.com/query/latest/docs/framework/react/reference/type-aliases/NetworkMode
- TanStack Query unterstützt einen eigenen Persister sowie Restore und
  Subscribe für den Query-Cache. Das bestätigt die bestehende Architektur,
  ohne eine zusätzliche Storage-Schicht zu rechtfertigen:
  https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient

Nicht durch Dokumentation ersetzt werden die projektspezifischen Nachweise:
  Account-Isolation, der Supabase-Fehlerpfad, die genaue CardList-Ausgabe und
  der Reconnect-Test müssen im vorhandenen Code und in fokussierten Jest-Tests
  belegt werden.

## WatchOS-Folgeslice

Der native watchOS-Snapshot bleibt als separater, noch nicht abgenommener
Folgeslice in Bead `fam-6i69` dokumentiert. Die Watch-Implementierung darf den
Dashboard-Plan nicht als dessen Eigentümer überschreiben.
