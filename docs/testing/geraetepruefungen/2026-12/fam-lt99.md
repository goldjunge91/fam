# Dezember 2026 · Geräteberichte aus GitHub und Expo

Codex hat diese Quellen am 23.12.2026 für `fam-lt99` ausgewertet. Das ist eine rückwirkende Dokumentation.
Die Daten bezeichnen die Quellen, sofern keine abweichende Prüfzeit vorliegt. PR bedeutet Pull Request, ein Änderungsvorschlag auf GitHub.
Nicht genannte Prüfzeiten, Agenten, Betriebssysteme, Gerätearten, Builds, Profile, Updates, lokale Änderungen, Kontorollen und Backendstände sind unbekannt.
Die Commit-Links bezeichnen den Bericht. Sie belegen für sich keinen installierten Stand.
Weitere Belege zum selben Vorgang zählen nicht als zusätzliche Läufe.

Die Suche umfasste 111 PR-Beschreibungen, 41 Diskussionsverläufe und 61 Expo-Workflows bis zum 23.12.2026.
Die Diskussionen betreffen PRs mit ausgewiesenen Kommentaren und die PRs ab Nummer 364.
Die Suche im Git-Verlauf ergab 53 Treffer mit Gerätebezug. Viele beschreiben ausschließlich Builds oder Testprogramme.
Die Quellen für August und September stehen [hier](../2026-08/fam-lt99.md) und [hier](../2026-09/fam-lt99.md).
Der Bericht ergänzt die Fachprotokolle. Diese Quellenauswahl liefert keine Gesamtzahl einzelner Geräteprüfungen.

## 03.12.2026 · Expo Agentic CI · [PR #365](https://github.com/goldjunge91/fam/pull/365)

Expo startete elf automatisierte Abläufe. Nur ein Ablauf erreichte die Simulatorprüfung.
Die Uhrzeit bezeichnet jeweils den Start des Workflows in UTC.

```mermaid
flowchart LR
    A[11 Starts] --> B[8 Fehler vor dem Build]
    A --> C[1 früher Abbruch]
    A --> D[2 Builds]
    D --> E[1 Buildfehler]
    D --> F[1 Simulatorprüfung ohne Urteil]
```

Der letzte Prüfschritt lief von 23:24:51 bis 23:47:54 UTC. Expo meldet iOS, Profil `preview-simulator`, App 0.0.6 und Build 1.
Der [Agentenbericht](https://github.com/goldjunge91/fam/pull/365#issuecomment-7377599193) enthält kein auswertbares Produkturteil.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| [11:58:35](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23bc5-4d50-79d6-af81-2a5207e26f89) · `c4b9bfc9` | Simulatorprüfung abschließen | Die Ermittlung des Build-Fingerabdrucks scheiterte. | BLOCKIERT | Kein Produkturteil |
| [12:01:59](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23bc8-68e3-7aac-a4e4-7cdc57844ffa) · `24566910` | Simulatorprüfung abschließen | Die Ermittlung des Build-Fingerabdrucks scheiterte. | BLOCKIERT | Kein Produkturteil |
| [12:14:30](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23bd3-dfd5-7436-9bb2-2771795c0edd) · `5315db53` | Simulatorprüfung abschließen | Die Ermittlung des Build-Fingerabdrucks scheiterte. | BLOCKIERT | Kein Produkturteil |
| [15:49:50](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23c99-0334-7735-8d7a-6726b257360c) · `193526ac` | Simulatorprüfung abschließen | Die Ermittlung des Build-Fingerabdrucks scheiterte. | BLOCKIERT | Kein Produkturteil |
| [15:52:43](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23c9b-a811-76c6-b40c-c95b8548cea5) · `713c8142` | Simulatorprüfung abschließen | Die Ermittlung des Build-Fingerabdrucks scheiterte. | BLOCKIERT | Kein Produkturteil |
| [17:33:28](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23cf7-e3ee-766e-89c6-818553fc3941) · `82b7acc5` | Simulatorprüfung abschließen | Die Ermittlung des Build-Fingerabdrucks scheiterte. | BLOCKIERT | Kein Produkturteil |
| [17:48:51](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23d05-f7f7-7255-933b-6da85b4c4ab8) · `f480520b` | Simulatorprüfung abschließen | Die Ermittlung des Build-Fingerabdrucks scheiterte. | BLOCKIERT | Kein Produkturteil |
| [18:06:36](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23d16-3a27-75cd-8aeb-db957244ac60) · `8db83c64` | Simulatorprüfung abschließen | Die Ermittlung des Build-Fingerabdrucks scheiterte. | BLOCKIERT | Kein Produkturteil |
| [20:20:32](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23d90-d893-7906-aa73-250e3a45f45c) · `d754a614` | Simulatorprüfung abschließen | Der Build scheiterte vor der Prüfung. | ABGEBROCHEN | Kein Produkturteil |
| [22:13:34](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23df8-5671-7308-8932-c1c0573cb130) · `5d1521fa` | Simulatorprüfung abschließen | Der Lauf endete vor dem Geräteschritt. | ABGEBROCHEN | Kein Produkturteil |
| [22:26:47](https://expo.dev/accounts/goldjunge91/projects/fam/workflows/01a23e04-7027-7e21-a693-50e87ad0e923) · `a8dfdfd3` | Simulatorprüfung abschließen | Der Agent lieferte kein Urteil. | BLOCKIERT | Sitzung belegt, Ergebnis fehlt |

## 10.12.2026 · Überschriften · [PR #367](https://github.com/goldjunge91/fam/pull/367)

Codex, manuelle Sichtprüfung auf einem iPhone 12 mini. Die Quelle nennt keine vollständige Liste der Ansichten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Oberfläche im Rahmen der Sprach- und Schriftänderungen prüfen | Bedienbare Oberfläche | Der PR bestätigt die manuelle Abnahme. | BESTANDEN | Der separate Schriftgrößentest mit 320 Punkten zählt nicht als zusätzlicher Gerätelauf. |

## 15.12.2026 · Rezeptvorschläge · [PR #370](https://github.com/goldjunge91/fam/pull/370)

`fam-e6gk`, `fam-nf22`. iPhone 12 mini im Simulator, iOS 26.2, gehostetes Gateway v134.
[Ausführliches Protokoll](../../../../tasks/ai-assistant-reliability/status-2026-12-13.md)

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Rezept nur aus Vorräten anfordern | Passender Vorschlag | Erster Aufruf erfolgreich, Groq meldete HTTP 200. | BESTANDEN | Damaliger Anbieterpfad |
| Rezept mit Einkauf anfordern | Vorschlag mit Einkauf | Erster Aufruf erfolgreich, Groq meldete HTTP 200. | BESTANDEN | Kein Nachweis für die spätere Einwilligungsprüfung |

## 16.12.2026 · Einkaufsverlauf · [PR #371](https://github.com/goldjunge91/fam/pull/371)

`fam-qom1`. Reguläre App im iPhone-12-mini-Simulator und zweites Mitglied über die Supabase-Schnittstelle.
Das [Fachprotokoll](../../../specs/household-purchase-memory/CAPABILITY_MAP-restock.md) nennt das Prüfdatum.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Vorschläge auswählen und Abbruch prüfen | Kein unbeabsichtigter Eintrag | Elf Artikel auswählbar. Nach Abbruch blieb die Liste leer. | BESTANDEN | Reguläre App |
| Verbrauch rückgängig machen und Verlauf vergleichen | Richtiger Bezug zum Einkauf | Neun Positionen blieben dem ursprünglichen Einkauf zugeordnet. | BESTANDEN | Kein zweites gleichzeitig offline bedientes Gerät |

## 19.12.2026 · Start und Neuladen · [PR #376](https://github.com/goldjunge91/fam/pull/376) und [PR #379](https://github.com/goldjunge91/fam/pull/379)

`fam-6cym`, `fam-ttl7`, `fam-uley`. Codex und Luna, iPhone 12 mini, lokaler Simulatorablauf.
Die Quellen nennen für die Nachprüfung den Entwicklungsbuild 50478564003.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Erster Start vor der Korrektur | Übersicht erscheint | Die erste Antwort überschritt das Zeitlimit. | BLOCKIERT | Entwicklungsserver |
| Start mit Vorabruf | Übersicht erscheint | HTTP 200 nach 206,65 Sekunden, Übersicht erreichbar | BESTANDEN | PR #376 |
| Zweiter Start mit demselben Server | Menü reagiert | Übersicht erreichbar, Menü geöffnet und geschlossen | BESTANDEN | PR #376 |
| App neu laden | Kein Stillstand beim Modulstart | Der PR bestätigt das Neuladen. | BESTANDEN | PR #379 |

## 19.12.2026 · Vorrat, Einkauf und Bon · [PR #384](https://github.com/goldjunge91/fam/pull/384)

Codex und Luna, reguläre App im iPhone-12-mini-Simulator. Die Nachprüfung nutzte `e3cf12a4`.
Die vier ursprünglichen Befunde stehen in [PR #380](https://github.com/goldjunge91/fam/pull/380), [PR #381](https://github.com/goldjunge91/fam/pull/381), [PR #382](https://github.com/goldjunge91/fam/pull/382) und [PR #383](https://github.com/goldjunge91/fam/pull/383).

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Bon mit gewähltem Markt speichern, Verbrauch zurücknehmen, Getränk einordnen und Namen lesen | Angaben stimmen | Marktname fehlte, Verlauf und Kategorie waren falsch, Text war verkürzt. | FEHLGESCHLAGEN | Ausgangsstand vor der gemeinsamen Nachprüfung |
| Vorratsdetails lesen | Name bleibt sichtbar | Prüfmehl vollständig lesbar | BESTANDEN | fam-f2fi |
| Verbrauch zurücknehmen | Menge und Aktion stimmen | +500 g ohne internen Vermerk | BESTANDEN | fam-3ucp |
| ACE-Getränk hinzufügen | Getränkekategorie | Die Liste zeigte Wasser, Saft und Softdrinks. | BESTANDEN | fam-mlsw |
| Markt auswählen und Bonbild löschen | Daten bleiben erhalten | REWE und 1,29 € ohne zusätzliche Eingabe. Betrag und Artikel blieben erhalten. | BESTANDEN | fam-u6uz |

## 20.12.2026 · Offline-Einkauf · [PR #386](https://github.com/goldjunge91/fam/pull/386)

Codex und Luna, iOS 26.2. Die Quelle nennt `fam-0gpa`, `fam-vjgz`, `fam-jqah`, `fam-f5o3` und `fam-r00t`.

- iPhone 16e und 17 mit zwei lokalen Konten. Der PR bestätigt die Offline-Abnahme vor dem Zusammenführen.
- iPhone 12 mini mit Mengenprüfung, bestehenden Synchronisierungsfehlern, Neuinstallation und Neustart.
- Der PR nennt keine Einzelergebnisse. [Die zugehörigen Beads](fam-r00t.md) belegen die Fälle einzeln.
- Die gesprochene VoiceOver-Ausgabe auf einem echten Gerät bleibt in der Quelle separat unter `fam-3ukk`.

## 20.12.2026 · Chef-Koch · [PR #387](https://github.com/goldjunge91/fam/pull/387)

`fam-4teh`, `fam-0zac`. iPhone 16e, lokaler Testhaushalt mit Groq. Der PR nennt zusätzlich Gateway v136 im Betrieb.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Caprese anfordern | Ein Rezeptaufruf genügt | Ein Aufruf | BESTANDEN | Lokaler Testhaushalt |
| Tomatenpasta anfordern | Ein Rezeptaufruf genügt | Ein Aufruf | BESTANDEN | Kein Test der späteren Einwilligung in Produktion |

## 21.12.2026 · Prospekte · [PR #389](https://github.com/goldjunge91/fam/pull/389)

Codex, iPhone 12 mini im Simulator, vorhandener Entwicklungsclient. Der PR ergänzt die noch offene Geräteprüfung aus [PR #388](https://github.com/goldjunge91/fam/pull/388).

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Übersicht öffnen und ALDI suchen | Treffer und Kategorie sichtbar | 63 Prospekte, ALDI unter Discounter | BESTANDEN | Testregion laut PR |
| Artikelpunkt einmal und zweimal antippen | Details und Zoom getrennt bedienen | Beide Gesten funktionierten. | BESTANDEN | ALDI-Prospekt |
| Verschieben und Seiten wechseln | Grenzen und Blättern funktionieren | Der PR bestätigt beide Fälle. | BESTANDEN | Entwicklungsclient |
