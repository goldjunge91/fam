# TestFlight nach PR 395

[GitHub Actions](https://github.com/goldjunge91/fam/actions/runs/52704573016) erstellte Scrappy 1.0 (168) für preview-testflight aus 93492c62.
Der Upload endete am 30.12.2026 um 08:18:41 UTC. Die [CI auf main](https://github.com/goldjunge91/fam/actions/runs/52704541126) bestand.

## Frühere Nachweise

- Am 30.12. um 02:47 UTC erkannte Build 166 [89 von 98 Namen und alle Zeilenpreise](fam-1vbpa.md).
- Um 06:32 UTC bestätigte der [Simulator](fam-i3l3a.md) Aktivierung und Widerruf auf dem Produktionsupdate.
- Um 06:45 UTC blieb [Build 167](fam-k8svw.md) auf dem Vorschaukanal. Der Produktionsnachweis bleibt separat.
- Build 168 kombiniert die Änderungen und korrigiert Preisspalten und Größenangaben. Die bisherigen Ergebnisse gelten für die jeweiligen früheren Stände.

## 2026-12-30 08:21 UTC · Codex · fam-yesna · Gerätezugriff

- CoreDevice über USB, physisches iPhone 11 Pro Max, iOS 27.0.1.
- Installiert ist Scrappy 1.0 (167), preview-testflight, da8cc954. Aktives Update unbekannt.
- Keine App-Aktion oder Anmeldung. Vorschauziel vorab mit dem freigegebenen Supabase-Projekt abgeglichen.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Version und Sperrstatus lesen | 168 für den Gerätetest verfügbar | Build 167 installiert. iPhone gesperrt. | BLOCKIERT | CoreDevice fordert Entsperrung. App Store Connect listete um 08:21 UTC noch 167 als letzten Build. |

## 2026-12-30 08:22 bis 08:27 UTC · Codex · fam-yesna · Automatische Installation

- App Store Connect, CoreDevice und Expo-Startzähler, iPhone 11 Pro Max, iOS 27.0.1, USB.
- TestFlight 1.0 (168), preview-testflight, 93492c62. Aktives Update für diesen Build unbekannt.
- Keine Anmeldung, keine Käufe und keine Änderungen am Backend oder am Update-Kanal.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Verarbeitungsstatus bei Apple prüfen | Gültig für interne Tests | VALID und IN_BETA_TESTING | BESTANDEN | App Store Connect nach dem Upload |
| Installation erneut abfragen | Build 168 auf dem Gerät | 1.0 (168) um 08:26 UTC | BESTANDEN | CoreDevice, automatisches Update nach dem Lauf um 08:21 Uhr |
| Nach dem Upload die betroffenen Tests ausführen | Bonerkennung, Telemetrie, Tagebuch und Konfiguration grün | 374 Tests in 22 Suiten bestanden | BESTANDEN | Jest auf dem Mac. Baum 9aa832b8 stimmt mit dem Merge überein. Kein Test des installierten Programms. |
| Sperrstatus und Expo-Zähler prüfen | Aktueller Start nachweisbar | Gerät gesperrt. Letzter Zähler unverändert von 02:48 UTC. | BLOCKIERT | Kein Start von Build 168 belegt. Keine Bewertung der Oberfläche möglich. |

## 2026-12-30 08:29 bis 08:31 UTC · Codex · fam-yesna · Start nach Entsperrung

- Physisches iPhone 11 Pro Max, iOS 27.0.1, USB. Agent Device, XCTest und CoreDevice.
- TestFlight 1.0 (168), preview-testflight, 93492c62. Eingebettetes Paket 8a514497-150d-4b13-ac3a-2a441b287334, Runtime 1.0.
- Gehostete Supabase, Ziel und Demo-Administrator serverseitig geprüft. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem blockierten Versuch erneut starten | Build 168 startet das aktuelle Paket | Expo meldet um 08:29:54 einen Erfolg und null Fehler, Status 5 | BESTANDEN | Status 5 kennzeichnet das eingebettete Paket. Der alte Zähler vom 02:48-Lauf blieb gleich. |
| Demo-Zuordnung prüfen | Identität und Haushalt bestätigt | Lokaler Dateiname passt zu buyer. Separate Serverabfrage bestätigt Rolle, Haushalt und Widerruf. | BESTANDEN | Vorprüfung. Die aktive App-Sitzung ist separat zu bestätigen. |
| Oberfläche auslesen | Aktive Sitzung prüfen | XCTest überschritt das Zeitlimit. Der Folgeaufruf fand keine aktive Automatisierungssitzung. | BLOCKIERT | Werkzeugfehler trotz erfolgreichem Expo-Start. |

## 2026-12-30 08:31 bis 08:38 UTC · Codex · fam-yesna · Bedienung und aktive Sitzung

- Physisches iPhone 11 Pro Max, iOS 27.0.1, USB. Agent Device, XCTest und CoreDevice.
- TestFlight 1.0 (168), preview-testflight, 93492c62. Eingebettetes Paket 8a514497-150d-4b13-ac3a-2a441b287334, Runtime 1.0.
- Gehostete Supabase, Ziel und Demo-Administrator serverseitig geprüft. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem ersten Zeitlimit die Oberfläche erneut abrufen | Scrappy reagiert | Zwei weitere kombinierte Startversuche erreichten das XCTest-Zeitlimit. Getrennter Start und Abruf gelangen. | BESTANDEN | Der Startzähler blieb bei einem Erfolg ohne Fehlstart. Keine weiteren Kaltstarts. |
| Startseite und Profil öffnen und zurückkehren | Navigation reagiert | Startseite, Profilmenü, Profileinstellungen und Rückkehr erreichbar | BESTANDEN | Nur Navigation zur Identitätsprüfung. Keine Bearbeitung. |
| Vollständige aktive Profiladresse mit beiden erlaubten Konten vergleichen | Genau ein Treffer | Kein Treffer, auch nach Normalisierung | BLOCKIERT | Die frühere lokale Dateikennung belegt keine aktive Sitzung. Die getrennte Serverprüfung betraf nur das Demokonto. |
| Bonprüfung und Tagebuchsperre im Demohaushalt prüfen | Passende Sitzung | Wegen abweichender Identität vor beiden Funktionsprüfungen gestoppt | BLOCKIERT | Kein Zugriff auf Bonbilder oder Tagebucheinträge. Keine Abmeldung, keine Änderung der Sitzung oder App-Daten. |

## 2026-12-30 08:39 bis 08:41 UTC · Codex · fam-yesna · Datenschutz und Bonscanner

- Physisches iPhone 11 Pro Max, iOS 27.0.1, USB. Agent Device, XCTest und CoreDevice.
- TestFlight 1.0 (168), preview-testflight, 93492c62. Eingebettetes Paket 8a514497-150d-4b13-ac3a-2a441b287334, Runtime 1.0.
- Gehostete Supabase. Der Nutzer hat das aktive dritte Demokonto ausschließlich für diese Geräteprüfung freigegeben. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach der einmaligen Freigabe Profil und Version erneut abgleichen | Weiterhin dieselbe freigegebene Sitzung auf 168 | Profilmenü mit drittem Konto, Version und Gerät unverändert | BESTANDEN | Freigabe gilt nur für die bestehende Sitzung. Keine Neuanmeldung und keine Änderung der Kontoregel. |
| Datenschutz öffnen | Tagebuchstatus erkennbar | Die App bietet die Aktivierung an. Eigene Lebensmittelregeln und Regeln für Kinder sind getrennt erreichbar. | BESTANDEN | Kein serverseitiger Abruf für das dritte Konto. Keine Einwilligung geändert. |
| Tagebuch, Gewicht, Ziele und GLP-1-Auswertung einzeln über App-Links öffnen | Kein Zugriff auf geschützte Inhalte ohne aktive Zustimmung | Alle vier Ansichten zeigen die Einwilligung und den Weg ohne Tagebuch | BESTANDEN | Keine Gesundheitswerte sichtbar. Die automatische Freigabeprüfung verhinderte den zusätzlichen Tastendruck auf „Ohne Tagebuch fortfahren“ wegen einer möglichen Statusänderung. |
| Bonscanner über App-Link starten | Kamera und Galerie stehen bereit | Kamerawahl, Auslöser und Galerie vorhanden | BESTANDEN | Noch keine Aussage über erkannte Bonpositionen. |

## 2026-12-30 08:41 bis 08:43 UTC · Codex · fam-yesna · Eingabe für die Bonerkennung

- Physisches iPhone 11 Pro Max, iOS 27.0.1, USB. Agent Device, XCTest und CoreDevice.
- TestFlight 1.0 (168), preview-testflight, 93492c62. Eingebettetes Paket 8a514497-150d-4b13-ac3a-2a441b287334, Runtime 1.0.
- Gehostete Supabase. Der Nutzer hat das aktive dritte Demokonto ausschließlich für diese Geräteprüfung freigegeben. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem Öffnen des Scanners den Verarbeitungsstatus prüfen | Ein freigegebener Lebensmittelbon liegt in der Prüfansicht | Scanner zeigt weiterhin Auslöser und Galerie. Keine Prüfansicht. | BLOCKIERT | Kein Foto ausgelöst und keine private Galerie durchsucht. Artikel, Preise und Gesamtsumme bleiben ungeprüft. |

## 2026-12-30 08:52 bis 08:56 UTC · Codex · fam-yesna · Abgleich des geöffneten Bons

- Physisches iPhone 11 Pro Max, iOS 27.0.1, USB. Agent Device, XCTest und CoreDevice.
- TestFlight 1.0 (168), preview-testflight, 93492c62. Eingebettetes Paket 8a514497-150d-4b13-ac3a-2a441b287334, Runtime 1.0.
- Gehostete Supabase. Der Nutzer hat das aktive dritte Demokonto ausschließlich für diese Geräteprüfung freigegeben. Keine Käufe.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Nach dem blockierten Versuch die vom Nutzer geöffnete Prüfansicht vollständig durchgehen | Alle Artikel ablesbar | Zwölf Zeilen, davon elf mit Preis. Beide überzähligen Zeilen tragen Prüfhinweise. | BESTANDEN | Nur gescrollt. Keine Eingaben, keine Bestätigung und kein Speichern. |
| Bonkopf und Warenzeilen vergleichen | Kopfzeilen bleiben außerhalb der Artikelliste | Die erste Position enthält Postleitzahl und Ort ohne Preis. Marktfeld trotz erkennbarem Händler leer. | FEHLGESCHLAGEN | Auch das Datum blieb leer. Die unabhängige Lesung lieferte kein verlässliches Datum. |
| Stückpreise und Zeilenbeträge abgleichen | Zehn Warenzeilen mit insgesamt 13 Stück | Die vierte Position enthält bereits zwei Stück. Die fünfte übernimmt den Einzelpreis nochmals. | FEHLGESCHLAGEN | Alle zehn eigentlichen Zeilenbeträge sind vorhanden. Keine Aussage über die interne Fehlerursache. |
| Gesamtsumme mit Bon und Rabatt abgleichen | Gedruckte Endsumme stimmt | Nach Abzug der zusätzlichen Zeile und des gedruckten Coupons ergibt sich exakt die angezeigte Endsumme. | BESTANDEN | Coupon korrekt außerhalb der Artikelliste. Keine Aussage über interne Rabattberechnung. |

Die automatische Freigabeprüfung lehnte eine Kopie ohne integrierte Löschung ab.
Apple Vision las das zugeordnete Bonfoto anschließend lokal in einem temporären Ordner.
Die Löschung der temporären Prüfkopien ist bestätigt. Die Prüfansicht blieb bei den Positionen vier und fünf offen.
Die Gegenprüfung bewertet diesen Bon. Sie belegt keine allgemeine Erkennungsquote.
