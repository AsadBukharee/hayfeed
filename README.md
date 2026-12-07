# hayfeed.pk

Marketplace for hay, silage and crop residues in Pakistan: buyers order online or contact
sellers directly; sellers list lots on a free trial and then a paid plan; admins approve
listings, verify sellers and activate plans.

| Part | Stack |
| --- | --- |
| `frontend/` | React 19, Vite, TanStack Router + Query, Tailwind, shadcn/ui |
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

1. New resource → this repository → build pack **Docker Compose** (`docker-compose.yml`).
2. Add the variables from `.env.example` (`APP_DOMAIN`, `DJANGO_SECRET_KEY`,
   `POSTGRES_PASSWORD`, the first admin's email and password, SMTP settings).
3. Give the **frontend** service your domain on port **80**. Nothing else is exposed:
   nginx serves the app and proxies `/api`, `/django-admin` and `/static` to Django.
4. Deploy. On start the backend migrates the database and creates the categories,
   seller plans and the admin account. Uploads persist in the `media` volume and the
   database in `pgdata`.

Sign in with the admin account to reach `/admin` (marketplace admin). Django's own admin
is at `/django-admin/`.

## How it is organised

- `backend/accounts` — email-login user, register / login / refresh / password reset.
- `backend/market` — catalogue, listings, orders, reviews, enquiries, seller plans.
  Rules (stock, order status moves, plan limits) live in `market/services.py`.
- `frontend/src/api/client.js` — the only place that talks to the API.
- `frontend/src/routes` — one file per page; everything under `_authed/` needs a session.
- `frontend/public/img/3d` — the transparent 3D renders used across the site.
