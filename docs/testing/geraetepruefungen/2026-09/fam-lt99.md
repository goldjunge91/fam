# September 2026 · Siri und Einkaufsliste

Codex hat diese Quellen am 23.12.2026 für `fam-lt99` ausgewertet. Das ist eine rückwirkende Dokumentation.
Die Daten bezeichnen die Quellen, sofern keine abweichende Prüfzeit vorliegt. PR bedeutet Pull Request, ein Änderungsvorschlag auf GitHub.
Nicht genannte Prüfzeiten, Agenten, Betriebssysteme, Gerätearten, Builds, Profile, Updates, lokale Änderungen, Kontorollen und Backendstände sind unbekannt.
Die Commit-Links bezeichnen den Bericht. Sie belegen für sich keinen installierten Stand.
Weitere Belege zum selben Vorgang zählen nicht als zusätzliche Läufe.

## 30.09.2026 · Siri ohne App-Start · [d383e57e](https://github.com/goldjunge91/fam/commit/d383e57e)

Der Bericht beschreibt die lokale Datenbank und weitere Prüfungen im Simulator. Er nennt keine Sprachprüfung auf einem echten Gerät.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Artikel über Siri ohne App-Start eintragen | Eintrag erreicht die lokale Datenbank | Der Zugriff scheiterte beim Öffnen der Datenbank. | FEHLGESCHLAGEN | Diagnose vor der Korrektur |
| Datenbankantworten und betroffene Zeilen prüfen | Der Kurzbefehl erkennt fehlgeschlagene Schreibvorgänge. | Die Prüfung übersah Änderungen ohne betroffene Zeilen und Fehler beim Rückgängigmachen. | FEHLGESCHLAGEN | Simulatorbefund im Commit. Keine Endabnahme des korrigierten Kurzbefehls belegt. |
