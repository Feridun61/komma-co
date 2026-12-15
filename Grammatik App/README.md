# Komma & Co. – Deutsch üben

Ein kleines Lernspiel für Rechtschreibung, Zeichensetzung und Grammatik.
Gemacht für die Vorbereitung auf die Eingangsprüfung (Erörterung) im April 2027.

- Läuft auf dem iPhone wie eine App (Home-Bildschirm), auch **ohne Internet**.
- Dein Fortschritt bleibt **nur auf deinem Gerät**. Kein Konto, keine Daten an einen Server.
- Alle Übungen stehen in **einer** Datei: `data/uebungen.json`. Dort kannst du selbst Sätze ergänzen.

---

## Inhalt

| Ordner / Datei | Wofür |
|---|---|
| `index.html` | Die App-Seite |
| `css/style.css` | Aussehen (hell und dunkel) |
| `js/app.js` | Die Spielmodi und Bildschirme |
| `js/speicher.js` | Fortschritt, Lernkartei (Leitner), Statistik |
| `data/uebungen.json` | **Alle Übungen** – hier ergänzt du neue Sätze |
| `sw.js` | Service Worker: macht die App offline nutzbar |
| `manifest.webmanifest`, `icons/` | Name und Symbol für den Home-Bildschirm |

## So lernt die App mit dir

- **Tagesrunde:** 15 Aufgaben (einstellbar: 10/15/20), gemischt. Kategorien mit Gewicht 3
  (das/dass, Kommas, Groß-/Kleinschreibung, Relativpronomen) kommen am häufigsten.
  Kategorien, in denen du zuletzt oft falsch lagst, kommen zusätzlich öfter.
- **Lernkartei (Leitner, 5 Fächer):** Richtig → ein Fach weiter (die Aufgabe kommt nach 2, 4, 7 bzw. 14 Tagen wieder).
  Falsch → zurück in Fach 1 (kommt schon in der nächsten Runde wieder).
- **Sofort-Feedback** mit Lösung, Erklärung und Merksatz.
- **Statistik**, **Tagesserie** und **Meine Fehlerliste** (Merksätze deiner häufigsten Fehler).

---

## Neue Übungen ergänzen

Öffne `data/uebungen.json` in einem Texteditor (z. B. direkt auf GitHub mit dem Stift-Symbol).
Jede Aufgabe steht in **einer Zeile**. Kopiere am besten eine vorhandene Zeile und ändere sie.

**Wichtig:**
- Jede `id` darf nur **einmal** vorkommen (z. B. `dd33`, `dd34` …). An der id merkt sich die App deinen Fortschritt.
- Zwischen zwei Aufgaben steht ein **Komma** – nach der letzten Aufgabe einer Liste **keins**.
- Verwende im Text deutsche Anführungszeichen „…“, keine geraden "…".
- Nach dem Speichern auf GitHub dauert es 1–2 Minuten, bis die neuen Sätze in der App sind.
  Öffne die App dann einmal mit Internet.

Fehlerhafte Aufgaben überspringt die App einfach (sie stürzt nicht ab).

### Felder, die jede Aufgabe hat

| Feld | Bedeutung |
|---|---|
| `id` | eindeutige Kennung, z. B. `"kf33"` |
| `kat` | Kategorie (siehe Tabelle unten) – sie bestimmt auch den Spielmodus |
| `satz` | der Satz (Format je nach Modus, siehe unten) |
| `erklaerung` | kurze Erklärung, 1–2 Sätze |
| `stufe` | Schwierigkeit 1 (leicht) bis 3 (schwer) |
| `merksatz` | *optional:* welche Merksätze der Kategorie gezeigt werden, z. B. `[0]` = der erste. Ohne Angabe: alle. |

### Kategorien

| `kat` | Name | Spielmodus |
|---|---|---|
| `das-dass` | das oder dass | das oder dass? |
| `relativ` | der, die, das – oder was? | Das richtige Wort |
| `komma-fehlt` | Komma vor Nebensätzen | Komma-Jagd |
| `komma-zuviel` | Kommas ohne Grund | Komma-Jagd |
| `nebensatz` | Nebensätze, die allein stehen | Satz retten |
| `nomen-klein` | Nomen und Nominalisierungen groß | Groß oder klein? |
| `falsch-gross` | Adjektive, Verben, Pronomen klein | Groß oder klein? |
| `artikel` | Artikel und Fälle | Das richtige Wort |
| `endungen` | Adjektivendungen | Das richtige Wort |
| `bindestrich` | Bindestriche | Das richtige Wort |
| `getrennt-zusammen` | Getrennt oder zusammen | Das richtige Wort |
| `satzbau` | Satzbau und Übereinstimmung | Das richtige Wort |
| `wortwahl` | Wortwahl und Ausdruck | Das richtige Wort |
| `woerter` | Schwierige Wörter | Das richtige Wort |

Die Merksätze stehen oben in der Datei bei den Kategorien (`merksaetze`). Dort kannst du sie auch ändern.

### Format je nach Spielmodus

**das oder dass?** – Die richtige Lösung steht in eckigen Klammern. Mehrere Lücken sind möglich.
```json
{"id": "dd33", "kat": "das-dass", "satz": "Ich hoffe, [dass] [das] Wetter hält.", "merksatz": [2], "erklaerung": "Erst „dass“, dann „das“ (dieses Wetter).", "stufe": 2}
```

**Komma-Jagd** – Schreib den Satz **richtig, mit allen Kommas**. Die App nimmt die Kommas selbst heraus.
Ein Satz **ohne** Komma ist automatisch ein Fallen-Satz.
```json
{"id": "kf33", "kat": "komma-fehlt", "satz": "Ich weiß, dass du das schaffst.", "erklaerung": "Vor „dass“ steht ein Komma.", "stufe": 1}
{"id": "kz32", "kat": "komma-zuviel", "satz": "Meiner Meinung nach ist das richtig.", "erklaerung": "Kein Nebensatz – kein Komma.", "stufe": 1}
```
⚠️ Nimm nur Sätze, in denen jedes Komma **Pflicht** ist. Wo ein Komma freiwillig ist, formuliere um.

**Groß oder klein?** – Schreib den Satz **richtig**. Die App schreibt ihn klein, und du musst
alle Wörter antippen, die im Original großgeschrieben sind (außer dem ersten Wort).
Bitte keine Abkürzungen (KI, EU), keine Doppelpunkte und keine Anführungszeichen in diesen Sätzen.
```json
{"id": "nk33", "kat": "nomen-klein", "satz": "Beim Schreiben hilft mir das Lesen.", "erklaerung": "Nach „beim“ und „das“ wird das Verb zum Nomen.", "stufe": 1}
```

**Das richtige Wort** – Genau **eine** Lücke in eckigen Klammern, dazu die `optionen`.
Die Lösung muss genau so auch in `optionen` stehen.
```json
{"id": "ar32", "kat": "artikel", "satz": "Ich habe [ein] Problem.", "optionen": ["ein", "einen", "einem"], "erklaerung": "„das Problem“ → ein.", "stufe": 1}
```

**Satz retten** – `satz` ist der falsche Satz, `richtig` die richtige(n) Lösung(en), `falsch` 2–3 falsche Lösungen.
```json
{"id": "ns33", "kat": "nebensatz", "satz": "Ich lerne viel. Weil ich bestehen will.", "richtig": ["Ich lerne viel, weil ich bestehen will.", "Ich lerne viel. Denn ich will bestehen."], "falsch": ["Ich lerne viel, weil ich will bestehen.", "Ich lerne viel. Denn ich bestehen will."], "erklaerung": "…", "stufe": 1}
```

### Fehlerdetektiv-Texte

Die Texte stehen ganz unten in der Datei unter `"detektiv"`. Schreib einen Text mit 6–8 Sätzen und
markiere jeden Fehler so: `[falsch|richtig]`.

```json
{"id": "dt12", "titel": "Mein Thema", "thema": "Politik", "text": "Ich glaube [das|dass] es klappt. …"}
```

- Fehlendes Komma: Schreib das Wort **vor** der Lücke: `[glaube|glaube,]`
- Überflüssiges Komma: `[nach,|nach]`
- Nebensatz allein: `[Chance. Weil|Chance, weil]`
- Optional: weitere falsche Antwortmöglichkeiten nach der Lösung: `[Nachtteil|Nachteil|Nachtail]`
- Optional: die Kategorie mit `#`, z. B. `[einen|ein|#artikel]`. Ohne Angabe erkennt die App
  das/dass, Kommas, Groß-/Kleinschreibung, Nebensätze und „was“ selbst.
- Ideal sind 5–10 Fehler pro Text.

---

## Veröffentlichen auf GitHub Pages (einmalig, ca. 10 Minuten)

1. Lege ein kostenloses Konto auf **github.com** an und melde dich an.
2. Oben rechts auf **„+“ → „New repository“** klicken.
   Name z. B. `komma-co`, auf **Public** lassen, dann **„Create repository“**.
3. Auf der neuen Seite auf **„uploading an existing file“** klicken.
4. Öffne auf deinem Computer den App-Ordner. Markiere **alle Dateien und Ordner darin**
   (`index.html`, `css`, `js`, `data`, `icons`, `sw.js`, `manifest.webmanifest`, `README.md`)
   und ziehe sie in das Browserfenster. Warte, bis alles hochgeladen ist.
   Wichtig: `index.html` muss ganz oben liegen, nicht in einem Unterordner.
5. Unten auf **„Commit changes“** klicken.
6. Oben auf **„Settings“** → links **„Pages“**.
   Bei „Branch“ **main** und **/(root)** wählen → **„Save“**.
7. Nach 1–2 Minuten steht oben die Adresse, z. B.
   `https://DEIN-NAME.github.io/komma-co/` – das ist deine App.

## Auf dem iPhone installieren

1. Öffne die Adresse in **Safari** (nicht in Chrome).
2. Warte kurz, bis die Startseite erscheint (dann ist alles für offline gespeichert).
3. Tippe unten auf **Teilen** (Quadrat mit Pfeil nach oben).
4. Scrolle nach unten und tippe auf **„Zum Home-Bildschirm“** → **„Hinzufügen“**.
5. Fertig! Öffne die App ab jetzt über das neue Symbol. Sie funktioniert auch im Flugmodus.

## Updates

- **Neue Sätze** in `uebungen.json`: Die App lädt sie automatisch, wenn du sie mit Internet öffnest.
- **Änderungen am Programm** (HTML, CSS, JS): Erhöhe in `sw.js` die Zeile
  `const VERSION = 'komma-co-v1';` auf `v2`, `v3` usw. Dann holt sich das iPhone die neuen Dateien.
  Eventuell musst du die App einmal ganz schließen und wieder öffnen.

## Gut zu wissen

- Der Fortschritt hängt am Gerät und am Browser. Löschst du die App vom Home-Bildschirm,
  ist auch der Fortschritt weg.
- Unter ⚙️ Einstellungen: hell/dunkel, Rundengröße, Prüfungsdatum (Countdown) und „Fortschritt löschen“.
- Zum Testen am Computer brauchst du einen kleinen Webserver, z. B. im App-Ordner:
  `python3 -m http.server 8000` und dann `http://localhost:8000` öffnen
  (direktes Öffnen der Datei per Doppelklick funktioniert nicht, weil der Browser dann die Übungen nicht laden darf).
