# Global 1940 – Strategiespiel im Browser

Ein Strategiespiel für den Browser nach den Regeln von *Axis & Allies Global 1940 (2. Edition)*. Neun Mächte, eine Weltkarte mit echten Kontinentformen, KI-Gegner und Hot-Seat für mehrere Spieler am selben Gerät. Das ganze Spiel steckt in einer einzigen Datei: `index.html` im Browser öffnen und loslegen.

Inoffizielles Fan-Projekt ohne Verbindung zu Hasbro oder Avalon Hill. Karte, Einheitenzeichnungen und Code sind eigene Arbeiten; die Bilder der deutschen Infanterie und Artillerie stammen vom Projektinhaber.

## Spielen

- `index.html` herunterladen und im Browser öffnen, oder GitHub Pages für dieses Repository einschalten (Settings → Pages → Branch `main`, Ordner `/`).
- Beim Start wählen, welche Mächte Mensch oder KI sind.
- Der Spielstand wird automatisch im Browser gespeichert und lässt sich im Menü als Text exportieren und importieren.

### Bedienung

| Aktion | So geht's |
|---|---|
| Zoomen | Mausrad (zum Mauszeiger hin) oder + / − |
| Karte verschieben | Rechte Maustaste gedrückt halten und ziehen |
| Einheiten wählen | Linksklick auf das Einheitenbild im Gebiet |
| Einheiten bewegen | Bild mit gedrückter linker Taste aufs Ziel ziehen, oder wählen und gelb markiertes Ziel anklicken |
| Transporter beladen | Einheit auf die Seezone mit dem Transporter ziehen (eine Einheit pro Zug) |
| Rückgängig | „↶ Rückgängig“ bzw. Strg+Z; „Alle zurücknehmen“ setzt die ganze Phase zurück |
| Einheiten-Info | Blaues Fragezeichen an jeder Einheit |

## Regeln (Umfang)

- Zugreihenfolge Deutschland, Sowjetunion, Japan, USA, China, Großbritannien, Italien, ANZAC, Frankreich
- Phasen: Kauf & Reparatur, Kampfbewegung, Kämpfe, Nichtkampfbewegung, Aufstellen, Einkommen
- 14 Einheiten mit Kosten, Angriff, Verteidigung, Bewegung; Artillerie- und Taktische-Bomber-Unterstützung, Blitz, U-Boot-Überraschungsangriff, Schlachtschiffe und Träger mit zwei Trefferpunkten, Flak, Küstenbeschuss, Transporter und Landungen, Rückzug, strategische Bombenangriffe
- Menschliche Spieler wählen ihre Verluste selbst (als Angreifer und Verteidiger)
- Industriekomplexe, Luftwaffen- und Marinebasen, Kanäle und Meerengen, Konvoi-Störung, Nationalziele, Hauptstadt-Eroberung, Kriegserklärungen
- Sieg: Achse mit 8 Siegesstädten in Europa oder 6 im Pazifik; Alliierte mit Berlin, Rom und Tokio

### Vereinfachungen

- Eigene Karte mit 186 Landgebieten und 86 benannten Seezonen; Werte und Startaufstellung dem Original nachempfunden, nicht exakt
- Großbritannien mit einer gemeinsamen Kasse
- Kein Abtauchen von U-Booten, keine Kamikaze, kein Scramble, keine Begleitjäger
- Neutrale verteidigen sich ohne politische Folgen

## Aufbau

```
index.html        fertiges Spiel (gebaut, eigenständig)
build.py          baut index.html aus src/
src/
  shell.html      HTML/CSS-Gerüst
  data2.js        Küsten-Polygone, Gebiete, Seezonen, Startaufstellung
  mapgen2.js      Landmaske, Voronoi-Gebiete, Nachbarschaften
  vec.js          Vektorisierung der Grenzen (geglättete Pfade)
  engine.js       Regelkern: Bewegung, Kampf, Einkommen, Sieg
  ai.js           KI-Gegner
  gfx.js          Würfel, Grundgrafiken
  models*.js      Einheitenzeichnungen, Hoheitszeichen, eigene Bilder
  ui.js           Oberfläche, Kartenzeichnung, Dialoge
assets/           Originalbilder (PNG) der eigenen Einheitenbilder
tools/sim.js      KI-gegen-KI-Testlauf in Node
```

## Entwickeln

```bash
python3 build.py          # index.html neu bauen
node tools/sim.js 5       # 5 Runden KI gegen KI simulieren
```
