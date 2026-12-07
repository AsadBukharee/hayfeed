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

1. **New resource → Public/Private repository** → this repo, branch `main`,
   build pack **Docker Compose**, **Base Directory `/`**, Docker Compose Location
   `/docker-compose.yml`. (Leave Base Directory at `/` — the images build from the repo root.)
2. Coolify reads the compose file and shows three services. Open **frontend → Domains**
   and enter your domain (for example `https://hayfeed.pk`). That is the only service
   with a domain; `backend` and `db` stay internal.
3. In **Environment Variables** fill in the two required values,
   `DJANGO_SUPERUSER_EMAIL` and `DJANGO_SUPERUSER_PASSWORD`. The database password,
   Django secret key and public URL are generated and wired up by Coolify
   (`SERVICE_PASSWORD_64_*`, `SERVICE_URL_FRONTEND_80`). Add the `EMAIL_*` values if you
   want password-reset and invite emails to be sent.
4. **Deploy.** On start the backend migrates the database and creates the categories,
   seller plans and the admin account. Uploads persist in the `media` volume and the
   database in `pgdata`, so redeploys keep your data.

Sign in with the admin account to reach `/admin` (marketplace admin). Django's own admin
is at `/django-admin/`.

Changing the domain later only needs the new domain on the frontend service and a
redeploy. Auto-deploy on push works with Coolify's normal webhook / GitHub App setup.

**Without Coolify:** copy `.env.example` to `.env`, fill in the last block, and publish the
frontend with a small override (`services: { frontend: { ports: ["80:80"] } }`).

## How it is organised

- `backend/accounts` — email-login user, register / login / refresh / password reset.
- `backend/market` — catalogue, listings, orders, reviews, enquiries, seller plans.
  Rules (stock, order status moves, plan limits) live in `market/services.py`.
- `frontend/src/api/client.js` — the only place that talks to the API.
- `frontend/src/routes` — one file per page; everything under `_authed/` needs a session.
- `frontend/src/components/home/stage` — the live 3D hero: models (`kit.js`) and the
  pooled, layered animation (`HeroStage3D.jsx`); `HeroScreens.jsx` holds the glass screens.
- `frontend/public/img/3d` — transparent 3D renders used on cards and panels.
