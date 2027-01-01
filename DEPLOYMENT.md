# Diya Boutique — Deployment & Single-Domain Architecture Guide

This repository hosts three integrated applications under a single URL structure:

| Path | Application | Local Gateway (`:8080`) | Production (`yourdomain.com`) |
|---|---|---|---|
| `/` | Customer Website (`frontend/`) | `http://localhost:8080/` | `https://yourdomain.com/` |
| `/admin/` | Admin Atelier (`admin/`) | `http://localhost:8080/admin/` | `https://yourdomain.com/admin/` |
| `/api/*` | Express Backend (`backend/`) | `http://localhost:8080/api/*` | `https://yourdomain.com/api/*` |

---

## 1. Build Commands

```bash
# 1. Customer Frontend (uses relative /api)
cd frontend && npm install && npm run build

# 2. Admin Panel (built with base=/admin/ and relative /api)
cd admin && npm install && npm run build

# 3. Express Backend
cd backend && npm install && npm run typecheck && npm test && npm run build
```

## 2. Backend Startup Commands

- **Local Development**: `cd backend && npm run dev`
- **Production**: `cd backend && npm start`
- **Single-Process Static Mode** (Express serves `frontend/dist` at `/` and `admin/dist` at `/admin/`):
  Set `SERVE_STATIC_APPS=true` in `backend/.env` and run `npm start`.

## 3. Environment Variables

- **`backend/.env`** (see `backend/.env.example`):
  `PORT=5000`, `NODE_ENV=production`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_URL=https://yourdomain.com`, `ADMIN_URL=https://yourdomain.com`, optional `TALLYPRIME_URL`, `TALLY_COMPANY_NAME`.
- **`frontend/.env`** (see `frontend/.env.example`):
  `VITE_API_BASE_URL=/api`
- **`admin/.env`** (see `admin/.env.example`):
  `VITE_BASE_PATH=/admin/`, `VITE_API_BASE_URL=/api`

> Never place `SUPABASE_SERVICE_ROLE_KEY` in `frontend/.env` or `admin/.env`.

## 4. Supabase Configuration

1. **Migrations**: Run `backend/supabase/migrations/0001_core_schema.sql` through `0004_billing_payments_and_production_settings.sql` in order via Supabase SQL Editor.
2. **Seed**: Run `npm run seed` inside `backend/` to populate roles, 100 master shades, and 10 collections.
3. **Storage Bucket**: Bucket `diya-designs` is auto-initialized on first upload (or create a public bucket named `diya-designs` in Supabase Storage with 5 MB limit for `image/jpeg`, `image/png`, `image/webp`).
4. **Auth Redirect URLs**: In **Supabase → Authentication → URL Configuration**, add `https://yourdomain.com/admin/` (and `http://localhost:8080/admin/` for local gateway testing).
5. **Admin Users**: Create users in **Supabase Auth → Users** and insert matching `public.profiles` rows linked to `public.admin_roles`.

## 5. Domain Routing (Nginx)

Use `deploy/nginx.conf.example` as your Nginx virtual host template once a domain and TLS certificate (Certbot / Cloudflare) are ready.

## 6. Production Security Checklist

- `NODE_ENV=production` enabled (`CORS` restricted to `FRONTEND_URL` & `ADMIN_URL`).
- Helmet security headers & API rate limiting active.
- Row Level Security enabled on all 17 PostgreSQL tables; `service_role` key kept strictly in `backend/.env`.
- Admin routes protected by Supabase JWT verification + DB `profiles.is_active` + `admin_roles.permissions`.
- All order totals & 3-piece/day production dates calculated exclusively on the backend.
