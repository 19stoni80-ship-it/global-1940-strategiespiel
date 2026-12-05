# Global 1940 – Strategiespiel im Browser

Ein Strategiespiel für den Browser nach den Regeln von *Axis & Allies Global 1940 (2. Edition)*. Neun Mächte, eine Weltkarte mit echten Kontinentformen, KI-Gegner und Hot-Seat für mehrere Spieler am selben Gerät. Das Spiel selbst steckt in einer einzigen Datei (`site/spiel.html`); online läuft es hinter einem kleinen Spielserver mit Anmeldung und Spielständen auf dem Server.

Inoffizielles Fan-Projekt ohne Verbindung zu Hasbro oder Avalon Hill. Karte, Einheitenzeichnungen und Code sind eigene Arbeiten; die Bilder der deutschen Infanterie und Artillerie stammen vom Projektinhaber.

## Spielen

- Online: https://global-1940.tonisteiner.com – anmelden (Zugang vergibt der Admin), dann „Weiter zum Spiel“.
- Beim Start wählen, welche Mächte Mensch oder KI sind.
- Angemeldet: 5 Spielstände + ein automatischer Stand je Zugang auf dem Server (bei jedem Machtwechsel und alle 3 Minuten) – auf jedem Gerät abrufbar. Zusätzlich ein Text-Export/-Import im Menü.
- Ohne Server (Datei `site/spiel.html` direkt geöffnet oder `?offline`): Spielstände im Browser.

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

## Online: global-1940.tonisteiner.com

Läuft auf demselben Server wie „Die Erben 1980“ und „Der Ankick“ (194.164.203.140) als Container `global-1940` (Node 24) im Docker-Netz `web`; HTTPS macht der zentrale Caddy.

- Spielserver `site/_server/server.js`: Anmeldung, Zugänge, Spielstände in SQLite im Volume `global1940-data` (`/data/global1940.db`). Öffentlich ist nur die Startseite `/`; `/spiel` und `/verwaltung` (nur Admin) gibt es nur angemeldet.
- Admin `thomas`. Beim allerersten Start legt der Server ein Erst-Passwort an: `ssh tonisteiner "docker exec global-1940 cat /data/admin-erstpasswort.txt"`. Beim ersten Login muss es geändert werden; die Datei verschwindet dann.
- Neue Zugänge legt der Admin unter `/verwaltung` an.

| Pfad | Zweck |
|---|---|
| `site/index.html` | Startseite mit Vorstellung, vollständigem Handbuch und Anmeldung; Bilder in `site/img/` (Einheiten in `img/einheiten/`, Abzeichen in `img/maechte/`) |
| `site/handbuch/Global-1940-Handbuch.pdf` | Handbuch als PDF – erzeugt aus dem Handbuch-Teil der Startseite mit `tools/handbuch-pdf.py` (nach Textänderungen neu erzeugen) |
| `site/spiel.html` | das Spiel (gebaut von `build.py`), `site/_build.txt` = Versionskennung |
| `site/verwaltung.html` | Zugangsverwaltung (nur Admin) |
| `site/_server/server.js` | Spielserver (node:http, node:sqlite, keine Abhängigkeiten) |
| `Dockerfile`, `compose.yml` | Container `global-1940`, Volume `global1940-data`, kein Port nach außen |
| `deploy/caddy-add.sh` | Trägt `global-1940.tonisteiner.com` einmalig in `/opt/caddy/conf/Caddyfile` ein (mit Sicherung und Prüfung) |
| `deploy/server-deploy.sh` | Empfangsskript am Server (`/opt/apps/global-1940/`) |
| `einrichten.ps1` | Einrichtung vom eigenen Rechner (Windows, SSH-Zugang `tonisteiner`) inkl. Deploy-Schlüssel |
| `.github/workflows/deploy.yml` | Automatischer Deploy bei jedem Push auf `main`, der `site/`, `Dockerfile` oder `compose.yml` ändert |

Einrichtung bzw. Umstellung, einmalig: `powershell -ExecutionPolicy Bypass -File .\einrichten.ps1` – lädt alles hoch, startet den Container, prüft den Caddy-Eintrag und zeigt das Erst-Passwort. Ohne hinterlegte Secrets überspringt der Workflow den Deploy.

## Aufbau

```
site/             was online geht (Startseite, Spiel, Verwaltung, Server)
build.py          baut site/spiel.html aus src/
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
python3 build.py          # site/spiel.html neu bauen
PORT=8080 DATA_DIR=/tmp/g40 node site/_server/server.js   # lokal mit Server testen
node tools/sim.js 5       # 5 Runden KI gegen KI simulieren
```
