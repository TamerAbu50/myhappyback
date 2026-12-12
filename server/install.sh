#!/usr/bin/env bash
# Richtet den Sicherungsdienst ein. Aufruf im Ordner server:  sudo bash install.sh ruecken.deinedomain.de
set -euo pipefail
DOMAIN="${1:-}"
cd "$(dirname "$0")"

say()  { printf '\n\033[1m%s\033[0m\n' "$*"; }
fail() { printf '\n\033[31mFehler: %s\033[0m\n' "$*"; exit 1; }

[ "$(id -u)" = 0 ] || fail "Bitte mit sudo starten."
[ -n "$DOMAIN" ] || fail "Subdomain fehlt. Beispiel: sudo bash install.sh ruecken.deinedomain.de"
command -v docker >/dev/null || fail "Docker ist nicht installiert."
docker compose version >/dev/null 2>&1 || fail "Docker Compose (Plugin) fehlt."

say "1/4 DNS prüfen"
IP_PUBLIC="$(curl -fsS -4 https://api.ipify.org || true)"
IP_DNS="$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)"
echo "Server-IP: ${IP_PUBLIC:-unbekannt}  ·  $DOMAIN zeigt auf: ${IP_DNS:-nichts}"
[ -n "$IP_DNS" ] && [ "$IP_DNS" = "$IP_PUBLIC" ] || echo "Achtung: Der DNS-Eintrag (A-Record) für $DOMAIN zeigt noch nicht auf diesen Server. HTTPS klappt erst danach."

say "2/4 Einstellungen"
if [ ! -f .env ]; then
  CODE="$(head -c 8 /dev/urandom | base32 | tr -d '=' | cut -c1-10)"
  printf 'SETUP_CODE=%s\nALLOWED_ORIGINS=https://tamerabu50.github.io\nKEEP_VERSIONS=60\n' "$CODE" > .env
  chmod 600 .env
  echo ".env angelegt."
else
  echo ".env vorhanden, bleibt unverändert."
fi
mkdir -p data && chown 1000:1000 data && chmod 700 data

say "3/4 Dienst starten"
docker compose up -d --build ruecken
for i in $(seq 1 20); do curl -fsS http://127.0.0.1:8787/health >/dev/null 2>&1 && break; sleep 1; done
curl -fsS http://127.0.0.1:8787/health >/dev/null || fail "Dienst antwortet nicht. Logs: docker compose logs ruecken"
echo "Dienst läuft auf 127.0.0.1:8787."

say "4/4 HTTPS"
USED="$(ss -ltnpH '( sport = :80 or sport = :443 )' 2>/dev/null || true)"
if [ -z "$USED" ]; then
  printf '%s {\n\tencode gzip\n\treverse_proxy 127.0.0.1:8787\n}\n' "$DOMAIN" > Caddyfile
  mkdir -p caddy
  if command -v ufw >/dev/null && ufw status | grep -q active; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi
  docker compose --profile caddy up -d caddy
  echo "Eigener Caddy gestartet, er holt das Zertifikat automatisch."
  HTTPS_OK=auto
else
  echo "Port 80/443 sind belegt von:"
  echo "$USED" | sed -E 's/.*users:\(\("([^"]+)".*/  - \1/' | sort -u
  cat <<HINT

Dann übernimmt dein vorhandener Webserver HTTPS. Eintrag dafür:

  Caddy (auf dem Server installiert):
    $DOMAIN {
        reverse_proxy 127.0.0.1:8787
    }

  Nginx:
    server {
        server_name $DOMAIN;
        client_max_body_size 25m;
        location / { proxy_pass http://127.0.0.1:8787; proxy_set_header X-Forwarded-For \$remote_addr; }
        # Zertifikat danach mit: certbot --nginx -d $DOMAIN
    }

  Läuft der Webserver selbst in Docker (docker-proxy oben), schick mir die Ausgabe von:
    docker ps --format '{{.Names}}  {{.Image}}  {{.Ports}}'
HINT
  HTTPS_OK=manual
fi

say "Fertig"
CODE_NOW="$(grep '^SETUP_CODE=' .env | cut -d= -f2)"
echo "Server-Adresse:     https://$DOMAIN"
echo "Einrichtungscode:   $CODE_NOW   (nur für die allererste Verbindung)"
[ "$HTTPS_OK" = auto ] && echo "Test in ein paar Minuten:  curl https://$DOMAIN/health"
echo "Daten liegen in: $(pwd)/data  (nur verschlüsselt)"
