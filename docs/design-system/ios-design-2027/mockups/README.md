# Ausgewählte Entwürfe

Marco hat Variante C für den globalen Schnellzugriff gewählt.
Bei Rezeptdetails gilt die Auswahl ausschließlich für den sichtbaren Gerichtsnamen.

## Variante C · Freigegeben

![C im hellen und dunklen Modus](variante-c.png)

| Entscheidung | Bedeutung für die Abnahme |
|---|---|
| Separate Glastaste | Die neutrale Tab-Bar trägt Navigationsziele. Die runde Taste öffnet das Schnellmenü. |
| Mauve und Weiß | Das Plus bleibt vor wechselnden Untergründen lesbar. Bei reduzierter Transparenz gibt es eine deckende Alternative. |
| Seite | Standardmäßig rechts, bei entsprechender Einstellung links. Beide Positionen brauchen eine native Prüfung. |
| Aktion | Das Plus wechselt zum Kreuz. Ein weiterer Tipp oder ein Tipp daneben schließt das Menü. |
| Barrierefreiheit | Bei reduzierter Bewegung wechselt das Symbol sofort. Der Fokus kehrt nach dem Abbruch zum Auslöser zurück. |
| Inhalt | Die aktive Konfiguration bestimmt die verfügbaren Schnellaktionen. Die drei Beispiele bilden keine feste Obergrenze. |
| Freiraum | Die geschlossene Leiste verdeckt keine letzte Zeile, Mengen, Fristen oder lokalen Aktionen. |

**Im Vergleich steht C jeweils rechts.** A und B dokumentieren die verworfenen Alternativen.
Die interne Designreferenz soll später ausschließlich das gewählte Produktmuster zeigen.

### Geschlossen

![Vergleich mit geschlossener Taste bei hellem Design](Scrappy-Vergleich-Detail.png)

![Vergleich mit geschlossener Taste bei dunklem Design](Scrappy-Vergleich-Dunkel-Detail.png)

### Geöffnet

![Vergleich des geöffneten Schnellmenüs bei hellem Design](Scrappy-Menue-Detail.png)

![Vergleich des geöffneten Schnellmenüs bei dunklem Design](Scrappy-Menue-Dunkel-Detail.png)

## Was die Vorschau offenlässt

- Die Darstellung im [interaktiven Vergleich](Scrappy-Mockups.html) simuliert Glas. Im schmalen Fenster lässt sich jede Variante einzeln öffnen.
- Die fünf konkreten Ziele und ihre Reihenfolge bleiben Vorschläge. Zugang bei unbekannter Freigabe und deaktivierten Modulen klären.
- Das Modell zeigt die Taste nur auf Hauptansichten. Die aktuelle [AppShell](../../../../src/components/layout/app-shell.tsx) behandelt auch weitere Ansichten und blendet bei Prospekten das Plus aus.
- Vor der Integration Detailseiten, überlagerte Formulare, Werbung, Tastatur und verfügbare Breite abstimmen.
- Die Browserwerte für Höhe, Breite, Kontrast und Bewegung sind Hinweise für die Gestaltung. Sie ersetzen keine native Messung.

## Rezeptname · Teilfreigabe

[Rezeptdetail im ursprünglichen Review, Seite 10](../review/Scrappy-Design-Review.pdf#page=10)

- Der vollständige Name steht nach dem Foto und vor den Kennzahlen. Ohne Foto beginnt der Inhalt mit dem Namen.
- Dieselbe Regel gilt für eigene Rezepte und Katalogrezepte. Lange Namen dürfen umbrechen.
- Der Name erhält genau eine zugängliche Überschrift. Kopf, Bild und Ersatzgrafik dürfen keine unnötigen Wiederholungen erzeugen.
- Die sichtbaren Abschnitte „Zutaten“ und „Zubereitung“ im alten Beispiel gehören nicht zur Freigabe.
- Gleiches gilt für die sichtbaren Abschnittsnamen auf der Beispielübersicht und im Einkauf.

## Weitere Ansichten · Noch zu entscheiden

| PDF | Entwurf | Entscheidung vor Umsetzung |
|---|---|---|
| [5](../review/Scrappy-Design-Review.pdf#page=5) | Übersicht | Dringlichkeit als Standard prüfen. Persönliche Anordnung und ausgeblendete Karten erhalten. |
| [6](../review/Scrappy-Design-Review.pdf#page=6) | Vorrat | Kompakte Zeiträume und die Einheit der angezeigten Anzahl bestimmen. |
| [7](../review/Scrappy-Design-Review.pdf#page=7) | Einkauf | Stabilen Wechsel der Ansichten und direkte Übernahme von Vorschlägen abstimmen. |
| [8](../review/Scrappy-Design-Review.pdf#page=8) | Woche | Heute beim Ersteinstieg öffnen. Explizite Datumswahl und geplante Mahlzeiten berücksichtigen. |
| [9](../review/Scrappy-Design-Review.pdf#page=9) | Navigation | Ziele, „Mehr“, Zugangsregeln und Rückwege festlegen. C bleibt gewählt. |
| [11](../review/Scrappy-Design-Review.pdf#page=11) | Einführung | Punkte und Übergang zur Einrichtung klären. Der direkte Sprung zur Übersicht ist nur eine Demo. |
| [12](../review/Scrappy-Design-Review.pdf#page=12) | KI-Zugang | Neutrale Wortwahl und Wege zu Angebot, Wiederherstellung und Rückkehr klären. |

Bei einer neuen Auswahl erhält der betreffende Bead die Entscheidung und einen Verweis auf den gewählten Entwurf.
Die ursprünglichen Vergleichsdateien bleiben als zeitlich eingeordnete Quelle erhalten.
