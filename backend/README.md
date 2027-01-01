# Diya Boutique Backend API

Node.js + Express + TypeScript + Supabase backend connecting the **Diya Boutique Customer Frontend** and **Admin Atelier Panel**.

## Base URL & Health

- Local Base URL: `http://localhost:5000`
- API Prefix: `/api`
- Root check: `GET /`
- Health check: `GET /api/health`

## Environment Variables (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | No (default `5000`) | HTTP server port |
| `NODE_ENV` | No (`development`) | `development`, `test`, or `production` |
| `SUPABASE_URL` | Yes for DB/Auth | Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes for Auth login | Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes for DB/Storage | Supabase service-role key (backend only) |
| `FRONTEND_URL` | Recommended | Allowed customer frontend origin |
| `ADMIN_URL` | Recommended | Allowed admin panel origin |
| `TALLYPRIME_URL` | Optional | Local TallyPrime XML Server URL (e.g. `http://localhost:9000`) |
| `TALLY_COMPANY_NAME` | Optional | TallyPrime company name (default `Diya Boutique Vellore`) |

## Supabase Setup & Migrations

Run the ordered SQL migrations in `supabase/migrations/` via Supabase SQL Editor:
1. `0001_core_schema.sql`
2. `0002_rls_policies.sql`
3. `0003_schema_grants.sql`
4. `0004_billing_payments_and_production_settings.sql`

Seed initial data (idempotent):
```bash
npm run seed
```
This seeds 3 admin roles (`owner`, `manager`, `artisan`), **100 active master colour shades** across 14 families, 10 collections, and 3 development sample designs.

## Authentication & Headers

Protected Admin endpoints require a Supabase JWT obtained from `POST /api/auth/login`:
```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

## Public Customer APIs

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend process health check |
| `GET` | `/api/collections` | List active collections (paginated) |
| `GET` | `/api/collections/:id` | Get collection details |
| `GET` | `/api/designs` | List/search/filter available Aari designs |
| `GET` | `/api/designs/collection/:collectionId` | List designs in a collection |
| `GET` | `/api/designs/:id` | Get design details |
| `GET` | `/api/designs/:id/recolor-bundle` | Get design, image/mask URLs & all active shades |
| `GET` | `/api/colors` | List active master colour shades (`?family=&search=`) |
| `GET` | `/api/colors/palette` | Active 100-shade master library grouped by 14 families |
| `POST` | `/api/orders` | Submit customer order (backend computes price & 3/day schedule) |

## Protected Admin APIs (Requires `Authorization: Bearer <token>`)

### Auth
- `POST /api/auth/login` (public)
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Collections
- `POST /api/collections`
- `PATCH /api/collections/:id`
- `PATCH /api/collections/:id/order`
- `PATCH /api/collections/:id/status`
- `DELETE /api/collections/:id` (blocks deletion if designs exist; `?archive=true` archives)

### Aari Design Inventory
- `POST /api/designs`
- `PATCH /api/designs/:id`
- `PATCH /api/designs/:id/price`
- `PATCH /api/designs/:id/duration`
- `PATCH /api/designs/:id/availability`
- `DELETE /api/designs/:id` (archives instead of deleting when referenced by orders)

### Central 100-Shade Master Colour Library
- `POST /api/colors`
- `PATCH /api/colors/:id`
- `PATCH /api/colors/:id/activate`
- `PATCH /api/colors/:id/deactivate`
- `DELETE /api/colors/:id` (blocks deletion if referenced in historical orders)

### Customers
- `GET /api/customers`
- `GET /api/customers/:id`
- `GET /api/customers/:id/orders`
- `POST /api/customers`
- `PATCH /api/customers/:id`

### Orders & Production
- `GET /api/orders`
- `GET /api/orders/:id`
- `GET /api/orders/:id/history`
- `PATCH /api/orders/:id/status`
- `PATCH /api/orders/:id/production-status`
- `PATCH /api/orders/:id/due-date`
- `PATCH /api/orders/:id/adjustment`
- `PATCH /api/orders/:id/notes`

### Billing, Payments & TallyPrime
- `GET /api/billing/invoices`
- `GET /api/billing/invoices/:id`
- `GET /api/billing/invoices/order/:orderId`
- `POST /api/billing/invoices/:id/payments`
- `GET /api/billing/tally/status`
- `GET /api/billing/tally/xml/:orderId`
- `POST /api/billing/tally/sync/:orderId`

### Supabase Storage (Images & Masks)
- `POST /api/storage/designs/:designId/image` (`multipart/form-data`, field `image`)
- `POST /api/storage/designs/:designId/masks` (`multipart/form-data`, fields `fabric_mask`, `embroidery_mask`)
- `DELETE /api/storage/designs/:designId/unused`

## Standard Response & Error Format

Success:
```json
{ "success": true, "message": "...", "data": {} }
```
Error:
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

## Scripts & Testing

```bash
npm run dev        # Start development server
npm run typecheck  # TypeScript compiler check
npm test           # Run Vitest unit & integration tests
npm run build      # Compile TypeScript to dist/
```
