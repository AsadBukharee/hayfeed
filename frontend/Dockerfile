# Build from this directory:  docker build -t hayfeed-frontend .
# On Coolify (Dockerfile build pack): Base Directory /frontend, port 80.
FROM node:22-alpine AS build
WORKDIR /app

# Where the browser finds the API. Leave as /api when the API is reachable on the same
# domain; set it to the backend's own address (e.g. https://api.hayfeed.pk/api) when the
# backend is deployed as a separate app. It is compiled into the bundle, so it is a
# build-time value.
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# The built site is plain files; this small web server only hands them out.
# Routing, domains and TLS stay with the platform's proxy (Traefik on Coolify).
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-backend-proxy.sh /docker-entrypoint.d/40-backend-proxy.sh
RUN chmod +x /docker-entrypoint.d/40-backend-proxy.sh && mkdir -p /etc/nginx/hayfeed
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1/healthz || exit 1
