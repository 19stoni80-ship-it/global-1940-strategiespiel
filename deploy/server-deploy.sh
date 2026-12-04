#!/usr/bin/env bash
# Läuft AM SERVER. Wird ausschließlich über den Deploy-Schlüssel von GitHub Actions aufgerufen
# (in ~/.ssh/authorized_keys als erzwungener Befehl hinterlegt – der Schlüssel kann nichts anderes).
# Erwartet auf stdin ein tar.gz mit: index.html, Caddyfile, Dockerfile, compose.yml
set -euo pipefail
APP=/opt/apps/global-1940
cd "$APP"

TMP="$(mktemp -d "$APP/.incoming.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT

tar -xzf - -C "$TMP"

for f in index.html Caddyfile Dockerfile compose.yml; do
  [ -f "$TMP/$f" ] || { echo "Fehlt im Paket: $f" >&2; exit 1; }
done

cp "$TMP/index.html" "$TMP/Caddyfile" "$TMP/Dockerfile" "$TMP/compose.yml" "$APP/"

docker compose up -d --build
docker compose ps
echo "Deploy fertig: $(date -Is)"
