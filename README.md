# hayfeed.pk

Marketplace for hay, silage and crop residues in Pakistan: buyers order online or contact
sellers directly; sellers list lots on a free trial and then a paid plan; admins approve
listings, verify sellers and activate plans.

| Part | Stack |
| --- | --- |
| `frontend/` | React 19, Vite, TanStack Router + Query, Tailwind, shadcn/ui, Three.js + GSAP hero |
| `backend/` | Django 5.2, Django REST Framework, JWT auth, PostgreSQL |
| Deploy | Docker Compose (`db`, `backend`, `frontend`/nginx) |

## Run locally

```bash
# API on :8000 (SQLite)
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export DJANGO_DEBUG=1
python manage.py migrate
DJANGO_SUPERUSER_EMAIL=admin@example.com DJANGO_SUPERUSER_PASSWORD=change-me-please \
  python manage.py seed --demo
python manage.py runserver

# App on :5173 (proxies /api and /media to :8000)
cd frontend
npm install
npm run dev
```

Checks: `python manage.py test` in `backend/`, `npm run lint && npm run build` in `frontend/`.

## Deploy on Coolify

Coolify's proxy (Traefik) handles domains and TLS. Pick one of the two layouts.

### A. Two apps (Dockerfile build pack)

Each folder has its own Dockerfile and builds from its own directory.

1. **Database** — add a PostgreSQL resource and copy its internal connection URL.
2. **Backend** — new application from this repo, build pack **Dockerfile**,
   **Base Directory `/backend`**, port **8000**, domain e.g. `https://api.hayfeed.pk`.
   Environment variables:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | the PostgreSQL URL from step 1 |
   | `DJANGO_SECRET_KEY` | a long random string (`openssl rand -hex 32`) |
   | `APP_URL` | the website's address, e.g. `https://hayfeed.pk` |
   | `DJANGO_SUPERUSER_EMAIL`, `DJANGO_SUPERUSER_PASSWORD` | first admin login |
   | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` | optional SMTP |

   Add a **persistent storage** mounted at `/app/media` so uploaded photos survive redeploys.
3. **Frontend** — new application from this repo, build pack **Dockerfile**,
   **Base Directory `/frontend`**, port **80**, domain e.g. `https://hayfeed.pk`.
   One **build** variable: `VITE_API_URL=https://api.hayfeed.pk/api` (the backend's
   address plus `/api`). Redeploy the frontend if that address ever changes.

The container's nginx only hands out the built files; it does no routing.

### B. One stack (Docker Compose build pack)

Build pack **Docker Compose**, **Base Directory `/`**, compose file `/docker-compose.yml`.
Give the **frontend** service your domain and fill in `DJANGO_SUPERUSER_EMAIL` and
`DJANGO_SUPERUSER_PASSWORD`. Coolify generates the database password, secret key and
public URL; database and uploads are kept in the `pgdata` and `media` volumes. In this
layout the whole site, API included, is on the one domain.

In both layouts the backend migrates the database on start and creates the categories,
seller plans and the admin account. Sign in with the admin account to reach `/admin`;
Django's own admin is at `/django-admin/` on the backend.

## How it is organised

- `backend/accounts` — email-login user, register / login / refresh / password reset.
- `backend/market` — catalogue, listings, orders, reviews, enquiries, seller plans.
  Rules (stock, order status moves, plan limits) live in `market/services.py`.
- `frontend/src/api/client.js` — the only place that talks to the API.
- `frontend/src/routes` — one file per page; everything under `_authed/` needs a session.
- `frontend/src/components/home/stage` — the live 3D hero: models (`kit.js`) and the
  pooled, layered animation (`HeroStage3D.jsx`); `HeroScreens.jsx` holds the glass screens.
- `frontend/public/img/3d` — transparent 3D renders used on cards and panels.
