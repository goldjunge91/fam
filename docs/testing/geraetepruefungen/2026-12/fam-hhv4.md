# Neue Kochfrage auf dem iPhone

Der [Lauf vom 24.12. um 02:22 UTC](fam-ruy5.9.md) lieferte auf Build 155 ein Rezept mit erlaubtem Einkauf.
Die [Korrektur vom 24.12. um 16:17 UTC](fam-j3ha.md) zeigte im Simulator eine gespeicherte Antwort.

## 2026-12-24 16:44 bis 16:49 UTC · Codex · fam-hhv4 · Vorprüfung

- Physisches iPhone 11 Pro Max mit iOS 27.0.1. Geräteprüfung mit devicectl über das lokale Netzwerk.
- Scrappy 1.0 (155), Profil production, Basis `4eec5144`. Letztes [belegtes Update](fam-7o32.md) vom 24.12. um 09:03 UTC. Aktives Update unbekannt.
- Die lokale Änderung auf `8d252de4` betrifft die allgemeine Kochfrage und die Darstellung von Bestandsmengen. Kein neues Update veröffentlicht.
- Bisheriges Scrappy-Testkonto mit einem Haushalt, gehostete Supabase. Dienstversionen nicht neu bestimmt. Kein Kauf.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gerät, Apps und Sperrstatus abfragen | Bedienbares iPhone mit aktueller Korrektur | Nur Build 155 installiert. iOS fordert Entsperrung. | BLOCKIERT | devicectl meldete `passcodeRequired: true`. Kein Bildschirmzugriff. |
| Testkonto über die reguläre Anmeldung prüfen | KI aktiv und Einwilligung gültig | Einwilligung aktiv, KI und Plus inaktiv. Kein aktiver Vorratsartikel. | BLOCKIERT | Nutzerabfrage für Haushalt, Zustimmung und Vorrat. Kein Modellaufruf. |

Die Aufnahme beginnt erst nach der Entsperrung. Der Gerätecode gehört nicht in das Video.

## 2026-12-24 16:55 bis 17:38 UTC · Codex · fam-hhv4 · Wechsel zum Simulator

- Marco wählte den Simulator. iPhone 17 Pro Max mit iOS 26.2, agent-device, XCTest und Video per simctl.
- Entwicklungsclient 0.0.6 (1) aus [fam-j3ha](fam-j3ha.md), nativer Commit unbekannt. Metro lud `8d252de4` mit lokaler Korrektur und vorhandenen englischen Textänderungen. Kein OTA.
- Lokaler Demohaushalt mit neun Vorratsartikeln. Supabase CLI 3.4.0, lokales Gateway aus dem Arbeitsverzeichnis. Kein Apple-Kauf.
- Lokale Videos unter `/Volumes/Programme/Scrappy-Testvideos/2026-12-24-Kochfrage/`. Die Anmeldung blieb außerhalb der Videos.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Anmelden und Chat öffnen | Neuer Chat | Eingabefehler der Teststeuerung. Sichere Eingabe und Neustart gelangen. Beim Öffnen des neuen Chats brach die Simulatorverbindung ab. | ABGEBROCHEN | 01-Vorlauf.mp4. Stoppen meldete eine ungültige Verbindung. Der vorhandene Film blieb erhalten. Kein Modellaufruf. |
| Lokalen Dienst neu starten, App erneut öffnen, neuen Chat beginnen, Kochfrage wählen, Einkauf erlauben und KI-Nutzung bestätigen | Neue Antwort | 100 Credits sichtbar, dann Erreichbarkeitsfehler. HTTP 403 `ai_entitlement_missing`. Kein Modellaufruf. | BLOCKIERT | 02-Testzugang.mp4. Der lokale Testhaushalt zeigte KI-Zugang. Die Zuordnung für die Creditbuchung fehlte. |

## 2026-12-24 17:39 bis 17:42 UTC · Codex · fam-hhv4 · Neue Modellantworten und Vorratsvergleich

- Gleicher iPhone-Simulator, Entwicklungsclient, lokaler Stand und Demohaushalt wie im Vorlauf um 16:55 UTC.
- Die lokale Funktion `revenuecat-entitlement-sync` ordnete dem Testhaushalt den befristeten Testzugang zu. Kein Kauf und kein Zugriff auf Produktionsrechte.
- Groq mit `qwen/qwen3.8-27b`. Jeweils „Was kann ich heute kochen?“ im neuen Chat. Vergleich mit Nutzungsereignissen, Nachrichten und Vorratsdaten.

| Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Einkauf erlauben und nach Fehler erneut senden | Rezept | Zweimal HTTP 502. Groq meldete beim siebten Aufruf jeweils HTTP 400 und `invalid_json_generation`. Weiterhin 100 Credits. | FEHLGESCHLAGEN | 03-Modellfehler.mp4. Je sechs erfasste Modellaufrufe vor dem Fehler. fam-om09. |
| Nur Vorrat wählen, Abfrage wiederholt bestätigen | Mengen je Zutat | 99 Credits. Alle sieben Mengen korrekt. Auch 500 g Penne und 350 g Spinat mit späterem Datum erkannt. | BESTANDEN | 04-Nur-Vorrat.mp4. Zwei Modellaufrufe. Kein enger Datumsfilter. |
| Titel und Schritte vergleichen | Rezept vollständig und stimmig | Titel nennt Ofen und Sahne. Anleitung verwendet Pfanne und Milch. Wasser fehlt in der Zutatenliste. | FEHLGESCHLAGEN | 04-Nur-Vorrat.mp4. fam-3p3e. |
| In neuem Chat Einkauf erlauben | Bestände und Fehlmengen stimmen | 98 Credits. Vier Rezeptkarten nach internem Wiederholungsversuch. Penne, Mozzarella, Basilikum und Einheitenhinweis für Tomaten korrekt. Reis und Spinat jeweils mit 0 g angezeigt. | FEHLGESCHLAGEN | 05-Einkauf-und-Abgleich.mp4. Fünf erfasste Modellaufrufe. fam-czja. |
| Rezeptkarten mit Vorrat vergleichen | Kein unbelegter Kaufbedarf | 500 g Reis und 350 g Spinat vorhanden. Trotzdem fehlen laut Karten 80 g Reis und 120 g Spinat. Auch Zucchini und Paprika zeigen null trotz Stückbestand. | FEHLGESCHLAGEN | Mit Produkt-ID sucht `checkSavedRecipeInventory` nur nach dieser ID. Die gleichnamigen Vorräte haben keine ID. |
| Beide erfolgreichen Chats auf Nullhinweise prüfen | Kein wiederholtes „Fehlmenge unklar“ | Beide Antworten ohne diesen Text. Kein `soon_to_use` und keine ausgewählten Lose in den gespeicherten Fragen. | BESTANDEN | Beide Antworten entstanden neu. Im Einkaufsfall schlug der Assistent gespeicherte Rezepte vor. |

Um 17:44 UTC endeten der temporäre Zugang und die Zustimmung des lokalen Demokontos. Die Vorratsmengen blieben gleich.

- Lokal unter `/Volumes/Programme/Scrappy-Testvideos/2026-12-24-Kochfrage/` liegen alle fünf Teile.
- `Kochfrage-Scrappy.mp4` zeigt die letzten beiden Läufe mit neuen Antworten. Der zweite beginnt bei 00:57.
- `Kochfrage-Scrappy-Komplett.mp4` enthält alle aufgezeichneten Teile mit Pausen zwischen den Läufen. Keine Aufnahme der Anmeldung oder der technischen Einrichtung.
- 1320 × 2868 Pixel. Alle 2598 Bilder der fünf Teile blieben erhalten. Vollständiges Dekodieren und Sichtprüfung der Ergebnisse bestanden.
