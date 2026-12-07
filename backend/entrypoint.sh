#!/bin/sh
set -e

python manage.py migrate --noinput

# Idempotent: categories, plans and the first admin (DJANGO_SUPERUSER_EMAIL / _PASSWORD).
if [ "${SEED_DEMO:-0}" = "1" ]; then
    python manage.py seed --demo
else
    python manage.py seed
fi

exec gunicorn config.wsgi:application \
    --bind 0.0.0.0:8000 \
    --workers "${GUNICORN_WORKERS:-3}" \
    --access-logfile - \
    --forwarded-allow-ips "*"
