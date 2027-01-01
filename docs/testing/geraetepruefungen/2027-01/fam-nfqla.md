# Bildimport in der Rezeptredaktion

Die Prüfung verwendet zwei Rezeptquellen. Die Bildantwort des externen Servers ist simuliert.

## 01.01.2027 05:38:11 UTC · Codex · fam-nfqla · Zwei Quellen und unterbrochener Import

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- esbuild, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Waivy-Reis und eine angepasste Lasagne aus der Beispielvorlage importieren. | Lokale Titelbilder und ein externes Schrittbild zuordnen. | Reis übernahm Bild, Quelle, Lizenz und englische Beschreibung. Die Lasagne meldete den simulierten Ausfall. | BESTANDEN | Der Browser übertrug nur ausgewählte Rezepte. |
| Nach dem Ausfall neu laden und die Lasagne erneut importieren. | Vorhandenen Entwurf vervollständigen. | Ein privater Entwurf mit zwei Bildern. Schritt, Urheber und englische Beschreibung stimmen. | BESTANDEN | Die lokale Datenbank bestätigte Version 2. |
| Bilder im Editor öffnen. | Kein seitlicher Überlauf. | Bei 1440 Pixeln maß die Seite 1478 Pixel. | FEHLGESCHLAGEN | Keine Skriptfehler. Der Lauf endete vor dem Speichern der Korrektur. |

## 01.01.2027 05:38:45 UTC · Codex · fam-nfqla · Bildbreite und Korrekturen prüfen

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- esbuild, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lauf von 05:38:11 wiederholen und Breiten messen. | Bilder passen sich an. | Vier Bilder nutzen jeweils ihre ursprünglichen 1200 Pixel. | FEHLGESCHLAGEN | Überlauf um 38 Pixel. |
| Urheber ändern, Rechte bestätigen und Fassung lesen. | Korrektur bleibt erhalten. | Beide Werte blieben gespeichert. | BESTANDEN | Lokale Datenbank. |
| Erneute Dateiauswahl prüfen. | Der Import schützt die Korrektur. | Der Browser deaktivierte die Auswahl erwartungsgemäß. Das Prüfskript wartete dennoch auf einen Klick. | ABGEBROCHEN | Zeitüberschreitung im Prüfskript. |

## 01.01.2027 05:39:22 UTC · Codex · fam-nfqla · Korrektur zu 05:38:11 und 05:38:45

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- esbuild, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Reis und Lasagne importieren. Ausfall des Bildservers simulieren, neu laden und fortsetzen. | Bilder und Rechteangaben bleiben eindeutig zugeordnet. | Lokales Reisbild mit englischer Beschreibung und Lizenz. Lasagne mit lokalem Titelbild und HTTPS-Schrittbild in Version 2. | BESTANDEN | Der erste Versuch meldete den simulierten Ausfall. Kein doppelter Entwurf. |
| Bildbereich öffnen, Urheber korrigieren, Rechte bestätigen und erneut importieren. | Korrektur behalten und erneuten Import sperren. | Die Datenbank bestätigte beide Änderungen. Die Auswahl blieb gesperrt. | BESTANDEN | Kein Seitenüberlauf bei 1440 Pixeln. Keine Skriptfehler. |

## 01.01.2027 05:41:34 UTC · Codex · fam-nfqla · Gegenprobe zur korrigierten Bildbreite

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- esbuild, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Den Browser mit einer nicht geschlossenen CSS-Regel wie um 05:38:11 starten. | Der Breitentest muss den Fehler erkennen. | Der Breitentest scheiterte wie erwartet mit 1478 statt 1440 Pixeln. | BESTANDEN | Nur die Browserantwort enthielt den Fehler. Die Arbeitsdatei blieb korrigiert. |

## 01.01.2027 05:42:59 UTC · Codex · fam-nfqla · Abschluss nach Gegenprobe und Prüfung der Bildserver

- Playwright, Chrome 159.0.8154.113, Desktop mit 1440 × 922 Pixeln, macOS 26.7.1. Mac-Modell unbekannt.
- Lokale Website auf a37936c0 mit offenen Änderungen. App-Version, Build, Profil und Update entfallen.
- esbuild, lokaler Worker und lokale Supabase mit CLI 3.4.0. Simulierte Anmelde-, Team- und Nutzungsdaten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Reis und Lasagne importieren. Ausfall des Bildservers simulieren, neu laden und fortsetzen. | Bilder und Rechteangaben bleiben eindeutig zugeordnet. | Lokales Reisbild mit englischer Beschreibung und Lizenz. Lasagne mit lokalem Titelbild und HTTPS-Schrittbild in Version 2. | BESTANDEN | Der erste Versuch meldete den simulierten Ausfall. Kein doppelter Entwurf. |
| Bildbereich öffnen, Urheber korrigieren, Rechte bestätigen und erneut importieren. | Korrektur behalten und erneuten Import sperren. | Die Datenbank bestätigte beide Änderungen. Die Auswahl blieb gesperrt. | BESTANDEN | Kein Seitenüberlauf bei 1440 Pixeln. Keine Skriptfehler. |
| Katalog mit 7.641 Einträgen lokal abgleichen. | Bildverweise ohne Download prüfen. | 7.620 Verweise. 102 lokale Treffer und 4.714 zugelassene HTTPS-Adressen. 21 Rezepte ohne Bild. | BESTANDEN | Der Abgleich prüfte Dateinamen und Metadaten. 2.639 Adressen liegen außerhalb der Freigabeliste. 165 weitere Adressen scheiterten an der URL-Prüfung. |
| Gezielte Tests der Website ausführen. | Die Rollen-, Rechte- und Dateiprüfungen bestehen. | 185 Tests in 18 Dateien bestanden. | BESTANDEN | Lokales Protokoll `test_3984_01-01-27.log`. Keine produktiven Schreibzugriffe. |

## 01.01.2027 05:43:25 UTC · Codex · fam-nfqla · Öffentliche Bildadresse separat prüfen

- Desktop mit macOS 26.7.1, Mac-Modell unbekannt. Kein App-Build, Profil oder Update.
- Lokaler Worker-Code auf a37936c0 mit offenen Änderungen. Direkter HTTPS-Abruf mit Bun, ohne Anmeldung und ohne Datenbankzugriff.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Das Reisbild über den Abrufcode von `recipe-image-import.ts` bei cdn.jsdelivr.net laden. | Der Abruf liefert ein gültiges Bildformat innerhalb der Größenbegrenzung. | Der Dienst lieferte JPEG mit 251.792 Bytes. | BESTANDEN | Eine echte Adresse. Keine Aussage über die Erreichbarkeit aller Quellen. |
| Typprüfung und gezielte Biome-Prüfung auswerten. | Keine Fehler. | Typprüfung bestanden. Biome meldete keine Fehler und zwölf Warnungen. | BESTANDEN | Hinweise zur CSS-Reihenfolge, optionalen Verkettung und Typzusicherungen. |

## 01.01.2027 05:54:55 UTC · Codex · fam-nfqla · Produktiver Bildimport auf Cloudflare

- Produktionsprüfung am Desktop mit Node und HTTPS auf macOS 26.7.1. Mac-Modell unbekannt. Kein App-Build, Profil oder Update.
- Stand `a37936c0` mit lokalen Änderungen. Wrangler 4.177.0 erstellte das Paket für den Worker `fam`.
- Cloudflare liefert die Version `298569fc-4887-4e85-b358-33cd2677b81c` auf [scrappy.tozzi-test.de](https://scrappy.tozzi-test.de/admin/rezepte/) zu 100 Prozent aus.
- Die Prüfung erfolgte ohne Anmeldung. Keine produktiven Rezeptimporte oder Änderungen an Rezepten.

| Fall und Schritte | Soll | Ist | Ergebnis | Beleg und Grenzen |
|---|---|---|---|---|
| Lokale Website prüfen und Produktionspaket erstellen. | Tests bestehen und Worker enthält den Bildimport. | 185 Tests in 18 Dateien bestanden. Der Probelauf mit absolutem Ausgabepfad gelang. | BESTANDEN | Der erste relative Ausgabepfad lag außerhalb des Arbeitsordners. |
| Einstellungen vergleichen und Version aktivieren. | Bestehende Bindungen bleiben erhalten. | Cloudflare bestätigte die bestehenden Bindungen sowie 20 zugelassene Bildserver. | BESTANDEN | Acht geänderte Dateien von 32 übertragen. |
| Redaktion, Skripte und Zugriffsschutz live prüfen. | Die ausgelieferten Dateien entsprechen dem lokalen Stand. | Alle 37 HTTP-Prüfungen bestanden. Ohne Anmeldung antworteten beide Importwege mit HTTP 401. | BESTANDEN | Die Desktopprüfung mit simulierten Rollen lief lokal um 05:42:59 UTC. |
