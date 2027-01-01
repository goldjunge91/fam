# Rezeptverwaltung im Mitarbeiterbereich

Der Browser öffnet die lokalen Webdateien in einem eigenen Profil. Kein Lauf verwendet echte Konten oder versendet Einladungen.

Grundlage ist `a37936c0` mit lokalen Änderungen. App-Version, Build, Profil und Update entfallen für die Website.

Geprüfte Quellen sind Beads einschließlich `fam-3lnu`, Git, Website-Berichte, Prüfverzeichnis, App-Store-Unterlagen und lokale Belegordner.
Für die neuen Rollen fand ich keinen älteren Browsernachweis.

Die Browserläufe mit lokalem Supabase simulieren die Anmeldung und rufen den Entwurfsdienst direkt auf.
Der Dienst nutzt die lokale Datenbank und den privaten Bildspeicher.
Separate Tests prüfen die Rollenabfragen des Workers mit simulierten Antworten von Supabase Auth.

Lokale Bildschirmaufnahmen vom Abschlusslauf liegen im ignorierten Ordner `.tmp/fam-wtcc7-review/`.
Die Dateien fehlen in anderen Arbeitskopien.

- [Entwurf mit privatem Bild](../../../.tmp/fam-wtcc7-review/editor-1440.png)
- [Eingabe einer Teilmenge](../../../.tmp/fam-wtcc7-review/mention-1440.png)
- [Kochschritte im schmalen Browser](../../../.tmp/fam-wtcc7-review/step-390.png)
- [Veröffentlichte Sprachen am Desktop](../../../.tmp/fam-wtcc7-review/published-1440.png)
- [Versionsvergleich am Desktop](../../../.tmp/fam-wtcc7-review/live-comparison-1440.png)
- [Archivierter Stand am Desktop](../../../.tmp/fam-wtcc7-review/archived-1440.png)

Ab 23:28 Uhr gilt der Desktop als Arbeitsplatz der Redaktion. Die früheren schmalen Ansichten dokumentieren den ursprünglichen Prüfplan.

## 2026-12-31 19:52:18 UTC · Codex · fam-wtcc7 · Ausgangsstand

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 und 390 × 844 Pixeln.
- Bestehendes Adminformular mit lokalen Änderungen zur Erstvergabe. Keine Sitzung und kein Backend.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| `/admin/` ohne Sitzung öffnen | Anmeldung ohne Nutzerdaten | Beide Größen zeigen das Formular. Kein API-Aufruf. | BESTANDEN | Der Browser zeigt bereits die Links für Nutzer und KI-Nutzung. Die Links enthalten keine Nutzerdaten. |

## 2026-12-31 20:00:09 UTC · Codex · fam-wtcc7 · Abmeldung bei verzögerter Antwort

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 und 390 × 844 Pixeln.
- Lokale Anmeldeseite mit neuer Rollenabfrage. Simulierte HTTP-Antworten für die Plattformrolle. Kein Supabase-Zugriff.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmeldung ohne Sitzung öffnen | Keine internen Links | Navigation bleibt ausgeblendet. | BESTANDEN | Beide Breiten. |
| Nutzungsantwort aufhalten, abmelden und Antwort freigeben | Keine Kontodaten nach Abmeldung | Eine verspätete Zeile steht erneut im ausgeblendeten Seiteninhalt. | FEHLGESCHLAGEN | Beide Breiten. Die Anmeldeseite bleibt sichtbar. |

## 2026-12-31 20:02:07 UTC · Codex · fam-wtcc7 · Abmeldung und Rollenentzug

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Fall von 20:00:09 mit Plattformrolle wiederholen | Keine Kontodaten nach Abmeldung | Die verspätete Antwort hinterlässt keine Nutzerzeile. | BESTANDEN | Beide Breiten. |
| KI-Nutzung öffnen, Plattformrecht entziehen, Aktualisieren drücken | Daten verschwinden bei HTTP 403 | Beide Fenster zeigen die Anmeldung ohne Nutzerzeilen. | BESTANDEN | Der Browser erhielt beim zweiten Abruf eine simulierte Ablehnung. |

## 2026-12-31 20:02:26 UTC · Codex · fam-wtcc7 · Gegenprobe zur Abmeldung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abmeldung wie um 20:00:09, ohne Prüfung der Sitzung beim Empfang | Keine Nutzerzeile nach Abmeldung | Auf beiden Breiten erscheint erneut eine versteckte Zeile. | FEHLGESCHLAGEN | Erwartete Gegenprobe. Nur die ausgelieferte Testkopie ließ die Sitzungsprüfung aus. |

## 2026-12-31 20:02:30 UTC · Codex · fam-wtcc7 · Schutz wieder aktiv

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Abmeldung wie um 20:02:26 mit unveränderter Arbeitsdatei | Keine Nutzerzeile nach Abmeldung | Beide Breiten enthalten null Nutzerzeilen. | BESTANDEN | Die Sitzungsprüfung verwirft die verspätete Antwort. |

## 2026-12-31 20:04:50 UTC · Codex · fam-wtcc7 · Rezeptrollen

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Rezeptbereich ohne Sitzung öffnen | Nur Anmeldung | Keine Datenanfrage. | BESTANDEN | Beide Breiten. |
| Redaktion und Prüfung anmelden | Weder Mitarbeiterliste noch KI-Nutzung | Beide Rollen öffnen die Redaktion ohne Verwaltungsdaten. | BESTANDEN | Das Netzwerk zeigt nur Anmeldung und Sitzungsabfrage. |
| Rezeptadministration anmelden | Nur Mitarbeiterliste | Die Seite zeigt das simulierte Redaktionskonto. | BESTANDEN | Kein Nutzungsabruf. |
| Recht bei offener Liste entziehen und Liste aktualisieren | HTTP 403 entfernt Mitarbeiterdaten | Die alte Zeile bleibt sichtbar. | FEHLGESCHLAGEN | Auf beiden Breiten bricht die Fehlerbehandlung vor der Bereinigung ab. |

## 2026-12-31 20:08:31 UTC · Codex · fam-wtcc7 · Gemeinsame Sitzung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 768 × 844 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Rezeptbereich direkt oder mit laufender Sitzung öffnen | Anmeldung oder Rezeptbereich | Ohne Einladung erscheint das Einladungsformular. | FEHLGESCHLAGEN | Die Seite behandelt das Ergebnis der gemeinsamen Prüfung stets als Einladung. |
| Vom allgemeinen Login mit abgelaufener Sitzung wechseln | Sitzung erneuern, Mitarbeiterliste laden | Erneuerung erfolgreich. Weiterleitung endet im Einladungsformular. | BLOCKIERT | Kein Abruf der Liste. |
| Einladung öffnen, abweichende und passende Passwörter eingeben | Nur passende Werte senden | Nur ein Aufruf. Prüfung öffnet sich ohne Nutzungsdaten. | BESTANDEN | Gültiger Link mit simulierten Sitzungsdaten. |
| Ungültige Einladung öffnen und neu laden | Anmeldung erscheint | Einladungsformular bleibt sichtbar. | FEHLGESCHLAGEN | Alle drei Breiten. |

## 2026-12-31 20:54 UTC · Codex · fam-wtcc7 · Wiederholung nach Sitzungsänderung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 768 × 844 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Chrome für die drei Prüffälle aus der Sandbox starten | Browser öffnet | Chrome beendet den Start mit SIGABRT. | BLOCKIERT | Kein Produktaufruf. Die folgenden Läufe verwenden ein isoliertes Profil außerhalb der Sandbox. |

## 2026-12-31 20:54:23 UTC · Codex · fam-wtcc7 · Rollen und Rechteentzug

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 768 × 844 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Fälle von 20:04:50 und 20:08:31 wiederholen | Getrennte Daten und Navigation | Alle drei Rezeptrollen ohne KI-Aufruf. Nur die Administration erhält Mitarbeiterdaten. | BESTANDEN | Der direkte Einstieg zeigt die Anmeldung. Die Plattformrolle öffnet die Nutzung. |
| Mitarbeiterliste nach Entzug aktualisieren | Anmeldung ohne Mitarbeiterdaten | Keine alte Zeile nach HTTP 403. | BESTANDEN | Alle drei Breiten. |

## 2026-12-31 20:54:29 UTC · Codex · fam-wtcc7 · Mitarbeiterverwaltung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 768 × 844 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Allgemeine Anmeldung, Erneuerung nach HTTP 401, Weiterleitung | Rezeptadministration öffnet | Eine Erneuerung, kein Nutzungsabruf. | BESTANDEN | Alle drei Breiten. |
| Prüfung einladen, auf Redaktion ändern und Zugriff entziehen | Die Liste folgt allen drei Änderungen | Rolle und Liste stimmen nach jeder Aktion. | BESTANDEN | Keine echten Einladungen oder Rollenänderungen. |

## 2026-12-31 20:54:33 UTC · Codex · fam-wtcc7 · Einladungen

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 768 × 844 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gültigen Link mit ungleichen und gleichen Passwörtern prüfen | Nur passende Werte senden | Die Prüfung öffnet sich nach einem Aufruf. | BESTANDEN | Alle drei Breiten. |
| Ungültigen Link öffnen | Zugriff verweigern | Fehlermeldung ohne Passwortformular. | BESTANDEN | Der Test erwartete irrtümlich sofort die Anmeldeschaltfläche. Die Bildschirmaufnahme bestätigt die Fehlermeldung. |
| Nach ungültigem Link zur Anmeldung zurückkehren | Anmeldung erscheint | Zeitüberschreitung beim Warten auf die Schaltfläche. | BLOCKIERT | Die Navigation im Prüflauf änderte zuerst nur den URL-Abschnitt hinter dem Rautezeichen. |

## 2026-12-31 20:57:06 UTC · Codex · fam-wtcc7 · Rückkehr nach ungültigem Link

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 768 × 844 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einladung wie um 20:54:33 aus einer anderen Seite öffnen | Ungültiger Link zeigt Fehler ohne Passwortfeld | Nach erneutem Laden erscheint die Anmeldung. Auch die gültige Einladung funktioniert. | BESTANDEN | Der korrigierte Browserlauf prüft den vollständigen Seitenwechsel auf allen drei Breiten. |

## 2026-12-31 21:08:41 UTC · Codex · fam-wtcc7 · Erster Browserlauf mit Entwürfen

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lasagne anlegen und Titel speichern | Titel nach dem Speichern lesen | Rücklesen ergab noch einen leeren Titel. | BLOCKIERT | Der Test wartete auf Netzwerkruhe statt auf den Abschluss der konkreten Anfrage. |
| 21:08:45 UTC · Olivenöl für zwei Gruppen getrennt verknüpfen | Produktzuordnung der ersten Zeile lesen | Beim Rücklesen fehlte die Zuordnung noch. | BLOCKIERT | Beide Breiten. Die Anfragen liefen bereits. Der Speichernachweis fehlt. |

## 2026-12-31 21:09:08 UTC · Codex · fam-wtcc7 · Entwürfe mit bestätigter Speicherung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Wie 21:08:41, auf die Speicherantwort warten, Lasagnefoto hochladen und Seite neu laden | Beide Titel und Foto bleiben erhalten | Beide Titel stimmen. Der Browser zeigt das Bild aus dem privaten Speicher. | BESTANDEN | Geprüft auf beiden Breiten. |
| Andere Fassung speichern, lokalen Titel ändern, Serverfassung laden, Rolle entziehen | Konflikt erhält beide Titel. Entzug leert die Ansicht. | Der Dialog erscheint. Beide Titel bleiben bis zur Auswahl getrennt. Danach verschwinden Formularwerte und Bilder beim Entzug. | BESTANDEN | Der Fremdstand kommt über den lokalen Dienst. |
| 21:09:14 UTC · Wie 21:08:45, auf die Speicherantwort warten und Englisch wählen | Olivenöl für Gemüse und Sauce bleibt getrennt | Nur die erste Zeile trägt das Produkt. Beide Zeilen behalten unterschiedliche Schritte. | BESTANDEN | Beide Breiten. Englische Vorschau und Produktname nach Neuladen geprüft. |

## 2026-12-31 21:10:54 UTC · Codex · fam-wtcc7 · Abschnitte und Tastatur

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 1024 × 844, 768 × 844, 390 × 844 und 320 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach neuer Abschnittsnavigation den Lauf von 21:09:08 wiederholen | Ende öffnet Bilder, Pos1 öffnet Grunddaten | Tastatur, Bild, Neuladen, Konflikt und Rechteentzug funktionieren. | BESTANDEN | Kein horizontaler Seitenüberlauf bei allen fünf Breiten. |
| 21:11:08 UTC · Zutaten öffnen und wie 21:09:14 verknüpfen | Die zwei Ölzeilen bleiben unabhängig | Produkt, Schritte, englische Vorschau und Neuladen stimmen. | BESTANDEN | Alle fünf Breiten. |

## 2026-12-31 21:11:40 UTC · Codex · fam-wtcc7 · Rollen nach Einbau des Editors

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 768 × 844 und 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten API-Antworten. Keine Verbindung zu Supabase.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Ohne Anmeldung starten, alle drei Rezeptrollen prüfen und Zugriff entziehen | Keine Daten ohne Rolle und kein automatischer KI-Abruf | Die Anmeldung kehrt bei Entzug zurück. Nur die Plattformrolle öffnet die Nutzung. | BESTANDEN | Alle drei Breiten. |
| 21:11:46 UTC · Nach Sitzungswechsel einladen, Rolle ändern, deaktivieren und erneut aktivieren | Die Administration vergibt entzogene Rechte erneut | Die Liste zeigt erst „Kein Zugriff“, danach „Prüfung“. | BESTANDEN | Alle drei Breiten. |
| 21:11:50 UTC · Gültige und ungültige Einladungen öffnen | Nur passende Passwörter absenden | Die Prüfung öffnet sich bei gültiger Einladung. Ungültige Links zeigen den Fehler. | BESTANDEN | Alle drei Breiten. |

## 2026-12-31 21:12:18 UTC · Codex · fam-wtcc7 · Rückkehr nach Speicherausfall

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Titel eingeben, Zugang prüfen, beim Zurückgehen HTTP 502 simulieren | Formular bleibt mit Titel sichtbar | Ein Fehlerhinweis erscheint. Die Redaktion kann erneut speichern. | BESTANDEN | Simulierter einmaliger Speicherausfall. |
| Erneut zurückgehen und zweites Rezept anlegen | Liste zeigt nach automatischer Speicherung beide Rezepte | Porridge und Crumble bleiben getrennt. | BESTANDEN | Die Datenbank enthält genau zwei Rezeptkennungen für diese Rolle. |

## 2026-12-31 21:12:34 UTC · Codex · fam-wtcc7 · Gegenprobe ohne Warteprüfung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Wie 21:12:18, mit abgeschalteter Warteprüfung im Testbrowser | Der Editor bleibt bei HTTP 502 sichtbar | Die Liste verdeckt die Eingaben. | FEHLGESCHLAGEN | Erwartete Gegenprobe. Nur die Browserantwort enthielt den alten Ablauf. |

## 2026-12-31 21:12:46 UTC · Codex · fam-wtcc7 · Rückkehr mit Warteprüfung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Schritte von 21:12:18 nach der Gegenprobe wiederholen | Fehlgeschlagene Speicherung lässt die Eingaben offen | Erneutes Speichern gelingt. Die Liste enthält danach zwei automatisch gespeicherte Entwürfe. | BESTANDEN | Unveränderter Projektcode. |

## 2026-12-31 21:13:48 UTC · Codex · fam-wtcc7 · Mengen und Schrittfolge

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| In der Zubereitung 200 von 400 g Zucchini verknüpfen, Sprache wechseln und 401 g eingeben | Vorschau enthält Menge und Einheit. Übermenge erzeugt Hinweis. | Beide Sprachen zeigen 200 g vor dem Namen. 401 g lösen eine Warnung aus. | BESTANDEN | Auswahl über die Zutatenliste. |
| Auf 200 g zurückstellen, umbenennen, Schritt verschieben und neu laden | Restmenge bleibt 200 g, Löschen nennt Schritt 2 | Der Name, die Verknüpfung und die Menge bleiben erhalten. Abbruch schützt die Zutat. | BESTANDEN | Beide Breiten. |

## 2026-12-31 21:14:07 UTC · Codex · fam-wtcc7 · Gegenprobe der Einheit

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Reihenfolge der Einheit wie vor der Korrektur ausgeben | „200 g Zucchini“ | Vorschau zeigt „200 Zucchini g“. | FEHLGESCHLAGEN | Erwartete Gegenprobe zum Lauf um 21:13:48. Nur die Browserantwort enthielt den alten Ausdruck. |

## 2026-12-31 21:14:18 UTC · Codex · fam-wtcc7 · Mengenanzeige nach der Gegenprobe

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lauf von 21:13:48 mit Korrektur wiederholen | Mengen und Zuordnungen bleiben korrekt | Die Vorschau zeigt „200 g Zucchini“ und „200 g Courgette“. Umbenennen und Umsortieren erhalten 200 g Rest. | BESTANDEN | Warnung und Abbruch der Entfernung ebenfalls geprüft. |

## 2026-12-31 21:14:57 UTC · Codex · fam-wtcc7 · Eingabe mit Mengenangabe

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| @Zucchini200 bei 400 g eingeben | Auswahl zeigt Zucchini mit 200 g | Kein passender Treffer. | FEHLGESCHLAGEN | Die Suche verwendete die Zahl als Teil des Namens. |

## 2026-12-31 21:15:37 UTC · Codex · fam-wtcc7 · Mengenangabe im Kürzel

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| @Zucchini200 wählen, @Courgette im zweiten Schritt mit Eingabetaste übernehmen | Nur der erste Verweis zieht 200 g ab | Beide Verweise verwenden dieselbe Zutat. Nach Neuladen bleiben genau 200 g übrig. | BESTANDEN | Wiederholung nach dem Fehler um 21:14:57 UTC. |

## 2026-12-31 21:15:52 UTC · Codex · fam-wtcc7 · Gegenprobe des Kürzels

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Editor vor der Korrektur von 21:15:37 im Browser laden | @Zucchini200 liefert einen Treffer | Treffer bleibt erneut aus. | FEHLGESCHLAGEN | Erwartete Gegenprobe mit der alten Skriptfassung im Testbrowser. |

## 2026-12-31 21:16:43 UTC · Codex · fam-wtcc7 · Eingabe nach einer Verknüpfung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach Gegenprobe @Zucchini200 einfügen, weiterschreiben, @Courgette bestätigen, neu laden | Text folgt auf den Verweis. Die Restmenge beträgt 200 g. | Textreihenfolge und beide Schrittzuordnungen stimmen. Der englische Verweis zieht keine weitere Menge ab. | BESTANDEN | Prüfung auf beiden Breiten. |

## 2026-12-31 21:17:26 UTC · Codex · fam-wtcc7 · Abschluss nach Review

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 21:17:26 UTC · Lasagne anlegen, Foto hochladen, neu laden und konkurrierende Änderung laden | Foto, Sprachfelder und Konfliktschutz bleiben erhalten | Beide Titel und das Foto sind vorhanden. Ein Rechteentzug leert die Ansicht. | BESTANDEN | Wie 21:10:54 nach den Änderungen an Navigation und Vorschau. |
| 21:17:44 UTC · Olivenöl für zwei Gruppen verknüpfen | Die Zeilen bleiben unabhängig | Nur das Öl für Gemüse trägt das Produkt. Die Schritte bleiben getrennt. | BESTANDEN | Wie 21:11:08 nach Änderungen an den Listen. |
| 21:17:52 UTC · @Zucchini200 eingeben, weiterschreiben, @Courgette bestätigen | 200 g Rest nach erneutem Laden | Name, Schrittfolge, Text und Menge stimmen. | BESTANDEN | Beide Breiten. |
| 21:17:56 UTC · 401 g zuordnen, korrigieren, umbenennen, sortieren und Entfernung abbrechen | Warnungen nennen Menge und betroffenen Schritt | Die Korrektur erhält 200 g Rest. Der Dialog nennt Schritt 2. | BESTANDEN | Beide Breiten. |
| 21:18:00 UTC · Speicherausfall simulieren und erneut speichern | Eingabe bleibt sichtbar | Nach dem Wiederholen speichert die Redaktion einen zweiten Entwurf automatisch. | BESTANDEN | HTTP 502 einmal simuliert. |
| 21:18:05 UTC · Sitzung erneuern, einladen, Rolle ändern, entziehen und neu vergeben | Liste folgt den Rollen | Alle Änderungen sichtbar. Kein Abruf der KI-Nutzung. | BESTANDEN | Nur dieser Fall nutzt vollständig simulierte API-Antworten. |

## 2026-12-31 21:32:24 UTC · Codex · fam-wtcc7 · Kochauftrag zurücknehmen

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Kochprüfung anfordern und zurücknehmen | Zwei gespeicherte Änderungen | Die erste Zuweisung gelang. Playwright schloss die Rückfrage ohne Bestätigung. | BLOCKIERT | Kein zweiter Aufruf. Der Prüflauf muss den Dialog bestätigen. |

## 2026-12-31 21:32:53 UTC · Codex · fam-wtcc7 · Koch- und Sprachprüfung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Auftrag anfordern, bestätigen, zurücknehmen und neu zuweisen | Nur der letzte Auftrag gilt | Die Rücknahme gelang nach Bestätigung. | BESTANDEN | Wiederholung des Dialogtests von 21:32 Uhr. |
| Kochprotokoll ohne und mit Bestätigung speichern | Nur mit Bestätigung akzeptieren | Foto, Zeit, Portionen und Notiz erreichten die Redaktion. Der Auftrag verschwand. | BESTANDEN | Bananen-Porridge mit Katalogbild. Kein echtes Nachkochen. |
| Englisch zuweisen, unabhängig bestätigen und danach die beiden Titel ändern | Nur betroffene Freigaben verlieren | Zuerst entfiel die Sprachfreigabe. Der deutsche Titel setzte beide Prüfungen zurück. | BESTANDEN | Rücklesen im Entwurfsdienst nach jedem automatischen Speichern. |

## 2026-12-31 21:33:18 UTC · Codex · fam-wtcc7 · Ansichten für Prüfpersonen

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Rezept schreibgeschützt öffnen, Prüfungen und Sprachvergleich anzeigen | Nur zugewiesene Entscheidungen und lesbare Spalten | Beide Breiten zeigen die Formulare. Desktop zeigt beide Sprachen, mobil einen Umschalter. | BESTANDEN | Kein horizontaler Seitenüberlauf und keine Skriptfehler. |
| Tabtitel und Angaben zu Zeit und Portionen lesen | Begriffe ohne Wortbrüche und passende Einheiten | Mobil brechen alle Tabtitel um. Fehlende Zeiten tragen Einheiten. Eine Portion erscheint im Plural. | FEHLGESCHLAGEN | Lokale Ansichten cook-report-390 und language-compare-1440. |

## 2026-12-31 21:34:08 UTC · Codex · fam-wtcc7 · Vorschau der Kochprüfung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zugewiesene Fassung mit Titelbild öffnen | Das gespeicherte Bild erscheint in der Vorschau. | Die Seite rief das Bild nicht ab. Der Aufruf von loadPhotos unterbrach das Laden. | FEHLGESCHLAGEN | Gegenüber 21:33 Uhr prüft der Lauf nun die Bildbreite. Rückgabe noch ungeprüft. |

## 2026-12-31 21:35:07 UTC · Codex · fam-wtcc7 · Rückfragen und entzogene Zuweisung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Kochprüfung öffnen und mit Foto zurückgeben | Titelbild lädt. Rückgabe verlangt einen Grund. | Bild sichtbar und Rückgabe ohne Text blockiert. Die Redaktion erhielt Foto und Notiz. | BESTANDEN | Wiederholung von 21:34 Uhr mit geladenem Titelbild. |
| Sprachprüfung zurückgeben und nach beiden Bestätigungen als Administration erneut öffnen | Rückfrage erhält Kochprotokoll. Öffnen verlangt einen Grund. | Das Kochprotokoll blieb erhalten. Beide Prüfungen ließen sich einzeln begründet öffnen. | BESTANDEN | Die Datenbank lieferte die erwarteten Prüfstände. |
| Auftrag parallel zurücknehmen und mit altem Formular antworten | Keine Entscheidung mehr möglich | Der Dienst meldete 404. Die prüfende Person sah wieder die Liste. | BESTANDEN | 62 lokale Aufrufe im gesamten Lauf. |

## 2026-12-31 21:35:34 UTC · Codex · fam-wtcc7 · Gegenprobe für Prüfansicht und Titelbild

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Korrektur um 21:35:34 prüfen | Sechs einzeilige Reiter, gültige Einheiten und geladenes Titelbild | Keine Abweichung. | BESTANDEN | Direkte Prüfung der Textzeilen und Bildbreite. |
| Um 21:35:38 vorherige Dateien isoliert ausliefern | Die Gegenprobe erkennt die früheren Fehler. | Alle sechs Reiter, Einzahl, fehlende Zeit und Titelbild lösten Fehler aus. | FEHLGESCHLAGEN | Erwarteter Befund beim Rückbau der Korrektur aus 21:33 und 21:34 Uhr. |
| Um 21:35:41 aktuelle Dateien erneut laden | Keine Abweichung | Neun Aufrufe, alle Anzeigen korrekt. | BESTANDEN | Identische Prüfbedingungen. |

## 2026-12-31 21:36:21 UTC · Codex · fam-wtcc7 · Gesamtablauf nach Korrektur der Vorschau

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Auftrag anfordern, bestätigen, zurücknehmen und neu zuweisen | Nur der letzte Auftrag gilt | Die Rücknahme gelang nach Bestätigung. | BESTANDEN | Wiederholung nach reparierter Bildvorschau. Mobil zusätzlich zu Englisch gewechselt. |
| Kochprotokoll ohne und mit Bestätigung speichern | Nur mit Bestätigung akzeptieren | Foto, Zeit, Portionen und Notiz erreichten die Redaktion. Der Auftrag verschwand. | BESTANDEN | Bananen-Porridge mit Katalogbild. Kein echtes Nachkochen. |
| Englisch zuweisen, unabhängig bestätigen und danach die beiden Titel ändern | Nur betroffene Freigaben verlieren | Zuerst entfiel die Sprachfreigabe. Der deutsche Titel setzte beide Prüfungen zurück. | BESTANDEN | Rücklesen im Entwurfsdienst nach jedem automatischen Speichern. |

## 2026-12-31 21:36:57 UTC · Codex · fam-wtcc7 · Rezepteditor mit den neuen Reitern

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwurf, Tastaturwechsel, Upload und Konflikt nach parallelem Speichern prüfen | Bild bleibt erhalten. Der Editor meldet Konflikte und entfernt Daten bei Rechteentzug. | Beide Breiten erfüllten die Bedingungen. | BESTANDEN | Der letzte Reiter ist jetzt Sprachen. Zwei Schritte zurück öffnen Bilder. |
| Um 21:37:04 die Verknüpfungen einer Zutat ändern | Nur die gewählte Zutat ändert sich. | Produkt und Kochschritte blieben einzeln zugeordnet. | BESTANDEN | Beide Breiten ohne Skriptfehler und ohne horizontalen Seitenüberlauf. |

## 2026-12-31 21:38:41 UTC · Codex · fam-wtcc7 · Prüfungen nach automatischem Speichern

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Auftrag anfordern, bestätigen, zurücknehmen und neu zuweisen | Nur der letzte Auftrag gilt | Die Rücknahme gelang nach Bestätigung. | BESTANDEN | Wiederholung nach Änderung der Formularaktualisierung und Sperre bei laufenden Aufrufen. |
| Kochprotokoll ohne und mit Bestätigung speichern | Nur mit Bestätigung akzeptieren | Foto, Zeit, Portionen und Notiz erreichten die Redaktion. Der Auftrag verschwand. | BESTANDEN | Bananen-Porridge mit Katalogbild. Kein echtes Nachkochen. |
| Englisch zuweisen, unabhängig bestätigen und danach die beiden Titel ändern | Nur betroffene Freigaben verlieren | Zuerst entfiel die Sprachfreigabe. Der deutsche Titel setzte beide Prüfungen zurück. | BESTANDEN | Rücklesen im Entwurfsdienst nach jedem automatischen Speichern. |

## 2026-12-31 21:39:08 UTC · Codex · fam-wtcc7 · Erneute Prüfung der Rückwege

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922, 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion und Prüfung. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Mit Foto zurückgeben, Sprachfassung beanstanden und beide Prüfungen begründet öffnen | Der Prüfstand entspricht jeweils der letzten Aktion. | Alle Übergänge stimmten. Die Redaktion konnte Rückfrage und Bild lesen. | BESTANDEN | Wiederholung von 21:35 Uhr nach Sperre während des Speicherns. |
| Zuweisung während einer Rückfrage entfernen | Liste statt offener Prüfung | Beide Fenster zeigten die Liste. Die veraltete Antwort erreichte den Entwurf nicht. | BESTANDEN | Je 62 Aufrufe. Lokaler Dienst und simulierte Rollen einschließlich Administration. |

## 2026-12-31 23:27:41 UTC · Codex · fam-wtcc7 · Auswahl der Veröffentlichungssprachen

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Sprachen auswählen, Deutsch abwählen und erneut aktivieren | Englisch bleibt abgewählt, bis die Administration es erneut auswählt. | Die Auswahl blieb bei Deutsch. Die Schaltfläche ließ sich bedienen. | BESTANDEN | Prüfstand mit Bananen-Porridge. Noch keine Veröffentlichung über den Browser. |

## 2026-12-31 23:27:59 UTC · Codex · fam-wtcc7 · Gegenprobe der Sprachwahl

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 390 × 844 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Sprachen aktivieren und Deutsch abwählen | Auch Englisch ist abgewählt. | Beide Felder waren leer. | BESTANDEN | Wie um 23:27:41 Uhr. |
| Um 23:28:04 vorheriges Skript isoliert laden | Der Test erkennt den Fehler. | Englisch blieb sichtbar ausgewählt. | FEHLGESCHLAGEN | Erwartete Abweichung im alten Skript. |
| Um 23:28:08 korrigiertes Skript laden | Nur explizite Auswahl zählt. | Das englische Feld blieb nach dem erneuten Aktivieren von Deutsch leer. | BESTANDEN | Gleiche Fensterbreite und Rollen. |

## 2026-12-31 23:28:28 UTC · Codex · fam-wtcc7 · Veröffentlichung am Desktop

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Sprachen veröffentlichen, englischen Titel ändern und vergleichen | Katalog behält vorherigen Titel bis zur Freigabe. | Beide Sprachen erschienen. Der Vergleich zeigte den neuen Titel. Der alte Titel blieb im Katalog. | BESTANDEN | Rücklesen im lokalen Katalog nach jedem Speichern. |
| Englisch zurückziehen, alten Stand als Entwurf holen und das ganze Rezept zurückziehen | Deutsch bleibt bis zum Gesamtrückzug erhalten. | Die Wiederherstellung verlangte neue Prüfungen. Der Katalog behielt das deutsche Original bis zum Rückzug. | BESTANDEN | Eine stabile Rezeptkennung. |
| Archivieren und Archivierung einmal bestätigen | Archiv sperrt Änderungen. Eine Bestätigung hebt die Archivierung auf. | Das Rezept blieb nach Bestätigung archiviert. Zwei Dialoge blockierten den Aufruf. | FEHLGESCHLAGEN | Schaltfläche und gemeinsame Aktionsprüfung fragten jeweils nach. |

## 2026-12-31 23:29:21 UTC · Codex · fam-wtcc7 · Gegenprobe beim Entarchivieren

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Archivierung am Desktop aufheben | Genau eine Bestätigung genügt. | Der Entwurf ließ sich bearbeiten und blieb unveröffentlicht. | BESTANDEN | Korrektur des Fehlers von 23:28 Uhr. |
| Um 23:29:26 das vorige Skript laden | Der Test erkennt die doppelte Rückfrage. | Zwei Dialoge erschienen. | FEHLGESCHLAGEN | Erwartete Abweichung im alten Skript. |
| Um 23:29:30 Korrektur erneut laden | Nur ein Dialog erscheint. | Eine Bestätigung genügte. | BESTANDEN | Lokaler Dienst meldete den unveröffentlichten Stand. |

## 2026-12-31 23:29:47 UTC · Codex · fam-wtcc7 · Versionskonflikt vor der Veröffentlichung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Sprachen auswählen und parallel das Original ändern | Die veraltete Freigabe darf den Katalog nicht verändern. | Der Dienst meldete 409. Der Katalog blieb leer. | BESTANDEN | Der alte Entwurf blieb sichtbar, bis die Administration das Laden bestätigte. |
| Serverfassung bestätigen | Veraltete Prüfungen und Sprachauswahl verfallen. | Die Seite zeigte den geänderten Titel und sperrte die Veröffentlichung. | BESTANDEN | Lokales Bananen-Porridge am Desktop. |

## 2026-12-31 23:30:27 UTC · Codex · fam-wtcc7 · Desktop-Editor mit Freigabe und Verlauf

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierter Redaktion. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwurf anlegen, per Tastatur zur Freigabe wechseln und ein Bild hochladen | Letzter Reiter öffnet die Freigabe. Speichern und Rollenentzug funktionieren weiter. | Die Tastatur öffnete die richtige Ansicht. Bild, Konflikt und Zugriffsentzug entsprachen dem Soll. | BESTANDEN | Sieben Reiter bei 1440 Pixeln. |
| Um 23:30:33 die Zuordnung einer Zutat ändern | Andere Zeilen bleiben unverändert. | Produkt und Kochschritte blieben für jede Zeile getrennt. | BESTANDEN | Keine Skriptfehler. |

## 2026-12-31 23:31:35 UTC · Codex · fam-wtcc7 · Ausfall des Bildspeichers und Wiederholung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Katalog-Upload beim Veröffentlichen mit 503 beantworten | Fehlermeldung im Editor, keine neue Fassung | Der Dienst meldete den Bildfehler. Die Datenbank behielt die Version und keinen Katalogeintrag. | BESTANDEN | Nur der Bildtransfer zum Katalog war unterbrochen. |
| Bildspeicher wieder zulassen und Veröffentlichung wiederholen | Ein Rezept mit beiden Sprachen | Beide Texte erschienen unter derselben Kennung. | BESTANDEN | Lokale Datenbank und echter Bildspeicher. |
| Anschließend nur Deutsch auswählen und Bestätigung abbrechen | Warnung zum Rückzug von Englisch, keine Änderung | Der Dialog nannte die Folge. Der Abbruch erhielt beide Sprachen. | BESTANDEN | Administration am Desktop. |

## 2026-12-31 23:31:51 UTC · Codex · fam-wtcc7 · Gesamtablauf der Katalogverwaltung am Desktop

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Deutsch und Englisch veröffentlichen, Titel ändern und vergleichen | Alte Fassung bleibt sichtbar. | Der Vergleich zeigte den geänderten Titel. Die Katalogabfrage lieferte weiterhin den bisherigen Stand. | BESTANDEN | Eine Kennung für beide Sprachen. |
| Englisch zurückziehen, alten Stand wiederherstellen und gesamtes Rezept zurückziehen | Der alte Stand bleibt als neuer Entwurf ungeprüft. | Bis zum Gesamtrückzug blieb Deutsch sichtbar. Die Wiederherstellung änderte keine Veröffentlichung. | BESTANDEN | Prüfung direkt über den lokalen Dienst. |
| Archivieren, zur Liste wechseln und das Rezept erneut öffnen | Archiv sperrt Änderungen. Neue Rezepte bleiben möglich. | Die Schaltfläche für ein neues Rezept blieb aktiv. Das Archiv sperrte die Titelfelder. | BESTANDEN | Wiederholung nach dem Fehler um 23:28 Uhr. |
| Archivierung aufheben und die Redaktion öffnen | Der Entwurf bleibt privat. Nur die Administration erhält Freigabeaktionen. | Eine Bestätigung genügte. Die Redaktion sah den Verlauf ohne Freigabeaktionen. | BESTANDEN | Keine Skriptfehler und kein horizontaler Überlauf. |

## 2026-12-31 23:49:25 UTC · Codex · fam-wtcc7 · Fünf Pilotrezepte im Desktop-Editor

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Alle fünf Vorlagen erneut öffnen und das jeweilige Titelbild laden | Pro Rezept bleibt ein Entwurf mit englischem Titel. | Die Liste enthält fünf Entwürfe. Alle Titelbilder luden. | BESTANDEN | Keine Skriptfehler und kein horizontaler Überlauf. |
| Englischen Porridge-Titel ändern und zurücksetzen | Zwei Speicherungen erhöhen die Version zweimal. | Zwei erfolgreiche Antworten. Der Entwurf behielt den Originaltitel. | BESTANDEN | Keine echte Freigabe. |
| Lasagne öffnen und Prüfung lesen | Die Beschreibung liegt auf Englisch vor. Der Mengenfehler bleibt sichtbar. | Die Prüfung nennt 2 g und 30 g Olivenöl. | BESTANDEN | 15 Produktzuordnungen und fachliche Prüfung stehen aus. |

## 2026-12-31 23:55:12 UTC · Codex · fam-wtcc7 · Wiederholung nach der Prüfung der Bildzuordnung

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Lauf um 23:49 alle fünf Vorlagen erneut öffnen | Jede Vorlage bleibt eindeutig. | Fünf Entwürfe mit deutschen und englischen Titeln. Alle Titelbilder luden. | BESTANDEN | Der lokale Katalog enthält 29 Vorlagen und die separate Lasagne. |
| Englischen Titel des Porridges ändern und wiederherstellen | Beide Speicherungen behalten die Kennung. | Beide Antworten meldeten Erfolg. Die Version stieg um zwei. | BESTANDEN | Der deutsche Katalogstand blieb unverändert. |
| Lasagne öffnen und Prüfung lesen | Ein Hinweis nennt die fragliche Bildzuordnung. Die widersprüchliche Ölmenge bleibt sichtbar. | Der Editor nennt das Vorheizen. Die Prüfung nennt 2 g und 30 g. | BESTANDEN | Die Bildrechte und die tatsächliche Menge bleiben ungeklärt. |

## 2026-12-31 23:55:43 UTC · Codex · fam-wtcc7 · Lokale Auswertung der Pilotläufe

- Codex prüfte den lokalen Stand auf macOS 26.7.1 mit Supabase CLI 3.4.0, Jest und SQLite.
- Grundlage war `a37936c0` mit lokalen Änderungen. Die Rollen waren simuliert. Es gab keinen nativen Gerätebuild.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 23:50 Vier Vorlagen mit getrennten Prüfrollen lokal veröffentlichen und beide Titel suchen | Eindeutige Treffer und identische Produktverweise | Alle vier Vorlagen behielten ihre Kennungen, Mengen und Verweise. Beide Sprachen lieferten 20 plus 10 Rezepte. | BESTANDEN | Kein Waivy-Eintrag. Die Lasagne blieb gesperrt. |
| 23:50 Beim Porridge eine verknüpfte Zutat löschen, eine negative Menge und einen englischen Originalschritt versuchen | Keine fehlerhafte Veröffentlichung | Der Dienst lehnte die ersten beiden Eingaben ab. Der fremdsprachige Schritt hob die Freigabe auf. | BESTANDEN | Die Grundfassung änderte sich. Der Dienst erkennt die Sprache nicht automatisch. |
| 23:50 Englisch zurückziehen, archivieren, entarchivieren und nur Deutsch veröffentlichen | Beide Sprachen verschwinden im Archiv. Danach bleibt das Original. | Die englische Abfrage lieferte Deutsch. Das Archiv lieferte null Treffer. | BESTANDEN | Anschließend setzte Codex die lokale Datenbank zurück und lud die Originale neu. |
| 23:51 Englisches Porridge in SQLite kopieren | Die Kopie erhält eine Kennung. | Der Test lieferte keine Rezeptkennung. | BLOCKIERT | Die Testumgebung simulierte den Kennungsgenerator unvollständig. |
| 23:52 Kennungsgenerator ergänzen, kopieren, Speicher leeren, offline auf Deutsch wechseln und Kopie öffnen | Texte bleiben englisch. Haferflocken bleiben verknüpft. | Englische Gruppe, Schritte und Zutat blieben erhalten. Die Kopie enthält 50 g und dieselbe Produktkennung. | BESTANDEN | `catalog-pilot.sqlite.test.ts` verwendet SQLite mit simuliertem Bildspeicher. |
| 23:55 Daten nach dem zweiten Import kontrollieren | Keine simulierten Freigaben bleiben erhalten. | 30 eindeutige Originale und fünf private Entwürfe mit 38 Zutatenzeilen, 28 Schritten und 17 Bildern. | BESTANDEN | Keine veröffentlichte Übersetzung. Keine gehosteten Änderungen. |

## 2026-12-31 23:33:16 UTC · Codex · fam-wtcc7 · Desktop mit überarbeitetem Verlauf

- Playwright mit Chrome 159.0.8154.113 auf macOS 26.7.1. Fenster mit 1440 × 922 Pixeln.
- Lokale Webdateien mit simulierten Rollen für Redaktion, Prüfung und Administration. Der echte Entwurfsdienst verwendet lokales Supabase mit CLI 3.4.0.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Deutsch und Englisch veröffentlichen, Titel ändern und vergleichen | Alte Fassung bleibt sichtbar. | Der Vergleich zeigte den geänderten Titel. Die Katalogabfrage lieferte weiterhin den bisherigen Stand. | BESTANDEN | Eine Kennung für beide Sprachen. |
| Englisch zurückziehen, alten Stand wiederherstellen und gesamtes Rezept zurückziehen | Der alte Stand bleibt als neuer Entwurf ungeprüft. | Bis zum Gesamtrückzug blieb Deutsch sichtbar. Die Wiederherstellung änderte keine Veröffentlichung. | BESTANDEN | Prüfung direkt über den lokalen Dienst. |
| Archivieren, zur Liste wechseln und das Rezept erneut öffnen | Archiv sperrt Änderungen. Neue Rezepte bleiben möglich. | Die Schaltfläche für ein neues Rezept blieb aktiv. Das Archiv sperrte die Titelfelder. | BESTANDEN | Wiederholung nach Kürzung der Schaltflächen und Aktualisierung der Statusanzeige. |
| Archivierung aufheben und die Redaktion öffnen | Der Entwurf bleibt privat. Nur die Administration erhält Freigabeaktionen. | Eine Bestätigung genügte. Die Redaktion sah den Verlauf ohne Freigabeaktionen. | BESTANDEN | Keine Skriptfehler und kein horizontaler Überlauf. |
