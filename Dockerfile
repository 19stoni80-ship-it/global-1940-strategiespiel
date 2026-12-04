# Global 1940 – statische Spielseite, ausgeliefert von einem kleinen Caddy im Docker-Netz "web"
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY index.html /srv/index.html
EXPOSE 80
