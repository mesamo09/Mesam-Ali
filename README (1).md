## Screenshots

**Live Website:** https://mesam-ali.vercel.app

### Home Page
![Home Page](screenshots/home.png.PNG)

### Products
![Products](screenshots/product.png)

### Product Detail Page
![Product Detail](screenshots/product-detail.png)

### Cart & Checkout
![Cart and Checkout](screenshots/cart.png)

### Live Order Tracking
![Live Tracking 1](screenshots/track1.png)

![Live Tracking 2](screenshots/track2.png)

### Seller / Admin Dashboard
![Dashboard](screenshots/dashboard.png)

# Mesam Enterprises — Automotive Accessories Marketplace & Hybrid Live Delivery Tracking

Full-stack multi-vendor automotive accessories marketplace built with **React + TypeScript + Vite**, an **Express dev/ASGI proxy (`server.ts`)**, and a **Django 5 + Django REST Framework + Django Channels** backend supporting **SQLite** for zero-config local development and **Supabase PostgreSQL + Upstash Redis** for production.

---

## 1. Architecture Overview

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Storefront & Dashboards** | React 19, TypeScript, Vite, Tailwind CSS | Customer storefront, vehicle fitment search, variation-aware cart/checkout, Customer Account, Seller Portal, Admin Dashboard, and Rider Portal |
| **Dev & Proxy Gateway** | Express (`server.ts`) | Serves Vite SPA on port `3000`, handles Vite HMR WebSockets (`/__vite_hmr`), proxies `/api/*` and `/ws/*` to Django ASGI (`daphne`) |
| **Application Backend** | Django 5.1, DRF, Channels, Daphne | Auth tokens & RBAC (`customer`, `seller`, `rider`, `admin`), scalable catalog search/pagination, bulk CSV/XLSX import/export, 5% commission & 7-day escrow ledger, hybrid rider GPS + courier webhook tracking |
| **Database** | SQLite (local default) / Supabase PostgreSQL (`DATABASE_URL`) | Persistent marketplace & tracking data; Django connects server-side using `DATABASE_URL` |
| **Real-Time Layer** | Django Channels (`InMemoryChannelLayer` locally / `REDIS_URL` in production) | Live WebSocket updates on `/ws/tracking/order/<order_id>/` and `/ws/rider/delivery/<assignment_id>/` |
| **Mapping & Couriers** | `@vis.gl/react-google-maps`, TCS/Leopards/Trax/PostEx adapters | Live Google Maps order tracking + HMAC-SHA256 verified third-party courier webhooks |

---

## 2. Screenshots

**Live Website:** https://mesam-ali.vercel.app

### Home Page
![Home Page](screenshots/home.png.PNG)

### Products / Vehicle Fitment Search
![Products](screenshots/product.png)

### Product Detail Page
![Product Detail](screenshots/product-detail.png)

### Cart & Checkout
![Cart and Checkout](screenshots/cart.png)

### Live Order Tracking
![Live Tracking 1](screenshots/track1.png)

![Live Tracking 2](screenshots/track2.png)

### Seller / Admin Dashboard
![Dashboard](screenshots/dashboard.png)

---

## 3. Prerequisites & Installation

- **Node.js** 20+ (and `npm` or `bun`)
- **Python** 3.11+

### Install Frontend & Proxy Dependencies
```bash
npm install
```

### Install Python Backend Dependencies
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

---

## 4. Environment Variables

Copy `.env.example` to `.env` for local overrides when testing optional integrations. **Never commit `.env`, database passwords, Django secret keys, or Supabase `service_role` keys.**

### Server-Only Variables (Never prefix with `VITE_`)
| Variable | Purpose | Local Default |
| :--- | :--- | :--- |
| `DJANGO_SECRET_KEY` | Django cryptographic signing key | Ephemeral key generated at startup in dev |
| `DJANGO_DEBUG` | Debug mode (`True` locally, `False` in production) | `True` (non-Vercel) |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated hostnames | `localhost,127.0.0.1,.vercel.app,.run.app` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `http://localhost:3000,http://127.0.0.1:3000` |
| `DATABASE_URL` | Supabase PostgreSQL connection URI | Unset -> uses local `db.sqlite3` |
| `DB_CONN_MAX_AGE` | Persistent DB connection seconds | Auto (`0` for `:6543`/Vercel, `60` for `:5432`) |
| `DB_DISABLE_SERVER_SIDE_CURSORS` | Disables named cursors for PgBouncer/Supavisor | `True` |
| `AUTO_MIGRATE_ON_COLD_START` | Guard against Postgres cold-start migrations on Vercel | `False` |
| `MESAM_ADMIN_PASSCODE` | First-time administrator activation passcode | Optional locally; required in production |
| `REDIS_URL` | Upstash Redis `rediss://...` URI for multi-worker Channels | Unset -> `InMemoryChannelLayer` |
| `GOOGLE_MAPS_SERVER_API_KEY` | Server-side geocoding key (IP/API restricted) | Optional |
| `TCS_WEBHOOK_SECRET`, `LEOPARDS_WEBHOOK_SECRET`, `TRAX_WEBHOOK_SECRET`, `POSTEX_WEBHOOK_SECRET` | HMAC-SHA256 webhook verification secrets | Optional locally |

### Frontend Public Variables (`VITE_*`)
| Variable | Purpose | Security Rule |
| :--- | :--- | :--- |
| `VITE_DJANGO_API_URL` | Production Django backend URL (leave empty on same-origin dev) | Public URL only |
| `VITE_DJANGO_WS_URL` | Production ASGI WebSocket URL (`wss://...`) | Public URL only |
| `VITE_GOOGLE_MAPS_API_KEY` | Browser Maps JavaScript key | Restrict by HTTP Referrer |
| `VITE_GOOGLE_MAPS_MAP_ID` | Vector Map ID for `<AdvancedMarker>` | Public identifier |
| `VITE_SUPABASE_URL` | Optional Supabase project URL (client auth fallback) | Public URL only |
| `VITE_SUPABASE_ANON_KEY` | Optional Supabase anon key | **Anon key only — NEVER `service_role`** |

---

## 5. Supabase PostgreSQL Setup

1. Create a Supabase project and open **Project Settings -> Database -> Connect**.
2. Choose the right connection URI for your runtime and set it as server-side `DATABASE_URL`:
   - **Vercel Serverless (`api/index.py`)**: Use the **Transaction Pooler URI (port `6543`)**. Django automatically sets `CONN_MAX_AGE=0` and `DISABLE_SERVER_SIDE_CURSORS=True`.
   - **Railway / Render Long-Lived ASGI (`daphne`)**: Use the **Session Pooler URI (port `5432`)** (or Transaction Pooler `:6543`). Django enables `CONN_HEALTH_CHECKS=True` when `CONN_MAX_AGE > 0`.
3. Keep `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` strictly optional for frontend auth fallback; Django handles all marketplace, catalog, checkout, escrow, and tracking APIs directly through `DATABASE_URL`.

---

## 6. Migrations & Seeding

Run migrations and idempotent seeding manually or in your deployment release step (never on live databases without reviewing pending migrations first):

```bash
python manage.py migrate --noinput
python manage.py secure_supabase_rls
python manage.py seed_marketplace
```

- **Local Development**: When `DATABASE_URL` is unset, `db.sqlite3` is used automatically.
- **Vercel Cold Starts (`api/index.py`)**: Ephemeral `/tmp/mesam_db.sqlite3` auto-migrates when `DATABASE_URL` is unset; when `DATABASE_URL` points to PostgreSQL, HTTP cold starts intentionally skip `migrate` and `seed_marketplace` (`AUTO_MIGRATE_ON_COLD_START=False`) to prevent lock contention.

---

## 7. Database & API Security

### Securing Django Tables Against Supabase Data API (`PostgREST`)
Because Django creates `store_*`, `auth_*`, and `django_*` tables in PostgreSQL, run the idempotent security command after every schema migration:

```bash
python manage.py secure_supabase_rls --dry-run   # Preview SQL safely
python manage.py secure_supabase_rls             # Apply RLS + revocations
```

Equivalent standalone SQL is also provided in `supabase/django_rls.sql`. It:
- Enables **default-deny Row Level Security** (`ENABLE ROW LEVEL SECURITY` with zero permissive policies) on `store_*`, `auth_*`, `django_*`, and `authtoken_*` tables.
- Revokes `anon` and `authenticated` privileges **only** on Django-managed tables and **only** on sequences owned by those Django tables (via `pg_depend`), leaving Supabase Auth tables (`auth.users`, `public.profiles`) and unrelated sequences untouched.
- Verifies the connected Django database role has `rolbypassrls` / `rolsuper` so Django server-side queries continue uninterrupted.

### Supabase Client Schema (`supabase/schema.sql`)
If using optional Supabase client tables in `supabase/schema.sql`, run the hardened idempotent schema script in Supabase SQL Editor. All permissive `WITH CHECK (true)` policies on `order_items` and `seller_orders` are scoped to parent order ownership or admin, GPS writes on `rider_current_locations` are restricted to assigned verified riders, and `delivery_status_history` allows scoped `SELECT` only.

---

## 8. Running & Testing

### Local Development
```bash
npm run dev
```
Access the app at `http://localhost:3000`. Express starts Vite HMR + proxies `/api/*` and `/ws/*` to Django ASGI.

### Run Verification Suite
```bash
# Django checks & unit/security/WebSocket test suite
python manage.py check
python manage.py test store -v 2

# TypeScript type check
npm run lint

# Vite production frontend build
npm run build
```

---

## 9. Production Deployment Split

See `DEPLOYMENT_TRACKING.md` for full details:
1. **Frontend (Vercel)**: Builds `dist/` via `npm run build`; routes `/api/*` via `api/index.py` or forwards to the ASGI backend via `VITE_DJANGO_API_URL`.
2. **Real-Time ASGI Backend (Railway / Render + Upstash Redis)**:
   - Release command: `python manage.py migrate --noinput && python manage.py secure_supabase_rls && python manage.py seed_marketplace`
   - Start command: `daphne -b 0.0.0.0 -p $PORT mesam_backend.asgi:application`
