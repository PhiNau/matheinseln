# Matheinseln

Ein Lernspiel für den Förderkurs Mathematik in Klasse 8. Die Schülerinnen und Schüler reisen über eine Inselkarte:

- **Basislager (Diagnose):** 15 Ich-kann-Sätze zur Selbsteinschätzung, danach 30 Aufgaben mit je einem Versuch. Bei typischen Fehlern gibt es eine gezielte Rückmeldung. Die Auswertung zeigt eine Ampel je Thema, vergleicht sie mit der Selbsteinschätzung und schlägt den nächsten Lernschritt vor.
- **Fünf Themeninseln (Training):** Rationale Zahlen, Brüche und Dezimalzahlen, Prozentrechnung, Terme, lineare Gleichungen. Jede Insel hat einen Merkkasten, ein Musterbeispiel zum Aufdecken, Stufe 1 und Stufe 2 mit je 5 Aufgaben (mit Tipp und Lösung) und ein Endlos-Training mit zufällig erzeugten Aufgaben.
- **Leuchtturm (Expertenmissionen):** 8 mehrstufige Aufgaben zum Begründen, Fehlerfinden und Modellieren, darunter ein magisches Quadrat.

Dazu gibt es Erfahrungspunkte, Level, Serien, Inselsterne und 10 Abzeichen.

## Datenschutz

- Keine Anmeldung, kein Server, keine Tracking- oder Analysedienste.
- Keine externen Schriften oder Bibliotheken: Die Seite lädt nur ihre eigenen Dateien.
- Der Fortschritt wird ausschließlich im Browser des Geräts gespeichert (`localStorage`). Auf einem anderen Gerät oder in einem privaten Fenster beginnt das Spiel neu.
- Ergebnisse gelangen nur zur Lehrkraft, wenn die Schülerin oder der Schüler in der Auswertung „Ergebniskarte kopieren“ wählt und den Text selbst weitergibt.
- GitHub Pages selbst protokolliert wie jeder Webserver technische Zugriffsdaten (z. B. IP-Adressen). Prüfen Sie bei Bedarf die Vorgaben Ihrer Schule.

## Auf GitHub Pages veröffentlichen

1. Auf [github.com](https://github.com) ein neues, **öffentliches** Repository anlegen, zum Beispiel `matheinseln`.
2. Im Repository auf **Add file → Upload files** klicken und den **Inhalt** dieses Ordners hochladen: `index.html`, `style.css`, `README.md` und den Ordner `js` mit allen drei Dateien. `index.html` muss direkt im Hauptverzeichnis liegen.
3. **Commit changes** klicken.
4. Unter **Settings → Pages** bei „Build and deployment“ als Quelle **Deploy from a branch** wählen, dann Branch **main** und Ordner **/ (root)**, und **Save** klicken.
5. Nach ein bis zwei Minuten ist das Spiel erreichbar unter
   `https://<ihr-benutzername>.github.io/matheinseln/`

Mit Git auf der Kommandozeile geht es so (im Ordner `matheinseln`):

```bash
git init
git add .
git commit -m "Matheinseln"
git branch -M main
git remote add origin https://github.com/<ihr-benutzername>/matheinseln.git
git push -u origin main
```

Danach Schritt 4 von oben ausführen.

## Lokal ausprobieren

Die Seite braucht einen kleinen Webserver, weil sie mehrere Dateien lädt:

```bash
python3 -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen.

## Aufgaben anpassen

Alle Inhalte stehen in `js/data.js`:

- `DIAG`: die 30 Diagnoseaufgaben. `t` ist die Themennummer, `sol` der Rechenweg.
- `TRAIN`: Merkkasten, Musterbeispiel, Stufe 1 und Stufe 2 je Thema.
- `MISSIONS`: die Expertenmissionen mit ihren Schritten.

Antworttypen:

| Kürzel | Bedeutung | Beispiel |
| --- | --- | --- |
| `N(5)` | Zahl (Komma, Bruch und Einheiten erlaubt) | `N(34, null, '€')` |
| `F(3, 4)` | vollständig gekürzter Bruch | `F(11, 12)` |
| `E('5x-3', true)` | Term; `true` verlangt eine fertig vereinfachte Form | `E('2a+6', false)` |
| `Ch([...])` | Auswahl; die erste Option ist richtig, die Anzeige wird gemischt | `Ch(['richtig', 'falsch'])` |
| `O(items, reihenfolge)` | Zahlen der Reihe nach antippen | `O(['0,7', '3/4', '2/3'], [2, 0, 1])` |

Typische Fehler stehen als Liste `[[falscheAntwort, 'Rückmeldung'], …]` im zweiten Argument. Gibt ein Kind genau diese falsche Antwort ein, erscheint die passende Rückmeldung.

Die Spiellogik (`js/engine.js`) prüft Terme algebraisch: `2(a + 3)`, `a + 3 + a + 3` und `2a + 6` gelten als gleichwertig.
