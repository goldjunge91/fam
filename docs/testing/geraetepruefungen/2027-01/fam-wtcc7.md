# fam-wtcc7 · Gemüse-Lasagne im Mitarbeiterbereich

Der lokale Entwurf enthält 15 Produktzuordnungen und acht Bilder. Quellen und Nutzungsrechte fehlen weiter.

Die [Dezemberakte](../2026-12/fam-wtcc7.md) dokumentiert den Ausgangsstand vom 31.12.2026 um 23:55:12 und 23:55:43 UTC.
Damals fehlten 15 Zuordnungen. Die Ölmenge und das Bild beim Vorheizen widersprachen der Vorlage.

## 01.01.2027 00:10:34 UTC · Codex · fam-wtcc7 · Lasagne, Version 2

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Simulierte Admin-Sitzung, lokaler Worker-Code, echte lokale Supabase mit CLI 3.4.0. Keine Anmeldung am Live-System.
- Die Änderungen an Produkten, Mengen und Bildzuordnungen erforderten eine erneute Prüfung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bestehenden Entwurf öffnen und Produkte laden | 15 Zutaten mit 14 Produkten | 14 erfolgreiche Produktabfragen. Beide Ölmengen nutzen ein Produkt. | BESTANDEN | Der lokale Abgleich bestätigte alle Kennungen. |
| Vorschau DE, EN und erneut DE öffnen | Titelbild und zwölf Schrittbilder mit eigenen Alternativtexten | Alle 13 Bilder laden je Sprache. Schritte 8 und 12 zeigen zwei und drei Bilder. | BESTANDEN | Bildanzahl pro Schritt 0, 1, 0, 1, 1, 1, 1, 2, 0, 1, 1, 3. |
| Prüfung öffnen | Fehlende Rechte sperren die Freigabe | 14 Hinweise zu Quellen und Rechten. Keine Mengen- oder Produktfehler. | BESTANDEN | Keine Kochprüfung, Sprachfreigabe oder Veröffentlichung. |

Die lokalen Bildschirmfotos liegen unter `.tmp/fam-wtcc7-review/lasagna-{review,photos}-1440.png`.
Das zweite Bild zeigt eine Prüfgalerie aus der Vorschau. Die Website enthält diese Galerie nicht.

## 01.01.2027 00:28:03 UTC · Codex · fam-wtcc7 · Lasagne, Version 3

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Simulierte Admin-Sitzung, lokaler Worker-Code, echte lokale Supabase mit CLI 3.4.0. Kein Live-Zugriff.
- Seit 00:10:34 UTC entfielen fünf unpassende Bilder im Entwurf. Die Wiederholung prüft Auswahl und Reihenfolge.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwurf erneut öffnen | Version 3 mit unveränderten Produkten | 14 erfolgreiche Produktabfragen, keine Fehler | BESTANDEN | Der vorherige Dateivergleich bestätigte die Originale in Version 2. |
| DE, EN und erneut DE anzeigen | Titelbild und sieben passende Schrittbilder | Acht Bilder laden jeweils mit eigenen Alternativtexten. | BESTANDEN | Schritte 6, 7, 8, 11 und 12 zeigen 1, 1, 2, 1 und 2 Bilder. |
| Prüfbereich öffnen | Rechte aller aktiven Bilder prüfen | Neun Hinweise zu Quellen und Rechten einschließlich Rezept | BESTANDEN | Keine Freigabe. Die Vorschau nennt bei Schritt 6 eine Pfanne, die Anleitung einen Topf. |

Lokale Bildschirmfotos unter `.tmp/fam-wtcc7-review/lasagna-v3-{review,photos}-1440.png`. Die Galerie dient nur der Sichtprüfung.

## 01.01.2027 00:29:03 UTC · Codex · fam-wtcc7 · Lasagne, Version 4

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Simulierte Admin-Sitzung, lokaler Worker-Code, echte lokale Supabase mit CLI 3.4.0. Kein Live-Zugriff.
- Die Wiederholung prüft die geänderten Bildbeschreibungen aus dem Lauf um 00:28:03 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Version 4 öffnen und Vorschau DE, EN, DE prüfen | Acht Bilder mit passenden Texten. Schritt 6 beschreibt die Zwiebel. | Der Text beschreibt in beiden Sprachen glasige Zwiebelwürfel. Keine Pfanne oder Folie. | BESTANDEN | Lokale Prüfgalerie `.tmp/fam-wtcc7-review/lasagna-v4-photos-1440.png` |
| Prüfbereich öffnen | Rechte fehlen weiterhin | Neun Hinweise samt Rezept. Alle 14 Produktabrufe erfolgreich. | BESTANDEN | Lokales Bildschirmfoto `.tmp/fam-wtcc7-review/lasagna-v4-review-1440.png`. Keine Koch- oder Sprachfreigabe. |

## 01.01.2027 02:16:26 UTC · Codex · fam-wtcc7 · Navigation nach der Plattformanmeldung

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Simulierte Anmelde-, Rollen- und Datenantworten. Keine echte Anmeldung oder Berechtigungsänderung.
- Die [Dezemberakte](../2026-12/fam-wtcc7.md) prüfte die Rollen getrennt. Der gemeldete fehlende Menüpunkt erforderte den Vergleich mit einer Doppelrolle.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bei der Administration nur mit Plattformrolle anmelden | KI-Nutzung ohne Rezeptzugriff | Rezeptredaktion bleibt ausgeblendet | BESTANDEN | Lokales Bildschirmfoto `.tmp/fam-wtcc7-review/platform-only-jan-1440.png` |
| Abmelden, mit beiden Adminrollen anmelden und Rezeptredaktion öffnen | Link sichtbar, Mitarbeiterverwaltung erreichbar | Wechsel zu `/admin/rezepte/` mit Mitarbeiterliste erfolgreich | BESTANDEN | Lokale Bildschirmfotos `.tmp/fam-wtcc7-review/platform-{combined,open}-jan-1440.png` |

Der aktive Cloudflare-Worker vom 31.12.2026 um 19:51 UTC enthielt beim Abgleich keine Rezept-API.
In der gehosteten Migrationshistorie fehlten alle vier Rezeptmigrationen vom 31.12.2026. Die konkrete Kontorolle blieb ungeprüft.

## 01.01.2027 02:55:51 UTC · Codex · fam-wtcc7 · Automatische Rezeptrechte

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.
- Neue Vorgabe seit 02:16:26 UTC. Die Plattformrolle allein gewährt jetzt alle Rezeptrechte.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nur mit Plattformrolle anmelden | Rezeptredaktion sichtbar | Link im Adminmenü sichtbar | BESTANDEN | Kein Live-Konto. |
| Link öffnen und Team prüfen | Alle Entwürfe und Mitarbeiterverwaltung erreichbar | Fünf Entwürfe und fünf Vorlagen. Nur reguläre Mitarbeiter haben eine Rollenauswahl. | BESTANDEN | Echte lokale Rezeptdaten. |
| Plattformrolle entziehen und Team neu laden | Daten verschwinden | Anmeldung sichtbar, Teamliste leer | BESTANDEN | Simulierter Entzug ohne weitere Rezeptrolle. |

Lokale Bildschirmfotos unter `.tmp/fam-wtcc7-review/super-admin-{nav,recipes,revoked}-1440.png`.

## 01.01.2027 03:01:42 UTC · Codex · fam-wtcc7 · Produktive Website

- HTTP-Prüfung mit Node 24.21.0 unter macOS 26.7.1. Kein Gerätetest. App-Version, Build, Profil und Update entfallen.
- Website auf a37936c0 mit lokalen Änderungen. Cloudflare liefert seit 03:01:08 UTC Version `09743e3b-c814-425f-ba92-46e2c0b0124c` vollständig aus.
- Supabase-Projekt `ivvebtqasotqpikuydov`. Die Migrationshistorie bestätigt alle vier Rezeptmigrationen vom 31.12.2026.
- Die produktiven Anfragen nutzten keine angemeldete Sitzung. Die Desktopprüfung um 02:55:51 UTC belegt die Rolle lokal.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Adminbereich, Redaktion, drei Skripte und Impressum abrufen | Aktueller Stand erreichbar | Sechs Antworten mit HTTP 200 | BESTANDEN | Der erste HTML-Vergleich meldete zusätzliches Cloudflare-Skript. Ohne diesen Zusatz stimmen beide Seiten und alle drei Skripte überein. |
| Sitzung, Rezepte, Team und Nutzung ohne Anmeldung abrufen | Zugriff verweigert | Vier Antworten mit HTTP 401 | BESTANDEN | Keine produktive Anmeldung als Super-Admin. |
| Worker-Quelle, Teamtest und temporäres Paket abrufen | Dateien gesperrt | Drei Antworten mit HTTP 404 | BESTANDEN | Der erste Prüfablauf verglich irrtümlich auch die Fehlerseite mit der Testdatei. |
| Fünf Vorlagen mit produktiven Katalogdaten lokal übernehmen | Jede Vorlage ergibt einen Entwurf | Fünf lokale Antworten mit HTTP 201. Zwölf Bilder lesbar. | BESTANDEN | Der erste Prüfablauf erwartete die falsche Zieltabelle. Wiederholung mit simulierter Anmeldung und lokal abgefangenen Schreibzugriffen. |

Der neue Stand ersetzt das Deployment vom 31.12.2026 um 19:51 UTC.
Die Rechteprüfung für die produktive Datenbank bestand. Der private Bildspeicher akzeptiert JPEG, PNG und WebP bis 5 MiB.
Der Testlauf `test_3943_01-01-27.log` bestätigte lokal 127 Website-Tests in zwölf Testdateien.
Die Typprüfung bestand. Es gab keine Veröffentlichung von Rezeptinhalten.

## 01.01.2027 03:27:46 UTC · Codex · fam-wtcc7 · Getrennte Verwaltungsseiten

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Als Super-Admin zwischen KI-Nutzung, Rezeptredaktion und Mitarbeitern wechseln | Je eine Seite mit passendem aktivem Link | Drei eigene Adressen und getrennte Inhalte. Erst die Mitarbeiterseite lädt die Liste. | BESTANDEN | Frühere Rechteprüfung um 02:55:51 UTC. Der neue Test prüft die Navigation mit dem bisherigen Worker. |
| Mitarbeiterseite neu laden, abmelden und erneut anmelden | Liste verschwindet und kehrt erst nach Anmeldung zurück | Direkter Wiedereinstieg und Wechsel zur KI-Nutzung funktionieren. | BESTANDEN | Zwei simulierte Mitarbeiter. Keine echte Anmeldung. |

Lokale Bildschirmfotos unter `.tmp/fam-wtcc7-review/sidebar-{usage,recipes,staff}-1440.png`.

## 01.01.2027 03:28:56 UTC · Codex · fam-wtcc7 · Eigene Rezeptfassung freigeben

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Als Super-Admin eigenes Bananen-Porridge öffnen, Selbstprüfung wählen, zwölf Minuten und eine Portion bestätigen | Kochprüfung abschließen | Zwei Antworten mit HTTP 200. Status wechselt zu translation. | BESTANDEN | Identität und Eingaben simuliert. Keine tatsächliche Kochprüfung. |
| Sprachprüfung selbst übernehmen und bestätigen | Eigene Fassung freigeben | Zwei Antworten mit HTTP 200. Status approved. | BESTANDEN | Lokales Bildschirmfoto `.tmp/fam-wtcc7-review/self-approved-1440.png`. |
| Deutsch und Englisch auswählen und Veröffentlichung bestätigen | Beide Texte im lokalen Katalog | HTTP 200, Status published und zwei Datensätze für das Rezept. | BESTANDEN | Lokales Bildschirmfoto `.tmp/fam-wtcc7-review/self-published-1440.png`. Keine produktiven Rezeptänderungen. |

## 01.01.2027 03:34:16 UTC · Codex · fam-wtcc7 · Abschluss am Desktop

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zwischen Mitarbeitern und Rezepten wechseln und ein Rezept öffnen | Passendes Menü und Aktionsleiste | Neues Rezept erscheint nur in der Liste. | BESTANDEN | Wiederholung nach Anpassung der Kopfzeile. |
| Eigene Fassung kochen und sprachlich bestätigen, beide Sprachen veröffentlichen | Beide Texte im Katalog | Vier Prüfaktionen und Veröffentlichung mit HTTP 200. Zwei Einträge im lokalen Sprachkatalog. | BESTANDEN | Wiederholung von 03:28:56 UTC nach Änderung der Prüfhistorie. Simulierte Prüfeingaben. |
| Mitarbeiter öffnen, Plattformrolle durch Redaktion ersetzen und neu laden | Nur die Rezeptredaktion bleibt sichtbar | Direkte Weiterleitung zur Redaktion. Nur ein sichtbarer Link. Team und Pilotübernahme fehlen. | BESTANDEN | Rollenwechsel simuliert. |

Lokale Bildschirmfotos unter `.tmp/fam-wtcc7-review/final-{sidebar,approved,published}-1440.png`.

## 01.01.2027 03:35:43 UTC · Codex · fam-wtcc7 · Produktive Seitenleiste und Selbstfreigabe

- HTTP-Prüfung mit Node 24.21.0 unter macOS 26.7.1. Kein Gerätetest. App-Version, Build, Profil und Update entfallen.
- Website auf a37936c0 mit lokalen Änderungen. Cloudflare liefert seit 03:35:38 UTC Version `73ba1095-b8ba-48e7-aee8-069a4a361b46` für alle Anfragen aus.
- Produktionsprojekt `ivvebtqasotqpikuydov` mit unverändertem Schema. Die Prüfung nutzte keine angemeldete Sitzung.
- Die lokale Wrangler-Sitzung war abgelaufen. Die verbundene Cloudflare-Schnittstelle übernahm das Wrangler-Paket und elf geänderte Webdateien.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Drei Seiten, neun Skripte und Styles sowie das Impressum abrufen | Aktuelle Verwaltungsseiten verfügbar | 13 Antworten mit HTTP 200. Die zwölf Verwaltungsdateien stimmen nach Abzug des Cloudflare-Zusatzes überein. | BESTANDEN | Direkter Abruf auf scrappy.tozzi-test.de. |
| Sitzung, Rezepte, Team und KI-Nutzung ohne Anmeldung abrufen | Zugriff verweigert | Vier Antworten mit HTTP 401 | BESTANDEN | Keine produktive Anmeldung mit Super-Admin-Konto. |
| Worker-Quelle, Navigationstest und temporäres Paket abrufen | Dateien gesperrt | Drei Antworten mit HTTP 404 | BESTANDEN | Keine Rezeptänderung im produktiven Katalog. |

Cloudflare bestätigt die neue Prüflogik und alle fünf benötigten Bindungen.
Der lokale Lauf `test_3956_01-01-27.log` bestätigte 141 Tests in zwölf Dateien. Die Typprüfung bestand.
Die Desktopprüfung um 03:34:16 UTC belegt die Selbstfreigabe am lokalen System.

## 01.01.2027 03:42:30 UTC · Codex · fam-wtcc7 · Katalogentwürfe

- Lokales HTML-Modell auf a37936c0. Playwright und Chrome 159.0.8154.113 unter macOS 26.7.1, Desktop mit 1440 × 940 Pixeln.
- Mac-Modell unbekannt. App-Version, Build, Profil und Update entfallen. Kein Backend. Simulierte Super-Admin-Ansicht und Produkttreffer.
- Vergleich mit 03:34:16 UTC. Diese Vorschau ergänzt Katalog, Produktsuche und Import und verändert die produktive Website nicht.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| A und B nach Porridge durchsuchen, Produkt verknüpfen, Waivy-Auswahl bestätigen, catalog.v2.json lesen | 29 lokale Rezepte anzeigen | Beide Entwürfe lesen die Datei und zeigen die Auswahl. | BESTANDEN | Kein Serverzugriff. |
| Von B zur Galerie wechseln und Produkt verknüpfen | Ein eindeutiger Treffer je Produkt | Der geschlossene Dialog behielt einen zweiten Treffer im Dokument. | FEHLGESCHLAGEN | Playwright brach wegen doppeltem Ziel ab. Dateiimport in C blieb offen. |

## 01.01.2027 03:42:58 UTC · Codex · fam-wtcc7 · Korrigierte Vorschau

- Lokales HTML-Modell auf a37936c0. Playwright und Chrome 159.0.8154.113 unter macOS 26.7.1, Desktop mit 1440 × 940 Pixeln.
- Mac-Modell unbekannt. App-Version, Build, Profil und Update entfallen. Kein Backend. Simulierte Super-Admin-Ansicht und Produkttreffer.
- Vergleich mit 03:34:16 UTC. Diese Vorschau ergänzt Katalog, Produktsuche und Import und verändert die produktive Website nicht.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| A, B und C wechseln, Porridge suchen und Produkt verknüpfen | Je ein aktives Suchziel | Alle drei Varianten verknüpfen den ausgewählten Beispieltreffer. | BESTANDEN | Der geschlossene Dialog entfernt nun seine Inhalte. Korrektur zu 03:42:30 UTC. |
| In allen Varianten Waivy auswählen, Bestätigung prüfen und catalog.v2.json lesen | Auswahl erfordert Bestätigung. Datei ergibt 29 Rezepte. | Alle Varianten verlangen die Bestätigung und erkennen 29 Rezepte. | BESTANDEN | Lokale Vorschau, keine Übertragung und keine Veröffentlichung. |

[Interaktive Entwürfe](../../../tasks/mehrsprachige-rezepte/katalog-entwuerfe.html). Die Vorschau enthält zwölf Rezeptbeispiele und die Titelpaare der 7.641 archivierten Kennungen.

## 01.01.2027 04:00:09 UTC · Codex · fam-wtcc7 · Variante C am Desktop

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Galerie, Veröffentlichungen und zweite Seite öffnen | Acht Plätze pro Seite | Acht Rezepte und Wechsel ab dem neunten Eintrag. | BESTANDEN | Neuer Katalog nach Entwurfsauswahl. |
| Beide Waivy-Dateien öffnen, 40 und alle Treffer auswählen | 7.641 Paare ohne Schreibzugriff | 7.641 Paare. Die Vorschau überträgt keine Rezeptdatei. | BESTANDEN | Originaldateien nur lokal. |
| Einzelnes archiviertes Paar prüfen und bestätigen | Start erst nach Bestätigung | Eine deutsche und eine englische Fassung im Entwurf. | BESTANDEN | Lokale Archivkopie. |
| Titel ändern, speichern und zur Galerie wechseln | Neuer Titel sichtbar | Galerie zeigt den geänderten Reis. Kein horizontaler Überlauf. | BESTANDEN | Ohne Veröffentlichung. |

## 01.01.2027 04:00:48 UTC · Codex · fam-wtcc7 · Produktsuche mit Open Food Facts

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Porridge öffnen, Haferflocken tippen und direkt Enter drücken | Treffer im Editor | Open Food Facts lieferte Treffer. | BESTANDEN | Live-Abfrage über den lokalen Worker. |
| Produkt verknüpfen, speichern, erneut öffnen und lösen | Zuordnung bleibt bis zum Lösen bestehen | Haferflocken erschienen nach dem Öffnen. Lösen und Speichern gelangen. | BESTANDEN | Nur lokale Produkt- und Entwurfsdaten geändert. |

## 01.01.2027 04:02:25 UTC · Codex · fam-wtcc7 · Kompakte Zutatenzeilen und Katalogübernahme

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Layoutwechsel erneut Haferflocken über Enter suchen, verknüpfen, speichern und lösen | Zuordnung bleibt bedienbar | Die Aktionen aus 04:00:48 gelangen erneut. | BESTANDEN | Live-Abfrage bei Open Food Facts. |
| Overnight Oats aus dem Katalog öffnen und Zutaten aufklappen | Kopfbild und Felder erscheinen | Bild und deutsche Zutatenfelder sind sichtbar. | BESTANDEN | Lokale Datenbank, kein horizontaler Überlauf. |

## 01.01.2027 04:05:10 UTC · Codex · fam-wtcc7 · Cloudflare und Abschlussprüfung

- Desktop mit macOS 26.7.1, Modell unbekannt. Node 24.21.0 für die HTTP-Prüfung. Kein App-Build und kein Update.
- Stand a37936c0 mit lokalen Website-Änderungen. Cloudflare liefert seit 04:04:57 UTC Version `2bb86926-385b-4f93-b5ef-568466a7783b` zu 100 Prozent aus.
- Ziel [Rezeptredaktion](https://scrappy.tozzi-test.de/admin/rezepte/). Die HTTP-Prüfung verwendet keine Sitzung. Die Schreibtests verwenden ausschließlich lokale Daten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Webdateien und Zugriffsgrenzen mit 31 Anfragen prüfen | Aktuelle Dateien, geschützte Schnittstellen, keine internen Quellen | Alle 31 Antworten entsprechen den Erwartungen. Schnittstellen ohne Anmeldung liefern 401. Interne Quellen liefern 404. | BESTANDEN | Kein angemeldeter Produktionslauf. |
| Worker und Konfiguration prüfen | Galerie, Import, Produktsuche und bisherige Rechte aktiv | Cloudflare bestätigt eine aktive Version und unveränderte Bindungstypen. | BESTANDEN | Keine produktiven Rezeptänderungen. |
| Website-Tests und Typen prüfen | Alle gezielten Tests erfolgreich | 159 Tests aus 16 Gruppen, Typecheck und Biome bestanden. | BESTANDEN | Lokaler Lauf. Keine Aussage zur CI. |
| Waivy-Kennungen und Rezeptstruktur vergleichen | Alle Paare gültig | 7.641 deutsche und englische Paare passen zu 7.641 Archivkennungen. Alle 30 veröffentlichten Rezepte sind lesbar. | BESTANDEN | Nur Lesezugriffe im gehosteten Katalog. |
| Lokales OFF-Produkt erneut per Barcode suchen | Identischer Treffer nach wiederholter Übernahme | Die alte Fassung verfehlte den Barcode. Die Korrektur überspringt die Textbewertung bei exaktem Barcode. | BESTANDEN | Korrektur, Rückbau mit Fehler und erneuter Erfolg. |
| Archivierte Zutaten im Editor öffnen | Produktwahl sichtbar und gesperrt | Die entfernte Ergebnisliste verursachte zunächst einen Fehler. Der korrigierte Editor zeigt die gesperrte Produktwahl. | BESTANDEN | Gezielter Test bestand vor und nach dem fehlschlagenden Rückbau. |

## 01.01.2027 04:15:13 UTC · Codex · fam-wtcc7 · Produktsuche im Archiv

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Archiv öffnen und nach Kennung suchen | Ein archiviertes Rezept auswählen | Der Test griff vor dem Laden des Archivs auf acht bisherige Treffer zu. | BLOCKIERT | Werkzeugfehler. Der Lauf von 04:02:25 prüfte bearbeitbare Rezepte. |

## 01.01.2027 04:15:27 UTC · Codex · fam-wtcc7 · Archivfehler nachgestellt

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Laden des Archivs ein Rezept als Super-Admin öffnen und Produktsuche prüfen | Die Suche öffnet sich | Die Schaltfläche war deaktiviert. | FEHLGESCHLAGEN | Wiederholung von 04:15:13. Die Bearbeitungssperre umfasste auch die Suche. |

## 01.01.2027 04:16:18 UTC · Codex · fam-wtcc7 · Archivsuche und ausdrückliche Rücknahme

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Wie um 04:15:27 suchen und Milch eingeben | Suche ohne Bearbeitung | Milch erschien. Rezept und Verknüpfungen blieben gesperrt. | BESTANDEN | Kein Schreibzugriff bei Suche und Abbruch. |
| Entarchivieren abbrechen, danach bestätigen | Suchbegriff bleibt erhalten | Nach Bestätigung genau eine Rücknahme. Milch blieb im Suchfeld. | BESTANDEN | Lokale Supabase, simulierte Super-Admin-Rolle. |
| Milch verknüpfen, speichern und unter Entwürfe erneut öffnen | Produkt bleibt verknüpft | Der unveröffentlichte Entwurf enthielt Milch. | BESTANDEN | Desktop ohne horizontalen Überlauf. |

## 01.01.2027 04:17:14 UTC · Codex · fam-wtcc7 · Archivsuche auf Cloudflare

- Desktop mit macOS 26.7.1, Modell unbekannt. Node 24.21.0 für die HTTP-Prüfung. Kein App-Build und kein Update.
- Stand a37936c0 mit lokalen Website-Änderungen. Cloudflare liefert Version `1c54444c-f9fd-46f1-bfbf-3a8c92e0297c` zu 100 Prozent aus.
- [Rezeptredaktion](https://scrappy.tozzi-test.de/admin/rezepte/) ohne Anmeldung geprüft. Die angemeldeten Abläufe von 04:16:18 liefen lokal.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Rollen bei archivierter Produktsuche prüfen | Administration und Redaktion dürfen suchen. Prüfer bleiben gesperrt. | Mit der alten Sperre scheiterten beide berechtigten Rollen. Die Korrektur bestand vor und nach dem Rückbau. | BESTANDEN | 161 Website-Tests, Typecheck und Biome bestanden. |
| Website nach der Korrektur zu 04:15:27 abrufen | Geprüfte Dateien aktiv und Schnittstellen geschützt | 32 HTTP-Prüfungen bestanden. Die vier geänderten Dateien entsprechen dem lokalen Stand. | BESTANDEN | Keine produktiven Rezeptänderungen. |

## 01.01.2027 04:43:58 UTC · Codex · fam-wtcc7 · Zutaten nach dem Umbau der Galerie prüfen

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- Wrangler 4.177.0, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zwei Zeilen Olivenöl verwenden. Ein Produkt wählen. Schritte hinzufügen, wechseln und lösen. | Zuordnungen bleiben unabhängig. | Nur die erste Zeile enthält ein Produkt und Schritt zwei. Die zweite enthält nur Schritt eins. | BESTANDEN | Der lokale Server bestätigte die gespeicherten Zuordnungen. |
| Bei 400 g Zucchini im ersten Schritt `@Zucchini200` wählen. Danach 401 g und wieder 200 g eingeben. | Der Editor meldet die Überschreitung und berechnet die Restmenge. | Der Editor beanstandete 401 g. Nach der Korrektur blieben 200 g übrig. | BESTANDEN | Zubereitung und Zutaten zeigen dieselbe Zuordnung. |
| Zucchini auf Deutsch und Englisch umbenennen. Zeile verschieben, speichern und neu laden. | Der Verweis bleibt erhalten. | Beide Namen und die neue Reihenfolge blieben gespeichert. Der Schritt enthält weiter 200 g. | BESTANDEN | 17 API-Aufrufe, keine Skriptfehler. Lokaler Beleg `.tmp/fam-wtcc7-review/acceptance-links-1440.png`. |

## 01.01.2027 04:44:35 UTC · Codex · fam-wtcc7 · Abnahme aller sechs Kriterien

- Die technischen Prüfungen bestanden. Für den zweisprachigen Pilot fehlen fachliche Freigaben.
- Stand `a37936c0` mit lokalen Änderungen, macOS 26.7.1, Mac-Modell unbekannt. Kein nativer Build, Profil oder Update.
- Grundlage sind der Bead, der [Plan](../../../../tasks/mehrsprachige-rezepte/plan.md#pilot-und-abnahme) und das [Dezemberprotokoll](../2026-12/fam-wtcc7.md).
- Typprüfung und 233 gezielte Jest-Tests bestanden. Davon betreffen 161 die Website, 60 den App-Katalog und zwölf die Pilotvorlagen.
- Der Testlauf setzte die lokale Supabase zurück. Alle 61 Datenbanktests bestanden mit Supabase CLI 3.4.0.
- Die Datenbanktests prüften den Editor, die Veröffentlichung und die Lasagne-Nährwerte.
- Um 04:41:49 UTC las Codex den produktiven Katalog und den Prüfstatus der fünf Rezepte. Keine Änderungen am Produktivsystem.
- Die Desktopläufe nutzten simulierte Rollen. Die Prüfung um 04:43:58 wiederholte die Zutatenfälle nach dem Umbau der Galerie.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 1. Zugriff auf Entwürfe und Fotos mit verschiedenen Rollen prüfen. Rechte entziehen. | Der Server prüft jede Aktion. Entwürfe und Fotos bleiben privat. | Unberechtigte Zugriffe scheiterten. Die Sitzung verlor den Zugriff nach Rollenentzug. | BESTANDEN | Server- und Datenbanktests. Desktop am 31.12. um 21:36:57 und am 01.01. um 03:34:16 UTC. |
| 2. Gleichnamige Zutaten getrennt mit Produkten und Schritten verbinden. Zuordnungen ändern und lösen. | Nur die gewählte Zeile ändert sich. | Die beiden Ölzeilen behielten getrennte Zuordnungen. Die Produktsuche erlaubte Verknüpfen und Lösen. | BESTANDEN | Desktop am 01.01. um 04:02:25 und 04:43:58 UTC. |
| 3. Verweise und Mengen in der Zubereitung prüfen. | Fehlende Verweise und Überschreitungen melden. | Bei 400 g und `@Zucchini200` blieben 200 g. Der Editor meldete 401 g und fehlende Verweise. | BESTANDEN | Desktop um 04:43:58 UTC und `recipe-domain.test.ts`. |
| 4. Umbenennen, übersetzen, verschieben, neu laden und konkurrierende Fassungen speichern. | Zuordnungen bleiben erhalten. Konflikte verhindern Überschreiben. | Der Verweis blieb erhalten. Der Dienst wies veraltete Änderungen zurück. | BESTANDEN | Desktop um 04:43:58 UTC, Konflikt am 31.12. um 23:29:47 UTC und Entwurfstests. |
| 5. Prüfrollen trennen, eigene Fassung als Super-Admin prüfen und freigeben. Texte nach Freigabe ändern. | Nur Super-Admins dürfen sich selbst prüfen. Nur die Administration veröffentlicht vollständig geprüfte Fassungen. | Die Rollenregeln griffen. Änderungen entzogen die betroffenen Freigaben. | BESTANDEN | `recipe-review.test.ts`, Desktop am 31.12. um 21:38:41 und am 01.01. um 03:34:16 UTC. Simulierte Prüfberichte. |
| 6. Beide Sprachen abrufen. Rücknahme, Archiv und Haushaltskopie lokal prüfen. | Ein Treffer je Rezept. Deutsch ersetzt fehlendes Englisch. Die Kopie bleibt unverändert. | Produktiv 30 veröffentlichte Rezepte, davon kein Waivy-Rezept. Beide Abfragen lieferten je fünf eindeutige Pilotkennungen. Alle fünf englischen Anfragen lieferten Deutsch. | BESTANDEN | Produktive Leseprüfung. Lokaler Versuch vom 31.12. um 23:55:43 UTC sowie aktuelle Veröffentlichungs- und SQLite-Tests. |
| 6. Fachliche Pilotabnahme laut Plan prüfen. | Fünf geprüfte Originale und fünf freigegebene englische Fassungen. | Der produktive Editor enthält nur für das Bananen-Porridge einen Entwurf. Keine der fünf Kennungen belegt eine Kochprüfung oder Sprachfreigabe. | BLOCKIERT | Keine veröffentlichte englische Fassung. Lokale Simulationen belegen keine fachliche Abnahme. |

Zum Pilot gehören Bananen-Porridge, Linsensuppe mit Karotten, Spaghetti Bolognese, Apfel-Crumble und mediterrane Gemüse-Lasagne.
Der letzte lokale Lasagne-Lauf um 00:29:03 UTC zeigte neun offene Rechtehinweise für das Rezept und acht Bilder.
Der eigenständige Bead `fam-nfqla` umfasst den automatischen Bildimport aus verschiedenen Quellen.
Dieser Import ist keine Voraussetzung für die Abnahme von `fam-wtcc7`.
