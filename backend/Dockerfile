# Build from this directory:  docker build -t hayfeed-backend .
# On Coolify (Dockerfile build pack): Base Directory /backend, port 8000.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    MEDIA_ROOT=/app/media

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

# Static files for the Django admin are baked into the image; uploads live on a volume.
RUN DJANGO_DEBUG=1 python manage.py collectstatic --noinput \
    && useradd --system --create-home app \
    && mkdir -p /app/media \
    && chown -R app:app /app/media \
    && chmod +x /app/entrypoint.sh

USER app
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health/', timeout=3)"

ENTRYPOINT ["/app/entrypoint.sh"]
