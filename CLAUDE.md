# Hinweise für Claude

- Das Spiel ist eine einzige Datei `index.html`, gebaut mit `python3 build.py` aus `src/`. Nach Änderungen in `src/` immer neu bauen und `index.html` mit einchecken.
- Live unter https://global-1940.tonisteiner.com (Server 194.164.203.140, `/opt/apps/global-1940`, Container `global-1940` im Docker-Netz `web`, HTTPS über den zentralen Caddy). Gleicher Server wie „Die Erben 1980“.
- Jeder Push auf `main`, der `index.html`, `Caddyfile`, `Dockerfile`, `compose.yml` oder den Workflow ändert, löst über GitHub Actions den Deploy aus (sobald die Secrets `DEPLOY_KEY` und `KNOWN_HOSTS` hinterlegt sind).
- **Regel:** Nach einem Spiel-Update immer zuerst Thomas fragen, ob es auf Git gepusht werden soll. Nur bei „Ja“ committen und pushen. Danach den Actions-Lauf und die Live-Seite prüfen.
- Keine Schlüssel, Passwörter oder `.env`-Dateien ins Repository.
- Server-Regeln: nur dieser Server; keine Firewall-/SSH-/Benutzer-Änderungen ohne Rückfrage; vor dem Löschen von Containern, Volumes oder Daten fragen. Den Container und die Daten von „Die Erben“ nie anfassen.
