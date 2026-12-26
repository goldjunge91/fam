# Nutzungsrechte für Scrappy

## Abgleich vom 25. Dezember 2026

Das Testkonto sieht 7.671 veröffentlichte Katalogrezepte in der gehosteten Supabase.
Bei 7.641 Einträgen stimmen die externe Kennung und der Kurzname mit der lokalen Importdatei überein.

- Codex las ausschließlich veröffentlichte Katalogdaten über den regulären App-Zugang. Die Abfrage nutzte 500 Einträge je Seite.
- 7.641 externe Kennungen beginnen mit `waivy:`. Ebenso viele Quellenadressen enthalten `waivy`.
- Für den Textvergleich diente die unten genannte Datei `manual-final-0-7640`. Bei gleichem Kurznamen stimmen 7.511 Titel und 7.609 nichtleere Beschreibungstexte exakt überein.
- Der Befund widerspricht der Annahme eines Katalogs ohne Waivy-Bezug. Er belegt weder Urheberschaft noch Nutzungsrechte.
- Der Betreiber verlangt keine weitere Bildprüfung und nimmt kaufDA aus diesem Arbeitsauftrag aus.
- Diese Entscheidung liefert keinen zusätzlichen Lizenznachweis. Die folgende Quellenprüfung bleibt als historischer Beleg erhalten.

## Frühere Betreiberbestätigung

Der Betreiber bestätigte am 22. Dezember 2026 die Rechte für Prospekte, Rezepte und Bilder in Deutschland und den USA.
App Store Connect hat die Erklärung zur Nutzung von Drittinhalten gespeichert.
Die folgenden Befunde stammen aus der Prüfung vom 21. Dezember. Die Vereinbarungen lagen dabei nicht vor.

## Prospekte

[Bonials Bedingungen, Abschnitt 3](https://www.kaufda.de/AGB) erlauben Links zu kaufDA und Unterseiten.
Sie beschränken Kopien, Veröffentlichungen und die kommerzielle Nutzung der Daten.
Für weitergehende Nutzungen verlangt Bonial eine vorherige schriftliche Zustimmung.

Der [Import](../../scripts/scrapers/kaufda.ts) liest Prospektdaten und Seiten über kaufDA aus.
Die App zeigt diese Inhalte innerhalb der App. Dafür fehlt im geprüften Material eine ausdrückliche Erlaubnis.

- Sichere die schriftliche Erlaubnis für Import, Speicherung, Anzeige, Logos und Store-Motive.
- Prüfe auch die importierten Bestandsdaten. Ein gestoppter Import entfernt vorhandene Inhalte nicht.

## Rezepttexte und Daten

Der lokale Importentwurf `waivy-fam-catalog-import.de.manual-final-0-7640.json` enthält 7.641 Rezepte.
Die Quelle ist [justinsuo/waivy](https://github.com/justinsuo/waivy). GitHub meldet für das Repository keine erkannte Projektlizenz.
Das öffentliche Repository allein begründet laut [GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) keine allgemeine Erlaubnis zur Weiterverbreitung.

- Kläre die Rechte an Texten, Übersetzungen, eingebundenen Drittquellen und größeren Datenbeständen.
- Prüfe [§ 2 UrhG](https://www.gesetze-im-internet.de/urhg/__2.html) für individuelle Texte und [§ 87b UrhG](https://www.gesetze-im-internet.de/urhg/__87b.html) für Datenbanken.

## Rezeptbilder

Der gleiche lokale Import enthält 7.620 Bildverweise. Diese Zahlen beschreiben den Importstand und belegen keine aktuelle Produktionsbelegung.

| Lizenzfeld | Anzahl | Prüfung |
| --- | ---: | --- |
| Editorial / fair use | 6.624 | Kein belastbarer Nutzungsnachweis im Feld |
| Editorial / source site | 213 | Rechte bei der Originalquelle prüfen |
| Web | 26 | Keine konkrete Lizenzangabe |
| Weitere Angaben | 757 | Originaldatei, Urheber, Lizenzversion, Namensnennung und Bearbeitungsbedingungen einzeln abgleichen |

Für Fotos gilt auch [§ 72 UrhG](https://www.gesetze-im-internet.de/urhg/__72.html).
Beachte die jeweilige Lizenz einschließlich [Unsplash](https://unsplash.com/license) und Creative Commons.
Die Kennzeichnung in einem Import ersetzt die Prüfung der Originalquelle nicht.

[Apple, Abschnitt 5.2.2](https://developer.apple.com/app-store/review/guidelines/#intellectual-property) kann Nachweise für Drittinhalte verlangen.
Dokumentiere pro Bestand die Rechtequelle und den erlaubten Umfang. Prüfe App, Offline-Daten, Server und Store-Motive gemeinsam.
Diese technische Bestandsaufnahme ersetzt keine juristische Einzelfallprüfung.
