# Hinweise für Claude

- Das Spiel ist eine einzige Datei `site/spiel.html`, gebaut mit `python3 build.py` aus `src/` (schreibt auch `site/_build.txt` für die Neue-Version-Meldung). Nach Änderungen in `src/` immer neu bauen und `site/spiel.html` mit einchecken.
- `site/index.html` ist die öffentliche Startseite (Vorstellung + Anmeldung), `site/verwaltung.html` die Zugangsverwaltung (nur Admin), Bilder in `site/img/`.
- Der Spielserver `site/_server/server.js` (Node, SQLite im Volume `global1940-data`) regelt Anmeldung, Zugänge und Spielstände (5 Plätze + Autosave je Zugang). `/spiel` und `/verwaltung` liefert er nur angemeldet aus. Admin: `thomas`. Volume `global1940-data` nie löschen ohne Rückfrage.
- Live unter https://global-1940.tonisteiner.com (Server 194.164.203.140, `/opt/apps/global-1940`, Container `global-1940` im Docker-Netz `web`, HTTPS über den zentralen Caddy). Gleicher Server wie „Die Erben 1980“.
- Jeder Push auf `main`, der `site/`, `Dockerfile`, `compose.yml` oder den Workflow ändert, löst über GitHub Actions den Deploy aus (sobald die Secrets `DEPLOY_KEY` und `KNOWN_HOSTS` hinterlegt sind).
- **Regel:** Nach einem Spiel-Update immer zuerst Thomas fragen, ob es auf Git gepusht werden soll. Nur bei „Ja“ committen und pushen. Danach den Actions-Lauf und die Live-Seite prüfen.
- Keine Schlüssel, Passwörter oder `.env`-Dateien ins Repository.
- Server-Regeln: nur dieser Server; keine Firewall-/SSH-/Benutzer-Änderungen ohne Rückfrage; vor dem Löschen von Containern, Volumes oder Daten fragen. Die Container und Daten von „Die Erben“ und „Der Ankick“ nie anfassen.
