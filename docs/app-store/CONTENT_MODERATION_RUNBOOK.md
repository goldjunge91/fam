# Betrieb für Meldungen geteilter Inhalte

Marco prüft Meldungen zu geteilten Inhalten und entscheidet über Maßnahmen. Es gibt keine Vertretung.

## Eingang und Zuständigkeit

- Öffentliche Kontaktseite: `https://scrappy.tozzi-test.de/support`.
- In der App öffnet die Meldeaktion ein Ticket mit `type = report`.
- Nur Marco nutzt Supabase Studio oder eine kontrollierte Serverumgebung für Staff-Aktionen.
- Der Secret API Key bleibt auf dem Server. Er gehört niemals in die App oder ein Ticket.
- Marco muss offene Meldungen mindestens einmal täglich prüfen, auch an Wochenenden.
- Bei Abwesenheit kann ohne Vertretung keine zeitnahe Reaktion garantiert werden.

## Bearbeitung

```mermaid
flowchart TD
  A[Offenes Ticket] --> B[Marco prüft Grund und Ziel]
  B --> C{Akute Gefahr?}
  C -->|Ja| D[Sofort prüfen und zuständige Stelle kontaktieren]
  C -->|Nein| E[Status in_progress]
  D --> E
  E --> F{Verstoß bestätigt?}
  F -->|Ja| G[Inhalt am Ursprung entfernen]
  F -->|Nein| H[Entscheidung erklären]
  G --> I[Weitere Zugriffe und Kopien prüfen]
  I --> J[Kontosperre bei Missbrauch prüfen]
  J --> K[Betroffene Person informieren]
  H --> K
  K --> L[Status answered oder closed]
```

1. Öffne `feedback_tickets` in Supabase Studio.
2. Filtere `type = report` und `status = open`. Sortiere nach `created_at` aufsteigend.
3. Öffne die erste Nachricht aus `feedback_messages`. Ihr Text enthält den Meldegrund.
4. Setze das Ticket auf `in_progress`, sobald du die Prüfung beginnst.
5. Prüfe `report_kind`, Ziel-ID und Haushalts-ID am Ursprung. Kopiere den Inhalt nicht ins Ticket.
6. Prüfe bei Chats `assistant_message_origins`. `synced_by_user_id` ist bei KI-Antworten kein menschlicher Autor.
7. Prüfe den aktuellen Inhalt und die gespeicherten Bilder. Alte Chatnachrichten besitzen keine sichere Autorzuordnung.
8. Entferne bestätigte Verstöße am Ursprung. Prüfe danach, ob der Inhalt noch sichtbar oder erneut schreibbar ist.
9. Sperre bei wiederholtem oder schwerem Missbrauch den Account über Supabase Auth.
10. Antworte über `feedback_messages` mit `author_type = staff`. Nenne Maßnahme oder Ablehnungsgrund ohne private Kopien.
11. Setze den Status auf `answered` oder `closed`. Prüfe, ob die meldende Person die Antwort sieht.

## Priorität und Eskalation

- Prüfe Hinweise auf akute Gewalt, Gefahren für Kinder und intime Bilder zuerst.
- Kontaktiere bei unmittelbarer Gefahr die zuständige Notfallstelle. Beurteile keine Straftat allein anhand eines Meldetexts.
- Entferne gefährliche Inhalte zügig. Eine starre Stundenfrist gilt nicht.
- Bei unklarer Rechtslage stoppe die weitere Verbreitung und hole fachlichen Rat ein.

## Tischübung: akute Bildmeldung ohne echten Vollzug

Diese Übung prüft nur den Ablauf. Sie erzeugt kein Ticket und schreibt keine Produktivdaten.

Die Übung fand am 28.12.2026 um 02:42 UTC statt. Luna-Moderation führte sie durch.
Der Status lautet Tischübung.

Ein synthetisches Ticket `TABLETOP-IMAGE-01` meldet ein Rezeptbild.
Das Bild könnte eine intime Aufnahme ohne Einwilligung zeigen.

```mermaid
flowchart TD
  A[Neue Meldung] --> B{Akute Gefahr?}
  B -->|Ja, sofort| C[Weitere Verbreitung stoppen]
  C --> D[Zuständige Notfallstelle kontaktieren]
  B -->|Nein| E[Ticket prüfen und priorisieren]
  D --> F[Inhalt und Konto prüfen]
  E --> F
  F --> G[Maßnahme ausführen und melden]
```

1. Marco öffnet nur ein echtes `type = report`-Ticket im geschützten Supportprozess.
2. Marco setzt das Ticket auf `in_progress`.
3. Marco prüft `report_kind`, Rezept-ID, Bildpfad, Haushalt und aktuelle Sichtbarkeit.
4. Marco priorisiert den Fall vor normalen Meldungen.
5. Bei akuter Gefahr stoppt Marco sofort die weitere Sichtbarkeit.
6. Marco entfernt danach Bildverweis und Storage-Objekt.
7. Marco prüft neue Abrufe, bestehende Sitzungen, lokale Kopien und erneute Uploads.
8. Bei akuter Gefahr kontaktiert Marco sofort die zuständige Notfallstelle.
9. Bei bestätigtem Missbrauch prüft Marco eine Kontosperre und deren Restzugriffe.
10. Marco antwortet ohne Bildkopie und setzt `answered` oder `closed`.

| Prüfpunkt | Erwartetes Ergebnis | Tischübung | Grenze |
| --- | --- | --- | --- |
| Zuständigkeit | Marco übernimmt den Fall | Zuständigkeit benannt | Keine reale Besetzung geprüft |
| Priorität | Intime Bilder und Gefahren für Kinder zuerst | Priorität gesetzt | Keine echte Meldung bewertet |
| Entfernung | Ursprung, Pfad und Kopien geprüft | Maßnahmenfolge beschrieben | Kein Produktivvollzug |
| Eskalation | Zuständige Stelle bei unmittelbarer Gefahr | Eskalationspunkt benannt | Keine Stelle kontaktiert |
| Rückmeldung | Antwort ohne private Kopie | Antwortschritt beschrieben | Kein Ticket geändert |

Die Übung belegt den Ablauf als Runbook. Sie belegt keine tägliche Sichtung, keine Reaktionszeit und keinen echten Vollzug.

Die Betreiberprobe am 28.12. belegte den Vollzug für ein neues synthetisches Rezept.
Der Betreiber meldete, entfernte und beantwortete das Rezept ohne Haushaltssperre.
Ticket #6 blieb im Verlauf sichtbar. Die Mitgliedschaft blieb unverändert.
Die Staff-Antworten in Ticket #6 und Ticket #7 waren den Meldenden sichtbar.
Die Sichtung um 02:54 UTC las nur Tickettypen und Statuswerte.
Sie fand drei beantwortete Meldungen und keine offene Meldung vom Typ `report`.
Eine dringende praktische Betreiberprobe mit Ticket #7 lief danach intern vollständig durch.
Sie entfernte ein eigenes Rezept und antwortete im selben Ticket.
Beide Staff-Antworten waren dem Meldenden sichtbar.
Keine externe Stelle wurde kontaktiert. Keine Kontosperre erfolgte.
Die Übung war kein echter Notfall.
Der direkte Chat-Meldeweg ist auf dem physischen Gerät vom 25.12. belegt.
Der Git-Abgleich bestätigt den unveränderten Meldeweg bis zum aktuellen Stand.
Eine erneute Einzelprüfung jedes Zieltyps auf Build 162 ist nicht erforderlich.
Die Haushaltssperre und Einladungssperre sind durch [fam-xevd](../testing/geraetepruefungen/2026-12/fam-xevd.md) belegt.

## Maßnahmen nach Ziel

| Ziel | Maßnahme | Kontrollschritt |
| --- | --- | --- |
| Chatnachricht | Entferne die betroffene Nachricht oder den Thread in der kontrollierten Serverumgebung. | Lade den Thread erneut. Prüfe lokale Wiederveröffentlichung. |
| Rezept | Entferne oder korrigiere das Rezept mit seinen Unterzeilen. | Prüfe Outbox und weitere Haushaltsansichten. |
| Rezeptbild | Entferne das Storage-Objekt und den Rezeptverweis. | Prüfe Bildpfad und erneute Uploads. Bereits ausgelieferte Antworten können fortbestehen. |
| Manuelles Produkt | Rufe `hide_manual_product` mit Secret API Key auf. | Prüfe neutralen Namen, leere Marke und lokale Suche. |
| Haushaltsmetadaten | Korrigiere das betroffene Feld. | Prüfe die Ansicht eines zweiten Mitglieds. |
| Account | Setze einen Auth-Ban und entferne betroffene Haushaltsmitgliedschaften. | Prüfe vorhandenes JWT, Refresh und neue Anmeldung. |

Ein Auth-Ban verhindert neue Anmeldungen und Token-Refresh. Ein bereits ausgegebenes JWT kann bis zu seinem Ablauf Daten abrufen.
Der Datenbank-Trigger sperrt geteilte Textfelder, globale manuelle Produkte und Einladungswege für dieses JWT sofort.
Andere Lesewege und bereits bestehende Realtime-Verbindungen bleiben bis zum Tokenablauf ein Restrisiko.

## Nachweis vor Release

- Prüfe mit erfundenen Testdaten Eingang, Ticketstatus und Staff-Antwort auf iOS.
- Prüfe jede Zielart und einen abgewiesenen Meldeversuch ohne Leserecht.
- Prüfe eine Haushaltssperre mit altem und neuem Einladungscode.
- Prüfe eine Kontosperre mit bestehendem JWT und einem neuen Anmeldeversuch.
- Prüfe die öffentliche Support-Seite und eine tatsächlich beantwortete Testnachricht.
- Dokumentiere Datum, Ticketnummer, Maßnahme und Ergebnis ohne Kopie des gemeldeten Inhalts.
