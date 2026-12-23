# Scrappy 1.0 · Sechs Prüfbereiche am 23. Dezember 2026

Beide GitHub-Builds stammen aus demselben Commit. Die Geräteprüfungen liefen mit dem Simulatorpaket.

- Die ursprüngliche Entwicklungskonfiguration überschreibt die Serveradresse. Der Nachtrag um 10:42 UTC korrigiert die ersten Startangaben.
- **Ab 10:46 UTC** gelten der zweite Simulator, Metro 8092 und die geprüfte lokale Supabase für alle Fachprüfungen.
- Apple bestätigte Build 153 als gültig. Diese Akte enthält keine Geräteabnahme für TestFlight 153.
- Die frühere [iPhone-Abnahme](fam-ruy5.12.md) vom 22. Dezember betrifft 0.0.6 (151). Dort gelang die Wiederherstellung.
- Die [frühere Einwilligungsprüfung](fam-z6xs.md) und die [Datenschutzbelege](fam-ruy5.11.md) bleiben erhalten.
- [Frühere Schutzprüfungen](fam-rvzb.2.1.md) und die [Freigabeübersicht](../../../app-store/RELEASE_CHECKLIST_EXTERNAL.md) trennen Serverbelege und Geräteläufe.
- Beads, Geräteprotokolle, Store-Berichte, Git-Verlauf und GitHub-Läufe lieferten die Vergleichsstände. Alte lokale Dateien ersetzen keinen Nachweis für Build 153.
- Die aktuellen Beobachtungen betreffen Start (fam-nh70), Sitzung (fam-xevd), Bildlinks (fam-17d5), Textmeldungen (fam-j587) und Datenschutzhinweis (fam-gfic).

## 2026-12-23 10:21:25 UTC · Codex · fam-ouhz · Installation und Testumgebung

GitHub lieferte das Simulatorpaket für c43482ad. Die Prüfsumme stimmt.

**Gemeinsamer Teststand für alle folgenden Läufe, soweit nicht anders angegeben**

- Lokaler iPhone-12-mini-Simulator mit iOS 26.2. Bedienung über Agent Device und Auslesen der sichtbaren Elemente.
- [GitHub-Lauf 51300844936](https://github.com/goldjunge91/fam/actions/runs/51300844936), Artefakt 17651107902. Profil `development-local`, Debug, Version 1.0 (1).
- Commit `c43482ad0798186aeeb82d4635cb641919562286`. Metro liefert das JavaScript desselben Commits über Port 8087. Kein separates Update ausgewählt.
- Keine lokalen Änderungen am App-Code. Geplant waren lokale Supabase, Werbung aus und keine erzwungenen Aborechte.
- PostgreSQL 17.6.1.155, Auth v2.198.0, Storage v1.94.2, PostgREST v14.5, Realtime v2.167.0. Keine lokale Edge-Laufzeit in der Containerliste.
- Zwei neue synthetische Konten im selben Testhaushalt. RevenueCat Test Store vorgesehen. Keine Apple-Zahlung.
- Die Zeiten bezeichnen Beobachtung oder Protokolleintrag. Lokale Hilfsdateien sind keine Voraussetzung für die Nachweise.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket laden, SHA-256 vergleichen, installieren und öffnen | Richtiger Build startet | Prüfsumme stimmt. App zeigt Startlogo und lädt JavaScript. | BESTANDEN | Paketinformationen und sichtbarer Ladefortschritt 66 %. Noch keine Fachprüfung. |
| Zwei Konten anlegen und Mitgliedschaften abfragen | Getrennte Rollen im selben Haushalt | Mitglied liest die Rollen admin und member. | BESTANDEN | Lokale API. Kein zweites Gerät. |

## 2026-12-23 10:24:01 UTC · Codex · fam-ouhz · Erster Metro-Start

- Gemeinsamer Teststand und Methode wie oben. Rolle: vor Anmeldung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| App mit Metro verbinden und warten | Anmeldung erscheint | Nach 66 % erscheint „Could not connect to development server“. | BLOCKIERT | Port 8087 antwortet auf /status. Ursache noch unklar. Kein belegter Produktfehler. |

## 2026-12-23 10:25:19 UTC · Codex · fam-ouhz · Wiederholung mit vorgeladenem Paket

- Gemeinsamer Teststand und Methode wie oben. Rolle: bestehende Installation, Konto unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| JavaScript vorladen und Reload wählen | App erreicht Startansicht | Metro liefert HTTP 200 und 31.395.789 Bytes. Download erreicht 100 %. | BESTANDEN | Erster Paketbau dauerte 212,744 Sekunden. Der Verbindungsfehler trat nach Vorladen nicht mehr auf. |
| Bestehende Installation starten und „Erneut versuchen“ wählen | Nutzbare Sitzung oder erneute Anmeldung | „App konnte nicht gestartet werden“ bleibt sichtbar. Die gespeicherte Supabase-Sitzung lässt sich nicht entschlüsseln. | FEHLGESCHLAGEN | Metro meldet local-supabase-session-storage.ts:126. Herkunft und Zustand der alten Sitzung unbekannt. Keine Daten gelöscht. |

## 2026-12-23 10:27:02 UTC · Codex · fam-ouhz · Wiederholung über localhost

- Gemeinsamer Teststand und Methode wie oben. Rolle: Altbestand, Konto unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gleiche Instanz über localhost und Metro 8088 laden | Anmeldung erreichbar | Nach HTTP 200 erscheint erneut der Entschlüsselungsfehler. | FEHLGESCHLAGEN | Auch Metro 8088 meldet Zeile 126. Ursache offen, siehe fam-nh70. |

## 2026-12-23 10:28:35 UTC · Codex · fam-ouhz · Dritter Start mit Altbestand

- Gemeinsamer Teststand und Methode wie oben. Rolle: Altbestand, Konto unbekannt.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lokale Instanz über IPv6, Metro 8089 und erneutes Öffnen prüfen | Anmeldung erreichbar | Nach dem Entwicklungsauswahlbildschirm erscheint wieder der Fehler zur gespeicherten Sitzung. | FEHLGESCHLAGEN | Port 8089 verbunden. Altbestand erhalten und ersten Simulator heruntergefahren. Zwei lokale Rezeptfotos ergänzt. |

## 2026-12-23 10:31:42 UTC · Codex · fam-ouhz · Lokale Testdaten für Meldungen und Sperre

- Gemeinsamer Teststand und Methode wie oben. Rolle: Lokaler API-Zugriff mit Administrator und Mitglied. Edge Runtime 1.79.5 mit Deno 2.1.4 läuft ab 10:28 UTC.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zwei Rezeptfotos ablegen und als Mitglied laden | Beide Dateien lesbar | Beide Größen stimmen. Beim Anlegen der Rezeptdaten meldet der Server „invalid response“. | BLOCKIERT | Erster Versuch. Kontrollabfrage findet noch kein Rezept. Konto darf die interne Zuordnungstabelle nicht lesen. |
| Gleiche Bilder und Datensätze erneut schreiben | Testdaten stehen bereit | Beide Bilder lesbar. Rezept mit Schritt, manuelles Produkt und Gespräch gespeichert. | BESTANDEN | API des Administrators. Mitglied liest die Bilder. Noch kein Nachweis zur App-Oberfläche. |

## 2026-12-23 10:35:34 UTC · Codex · fam-ouhz · Neuinstallation auf zweitem Simulator

- Ab hier gilt der gemeinsame Teststand mit folgenden Änderungen.
- Zweiter, anfangs leerer iPhone-12-mini-Simulator, iOS 26.2. Deutsch und Region Deutschland eingestellt. GitHub-Paket unverändert.
- Metro 8089, lokale Supabase über IPv6, Edge Runtime 1.79.5 mit Deno 2.1.4. Keine externen Kontodaten.
- Agent Device nutzt für diesen Lauf auch XCTest. Zwei lokale Rezeptfotos stehen zur Auswahl.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Entwicklungsversion öffnen und Oberfläche auslesen | Oberfläche erreichbar | Erste Abfrage meldet „app is not running“. Erneuter Aufruf zeigt einen iOS-Dialog. | BLOCKIERT | „Öffnen“ bleibt zunächst sichtbar. Automatisches Bestätigen scheitert. |
| Doppelten Öffnungsdialog abbrechen und Einführung durchlaufen | Kontoauswahl erreichbar | Drei deutsche Seiten und Kontoauswahl sichtbar. Kein Startfehler. | BESTANDEN | Kein Werbetracking-Dialog bis zur Kontoauswahl. Kein Beweis über Netzwerkverkehr oder Altinstallationen. |

## 2026-12-23 10:42:05 UTC · Codex · fam-ouhz · Korrektur zum Serverziel und abgewiesene Anmeldung

- Die bisherigen Angaben zur lokalen Instanz gelten für die API-Testdaten und die geplante Startkonfiguration.
- Das ausgelieferte JavaScript übernahm tatsächlich die gehostete Adresse aus `.env.development.local`. Das betrifft auch die bisherigen Startversuche.
- Expo fügte die Datei im Modul `expo/virtual/env` nach den Prozessvariablen ein. Die bisherigen Adresswechsel trennten die Sitzungen daher nicht.
- Die alte Sitzung blieb unverändert. Ein Zusammenhang zwischen der Umgebung und ihrem Lesefehler ist unbewiesen.
- Zweiter Simulator, gleicher Build. Synthetisches Testmitglied, ausschließlich für diesen Lauf angelegte Daten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Formular über Metro 8089 ausfüllen | Anmeldung startet | Automatisches Ausfüllen scheitert. Direkte Eingabe über die Tastatur gelingt. | BLOCKIERT | XCTest meldet zeitweise ungültige Verweise. Beide Eingaben später abgeglichen. |
| Anmeldung wiederholen und über Metro 8087 erneut versuchen | Lokale Sitzung | Die App meldet falsche Zugangsdaten. Der lokale Auth-Dienst protokolliert keinen passenden Anmeldeversuch. | BLOCKIERT | Das Paket enthält die gehostete Adresse. Von Anmeldeversuchen dort ist auszugehen. Keine bestätigte Anmeldung. |
| Netzwerkprotokoll der App auslesen | HTTP-Ziele nachvollziehbar | Agent Device findet keine HTTP-Einträge. | BLOCKIERT | Das belegt keine Abwesenheit von Datenverkehr. |

## 2026-12-23 10:45:10 UTC · Codex · fam-ouhz · Build-Abgleich und getrennte Umgebung

- [TestFlight-Lauf 51300839269](https://github.com/goldjunge91/fam/actions/runs/51300839269) und App Store Connect. Keine TestFlight-Installation.
- Der Simulatortest verwendet weiter 1.0 (1). Git-Export im lokalen Arbeitsbereich `/Volumes/Programme/temp_bin/fam-ouhz-c43482ad`.
- Das lokale Testmitglied erhielt nach der falschen Zieladresse ein frisches Passwort. Die lokale API bestätigte die Anmeldung.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Beide Läufe mit dem Commit vergleichen | Beide erfolgreich | Beide erfolgreich auf c43482ad. Apple erhielt Build 153 um 10:34:57 UTC. | BESTANDEN | GitHub-Job 158475223121. Profil preview-testflight. |
| Apple-Verarbeitung prüfen | Build gültig | Zunächst nur 152 sichtbar. Gegen 10:43 UTC zeigt Apple 1.0 (153) als VALID und nicht abgelaufen. | BESTANDEN | Version 1.0 ohne zugeordneten Build. Keine Aussage über externe Testergruppen. |
| Quellen getrennt laden | Nur lokale Konfiguration | Erste Kopiermethode unterstützt die Option nicht. Nach Kopie mit Systemwerkzeug scheitert Metro 8091 an react-refresh/runtime. | BLOCKIERT | Kein Gerätelauf über diesen Port. Separater Projektordner für die Wiederholung. |

## 2026-12-23 10:46:17 UTC · Codex · fam-ouhz · Anmeldung mit geprüfter lokaler Konfiguration

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied im zweiten Simulator. Ab jetzt Metro 8092 aus getrenntem Git-Export. Lokale Supabase über 127.0.0.1, Test Store, keine erzwungenen Rechte.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Paket vorladen, Serveradresse prüfen und mit neuen Testdaten anmelden | Lokaler Dienst bestätigt Anmeldung | Paket HTTP 200 ohne gehostete Supabase-Adresse. Lokaler Dienst meldet /token HTTP 200. Übersicht erscheint. | BESTANDEN | 10:45:53 UTC. „Passwort sichern“ übersprungen. Wiederholung der zuvor blockierten Anmeldung. |

## 2026-12-23 10:47:27 UTC · Codex · fam-ouhz · 1 · Plus und KI im RevenueCat Test Store

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied im RevenueCat Test Store und lokale Kontrolle mit zweitem Konto.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Plus öffnen und Monat wählen. Gültigen Testkauf bestätigen. | Preis sichtbar und Abo erkannt | 4,99 € monatlich und 44,99 € jährlich. App findet den Plus-Kauf. | BESTANDEN | Dialog Test Store Purchase. Keine Apple-Sandbox oder Live-Zahlung. |
| Freigabe nach Plus-Kauf bei beiden Konten prüfen | Beide Konten sehen Plus | „Haushaltsfreigabe noch nicht aktiv“. Beide Konten lesen plus_active=false. | BLOCKIERT | Der lokale KI-Abgleich deckt Plus nicht ab. Kein Nachweis eines lokalen Plus-Webhooks. Kein falscher Erfolg. |
| KI-Monat wählen und Testkauf bestätigen. Haushalt mit beiden Konten abfragen. | Beide sehen KI-Recht | 8,99 € monatlich und 74,99 € jährlich. App zeigt „KI ist aktiv“. Beide lesen ai_active=true. | BESTANDEN | 10:47:16 UTC. Vorher beide false. API-Kontrolle durch Administrator und Mitglied. Kein Nachweis deutscher Apple-Preise. |

## 2026-12-23 10:48:08 UTC · Codex · fam-ouhz · 1 · Wiederherstellung je Abo

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied im RevenueCat Test Store.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Plus öffnen und Käufe wiederherstellen | Plus für beide Konten aktiv | Abo gefunden. Erneut „Haushaltsfreigabe noch nicht aktiv“. Beide Konten lesen false. | BLOCKIERT | Gleiche Grenze wie beim Plus-Erstkauf. Kein positives Ergebnis vorgetäuscht. |
| KI wählen und Käufe wiederherstellen | KI bleibt aktiv | „Erfolgreich“ und „Scrappy AI ist jetzt für deinen Haushalt aktiv!“ | BESTANDEN | 10:47:56 UTC. Bestehende Berechtigung. Weder Ablauf noch Neukauf nach Ablauf geprüft. |

## 2026-12-23 10:48:48 UTC · Codex · fam-ouhz · 4 · Chatmeldung und Zielprüfung

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bei „Toast zum Test“ Melden öffnen, Vorschau und Gründe lesen | Konkrete Nachricht und sechs Gründe | Vorschau richtig. Belästigung, Hass, sexuelle Inhalte, Gewalt, private Daten und anderer Grund sichtbar. Ohne Auswahl bleibt Senden gesperrt. | BESTANDEN | Synthetische Nachricht im Testhaushalt. |
| Anderen Grund wählen, senden und Ticket abfragen | Eingang mit Nummer und Bezug zur Nachricht | „Ticket #8 ist eingegangen“. Lokaler Datensatz report, chat_message, open mit Unterziel. | BESTANDEN | Getrennte lokale Datenbank. Keine Weiterleitung an echten Support. |

## 2026-12-23 11:09:10 UTC · Codex · fam-ouhz · 2 und 6 · KI-Zustimmung, Widerruf und Datenschutz

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 10:48 UTC. Ohne Einwilligung nach Toast fragen und ablehnen | Keine Freigabe und Entwurf bleibt | Dialog nennt OpenRouter und Groq, Datenarten und Widerruf. Entwurf bleibt. Kein Einwilligungseintrag. | BESTANDEN | 100 Credits sichtbar. Netzwerkprotokoll unvollständig. |
| 10:48:58 UTC. Erneut senden und zustimmen | Aktive Einwilligung und Anfrage | Version 1 ohne Widerruf. App zeigt Anfrage und Bearbeitung. | BESTANDEN | Lokale Datenbank und Assistant. |
| Antwort abwarten | KI liefert eine Antwort | App meldet fehlende Anbieterkonfiguration. 100 Credits sichtbar. | BLOCKIERT | Lokale Edge-Laufzeit. Kein positiver Groq-Nachweis für Produktion. |
| 11:07 UTC. Datenschutz öffnen. Analysezustand, Export, Kontolöschung und Links prüfen | Auskunft und Kontakt erreichbar | PostHog zeigt deaktiviert. Export und Kontolöschung sichtbar. Safari lädt „Wie können wir helfen?“ und Datenschutz vom 22. Dezember. | BESTANDEN | Keine Nachricht gesendet. Keine Kontolöschung. Vorher kein Werbetracking-Dialog. |
| Text zu Zugangsdaten mit lokaler Speicherung vergleichen | Text beschreibt tatsächliche Ablage | Text behauptet ausschließliche Tokenablage im Schlüsselbund. Der Code legt die verschlüsselte Sitzung im AsyncStorage ab. | FEHLGESCHLAGEN | Der Schlüssel liegt im SecureStore. Siehe local-supabase-session-storage.ts, Methoden getItem und setItem. Keine Einsicht in Token. |
| 11:08:13 UTC. KI ausschalten, erneut senden und ablehnen | Widerruf bleibt und Nachricht gelangt nicht in den gemeinsamen Chat | Schalter aus, revoked_at gesetzt. Erneute Rückfrage. Entwurf bleibt. Administratorkonto findet den neuen Text nicht. | BESTANDEN | Eingabewerkzeug meldete zunächst fehlende Bestätigung. Text war sichtbar. Zweite API-Sitzung, kein zweites iOS-Gerät. |
| Tatsächliche Datenübertragung mit Apple-Angaben vergleichen | Verkehr der Store-Version belegt | Kein vollständiger Mitschnitt. Simulator nutzt abweichende Dienstkonfiguration. | BLOCKIERT | PostHog-Anzeige allein belegt keine tatsächlichen Übertragungen. |

## 2026-12-23 11:12:28 UTC · Codex · fam-ouhz · 3 und 4 · Bilder öffnen und getrennt melden

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Eigene Rezepte, Prüftoast und Zubereitung öffnen | Mitglied sieht beide Bilder des Administrators | Toast als Titelbild, Pizza in Schritt 1. Text „Toast belegen“. | BESTANDEN | Visuelle Prüfung auf dem zweiten Simulator. |
| Schrittbild melden, anschließend Rezeptmenü öffnen und Titelbild sowie Rezept einzeln melden | Drei unterschiedliche Zielbezüge | Ticket #9 Schrittbild, #10 Titelbild und #11 Rezept. Alle offen. Jeweils nur other als Nachricht. | BESTANDEN | Titelfoto und Schritt haben getrennte Pfade. Lokale API bestätigt auch die konkrete Chatnachricht bei #8. |
| Menü und Schrittaktion bedienen | Schaltflächen erreichbar | Erster Tipp trifft die Entwicklungsanzeige. Nach Verschieben öffnet sich das Menü. Schrittaktion über inneren Knopf erreichbar. | BESTANDEN | Hindernis der Entwicklungsversion. Betreiberantwort separat. |

## 2026-12-23 11:16:08 UTC · Codex · fam-ouhz · 3 · Upload, Ersetzen und erneutes Öffnen

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Zugriff auf zwei Testfotos begrenzen, Rezept bearbeiten, Pizza als Titelbild wählen und zuschneiden | Vorschau zeigt Pizza | Pizza erscheint statt Toast. Zuschneiden zeigt Cancel und Choose auf Englisch. | BESTANDEN | Systemauswahl mit eingeschränktem Zugriff. Kein Kameratest. |
| Schrittbild entfernen, Toast hinzufügen, speichern, Rezept schließen und erneut öffnen | Beide neuen Bilder sichtbar | Pizza erscheint oben. Schritt 1 zeigt Toast. Eine versehentliche Timer-Auswahl zuvor abgebrochen. | BESTANDEN | Visuelle Kontrolle vor und nach erneutem Öffnen. Keine Prüfung auf physischem Gerät. |
| Dateien über Mitglied und Administrator abrufen | Beide Konten lesen beide Änderungen | Titelbild am gleichen Pfad mit 241.928 statt 157.428 Bytes. Neues Schrittbild mit 212.284 Bytes. | BESTANDEN | Zunächst zeigte das alte Schrittfeld den Vorzustand, dann keinen Pfad. recipe_step_images enthält einen aktiven neuen Pfad. |

## 2026-12-23 11:18:11 UTC · Codex · fam-ouhz · 4 · Produkt, Haushalt und Antwort im Testsystem

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Liste öffnen, Testantwort als lokale Supportrolle eintragen und Ticket #8 öffnen | Nur meldendes Konto sieht die Antwort | Liste zunächst Offen. Detail zeigt Beantwortet, Team und „Lokale Testantwort. Nachricht geprüft.“. Haushaltsadministrator liest null Ticketzeilen. | BESTANDEN | Lokale Supportrolle per API. Echte Betreiberreaktion, Fristen und Entfernung nicht belegt. |
| Manuelles Produkt im Vorrat suchen, Melden und anderen Grund wählen | Ticket bezieht sich auf das Produkt | #12 offen, Typ product. Vorschau zeigt Prüfhafer. | BESTANDEN | Markteinstellungen und Produktanlage zuvor ohne Änderungen verlassen. Synthetischer Suchbegriff. |
| Mitglieder öffnen und Haushalt melden | Ticket mit Haushaltsbezug | #13 offen, Typ household mit korrektem Ziel. | BESTANDEN | Alle sechs Ziele per API bestätigt. Keine Meldung an externen Support. |

## 2026-12-23 11:20:26 UTC · Codex · fam-ouhz · 5 · Sperre bei offenem Rezept und laufender Sitzung

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| 11:18:45 UTC. Vorher Einladung anlegen, Rezept offen lassen und Mitglied per Administrator-API sperren | Leserechte entfallen auch bei gleichem Zugangstoken | Vorher je ein Rezept, Gespräch und Schrittbild. Danach jeweils null Zeilen bei unverändertem Token. | BESTANDEN | Zweite, unabhängige lokale Sitzung desselben Mitglieds. Keine globale Kontosperre. |
| Beide Bildspeicher lesen, überschreiben und neue Datei hochladen | Alle sechs Zugriffe scheitern | Jeweils HTTP 404 beim Lesen und 403 bei beiden Schreibversuchen. | BESTANDEN | Identische Pfade waren vor der Sperre lesbar. |
| Alte und nach Sperre angelegte Einladung einlösen | Beide abgewiesen | Zweimal „Beitritt zu diesem Haushalt gesperrt“. | BESTANDEN | Lokaler Aufruf mit bestehender Sitzung. Keine abgelaufenen Codes. |
| Offenes Rezept beobachten, zurückgehen, erneut öffnen und zu den Mitgliedern wechseln | Nach Rechteverlust verschwinden Inhalte | Nach 20 Sekunden zeigt das offene Rezept beide Bilder. Nach rund 55 Sekunden zeigt die Liste weiterhin Titel und Foto. Mitgliederansicht zeigt nach 66 Sekunden den Haushaltsnamen. | FEHLGESCHLAGEN | Erneutes Öffnen zeigt nur „Rezept wird geladen…“. Mitgliederliste leer. Sichtprüfung und Bedienbaum. Kein Beleg für neue Serverdaten. |
| Assistant nach Sperre aufrufen | Gespräch nicht mehr sichtbar | Startvorschläge ohne frühere Nachrichten oder Verlauf. | BESTANDEN | Nur Sichtprüfung. Keine Aussage über physische Löschung aller Dateien. |

## 2026-12-23 11:22:02 UTC · Codex · fam-ouhz · 5 · Neustart, Beitrittsversuch und Entsperrung

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| App beenden und mit gleichem Paket über Metro 8092 starten. Rezeptliste direkt öffnen. | Kein alter Haushalt mehr sichtbar | App zeigt Haushalt erstellen. Auch der direkte Aufruf der Rezeptliste führt zurück zur Haushaltsauswahl. | BESTANDEN | Korrekte Oberfläche nach Neustart. Keine Aussage über Dateien auf dem Gerät. Laufender Fehler siehe fam-xevd. |
| Neue Einladung in der App einlösen | Beitritt bleibt gesperrt | „Beitritt zu diesem Haushalt gesperrt“. | BESTANDEN | 11:21:06 UTC. Gleicher Code für den Gegenversuch. |
| Administrator hebt Sperre lokal auf. Mitglied bestätigt dieselbe Einladung erneut. | Keine automatische Mitgliedschaft. Erneuter Beitritt möglich | Zunächst null Mitgliedschaften. Nach Bestätigung lesen beide Konten die Dateien. Mitgliederansicht zeigt beide Rollen. Eigene Rezepte zeigt wieder Prüftoast. | BESTANDEN | Zunächst blieb Haushalt erstellen sichtbar. Nach Navigation lud die App den Inhalt. Automatischer Übergang nicht bestätigt. Admin-Bedienung über API. |

## 2026-12-23 11:25:10 UTC · Codex · fam-ouhz · 4 · Textfilter für drei geteilte Inhalte

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Gesperrten Beispielsatz aus 49_shared_text_guard.test.sql als Produktnamen speichern | Server weist Text ab und App erklärt die Ablehnung | 11:22:31 UTC. Formular schließt ohne Hinweis. Zweites Konto sieht kein Produkt. | FEHLGESCHLAGEN | Tastatur zunächst im Weg. Nach Schließen und Speichern keine sichtbare Fehlermeldung. |
| Gleichen Satz als Rezepttitel speichern | App erklärt die Ablehnung | 11:23:31 UTC. App öffnet die lokale Rezeptansicht mit dem Titel. Keine Ablehnung sichtbar. | FEHLGESCHLAGEN | Zweites Konto findet keinen passenden Rezepttitel. |
| Neuen Chat öffnen, Beispielsatz senden und erneut zustimmen | App erklärt die Ablehnung | 11:24:09 UTC. Chat empfiehlt Verbindungsprüfung und erneuten Versuch. | FEHLGESCHLAGEN | Datenbank meldet Regelverstoß. Erneuter Widerruf um 11:24 UTC durch Schalter und lokale API bestätigt. |
| Datenbankereignisse und Sicht des anderen Kontos abgleichen | Keine Freigabe der drei Testtexte | Jeweils „Geteilter Text verletzt die Inhaltsregeln“ zu den genannten Zeiten. Kein Treffer beim zweiten Konto. | BESTANDEN | Ein festgelegtes Muster in drei Eingabewegen. Keine Aussage über die gesamte Filterwirkung. |

## 2026-12-23 11:26:40 UTC · Codex · fam-ouhz · 4 und 5 · Produkt entfernen und vorhandene Bildlinks prüfen

- Gemeinsamer Teststand und Methode wie oben. Rolle: Testmitglied im Simulator und getrennte lokale API-Sitzungen für den Bildabruf.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Ticket #12 dem Produkt zuordnen und lokal hide_manual_product aufrufen. In der App erneut suchen. | Produkt verschwindet aus den Treffern | Beide Konten lesen „Produkt entfernt“ und eine Markierung. Suche zeigt „Kein Treffer im lokalen Katalog gefunden“. | BESTANDEN | Lokale Betreiberrolle. Manuelle Neuanlage bleibt möglich. Keine Aussage über Kopien in früheren Einträgen. |
| Vorherige Produktanlage im Eingabefeld prüfen | Abgelehnter Text erscheint nicht als regulärer Eintrag | Vor der neuen Suche steht der abgelehnte Testname im lokalen Feld. Während der Suche erscheint vorübergehend sein Meldeknopf. | FEHLGESCHLAGEN | Ergänzung zu fam-j587. Keine Freigabe für das zweite Konto belegt. |
| Als Mitglied je einen Bildlink mit 3.600 Sekunden anfordern, abrufen, sperren und erneut abrufen | Kein Bildzugriff nach Rechteverlust | Die alten Links liefern vor und nach Sperre HTTP 200 mit 241.928 und 212.284 Bytes. | FEHLGESCHLAGEN | Lokaler API-Versuch wie in household-recipe-images.ts. Sofort nach Sperre geprüft. Ablaufzeit nicht abgewartet. Keine Links gespeichert. |
| Während derselben Sperre neue Links anfordern, anschließend entsperren und erneut beitreten | Neue Links scheitern, danach Beitritt möglich | Beide neuen Anfragen abgewiesen. Beitritt nach Entsperrung bestätigt. | BESTANDEN | Lokale Konten. Kein Beleg für das Verhalten bereits ausgestellter Produktionslinks. |
