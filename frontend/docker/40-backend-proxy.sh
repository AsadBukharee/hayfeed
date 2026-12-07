#!/bin/sh
# Optional: when BACKEND_URL is set (the Docker Compose stack sets http://backend:8000),
# also pass /api, /media, /django-admin and /static through to Django, so the whole site
# lives on one domain. Without it this container serves the built site and nothing else.
set -e
target=/etc/nginx/hayfeed/backend.conf
if [ -z "${BACKEND_URL}" ]; then
    rm -f "$target"
    exit 0
fi
cat > "$target" <<CONF
# Resolved through Docker's DNS on each lookup, so a replaced backend container is found again.
resolver 127.0.0.11 valid=10s ipv6=off;
location ~ ^/(api|media|django-admin|static)/ {
    set \$backend ${BACKEND_URL};
    proxy_pass \$backend;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$http_x_forwarded_proto;
}
CONF
