# Mesam Enterprises — Hybrid Live Delivery Tracking Deployment Guide

## 1. Architecture Split (Vercel + Railway/Render + Upstash Redis)

Vercel serverless functions (`api/index.py`) are stateless and cannot hold persistent WebSocket connections required for live rider GPS broadcasting. Keep the existing architecture cleanly split for production:

1. **Frontend Storefront (Vercel)**:
   - Serves the built React + Vite SPA (`npm run build` -> `dist`).
   - Set environment variables in Vercel:
     - `VITE_DJANGO_API_URL=https://api.yourdomain.com` (your Railway/Render ASGI backend URL)
     - `VITE_DJANGO_WS_URL=wss://api.yourdomain.com`
     - `VITE_GOOGLE_MAPS_API_KEY=...` (HTTP-referrer restricted to `https://mesam-ali.vercel.app/*`)
     - `VITE_GOOGLE_MAPS_MAP_ID=...` (Vector Map ID created in Google Cloud Console for `<AdvancedMarker>`)
     - `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` (public anon key only; never `service_role`)

2. **Django ASGI + Channels WebSocket Backend (Railway or Render)**:
   - Build command: `pip install -r requirements.txt && python manage.py collectstatic --noinput`
   - Release / Pre-deploy command:
     ```bash
     python manage.py migrate --noinput && python manage.py secure_supabase_rls && python manage.py seed_marketplace
     ```
   - Start command:
     ```bash
     daphne -b 0.0.0.0 -p $PORT mesam_backend.asgi:application
     ```
   - Environment variables:
     - `DJANGO_SECRET_KEY` (strong random secret)
     - `DJANGO_DEBUG=False`
     - `DJANGO_ALLOWED_HOSTS=api.yourdomain.com,.railway.app,.onrender.com`
     - `CORS_ALLOWED_ORIGINS=https://mesam-ali.vercel.app`
     - `DATABASE_URL` (Supabase PostgreSQL connection URI: use `:5432` Session Pooler for persistent Railway/Render workers, or `:6543` Transaction Pooler for Vercel serverless)
     - `REDIS_URL` (Upstash Redis `rediss://...` URL so Channels groups fan out across workers)
     - `GOOGLE_MAPS_SERVER_API_KEY` (optional Geocoding API key, restricted to Geocoding API)
     - Courier secrets: `TCS_WEBHOOK_SECRET`, `LEOPARDS_WEBHOOK_SECRET`, `TRAX_WEBHOOK_SECRET`, `POSTEX_WEBHOOK_SECRET` (plus optional API polling keys).

## 2. Courier Webhook Endpoints

Configure third-party courier portals to send HTTP `POST` JSON checkpoints with HMAC-SHA256 hex digest signatures:
- TCS Express: `POST /api/webhooks/courier/tcs/` (`X-TCS-Signature` or `X-Courier-Signature`)
- Leopards Courier: `POST /api/webhooks/courier/leopards/` (`X-Leopards-Signature` or `X-Courier-Signature`)
- Trax Logistics: `POST /api/webhooks/courier/trax/` (`X-Trax-Signature` or `X-Courier-Signature`)
- PostEx: `POST /api/webhooks/courier/postex/` (`X-PostEx-Signature` or `X-Courier-Signature`)

Events without a valid HMAC signature or without a configured webhook secret are rejected (`401`), and duplicate `external_event_id` values are safely ignored.

## 3. Google Maps Platform API Key & Cost Safeguards
- Restrict `VITE_GOOGLE_MAPS_API_KEY` by **HTTP Referrers** (`https://mesam-ali.vercel.app/*`, `http://localhost:3000/*`) and limit enabled APIs strictly to **Maps JavaScript API** and **Routes API**.
- `LiveTrackingMap` computes `Route.computeRoutes()` only when both verified rider/courier coordinates and verified destination coordinates exist, caching the coordinate pair so it does not re-bill identical positions.

## 4. Real Mobile GPS Verification Checklist (Must Run on HTTPS Physical Device)
Before claiming live rider GPS tracking is production-verified on mobile phones:
1. Open the deployed HTTPS site on an iOS Safari or Android Chrome device and sign in to **Rider Portal**.
2. Tap **Start Delivery & Share GPS** and verify browser geolocation permission prompts properly (HTTPS is mandatory for `navigator.geolocation` on mobile browsers).
3. Walk/move between two locations to verify `watchPosition()` coordinates stream over `wss://.../ws/rider/delivery/<id>/` and update on the customer's **Track Order** map in real time.
4. Test denying permission, toggling airplane mode offline/online, and completing/reassigning the order to confirm live GPS sharing terminates cleanly.
