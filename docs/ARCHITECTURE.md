# Project Architecture - Warehouse Dashboard

## Overview

Real-time warehouse operations dashboard. Two independent projects:

| Project | Stack | Port |
|---------|-------|------|
| **Backend** | NestJS + MongoDB + Socket.io | 3000 |
| **Frontend** | Next.js 16 + React 19 + Tailwind | 3001 |

---

## Backend (warehouse-dashboard-backend)

### Modular structure

```
src/
├── auth/         → JWT, login, guards (JwtAuthGuard, RolesGuard)
├── users/        → Demo users (admin/viewer)
├── orders/       → Orders CRUD + WebSocket emission
├── shipments/    → Shipments CRUD + WebSocket emission
├── metrics/      → Aggregated KPIs (totalOrdersToday, totalUnits, etc.)
├── websockets/   → Socket.io Gateway
├── database/     → Mongoose schemas, mappers
├── data/         → Seed and import from store.json
├── config/       → Configuration (port, CORS, JWT, MongoDB)
└── common/       → Global HttpExceptionFilter
```

### Key decisions

- **NestJS**: Dependency injection, modules per entity, testability
- **MongoDB + Mongoose**: Real persistence, scalable
- **Socket.io**: Real-time push; emits events after each create/update/delete
- **JWT + roles**: `viewer` (GET only), `admin` (full CRUD)
- **Optimistic locking**: `updatedAt` on updates; 409 if version is stale
- **Global ValidationPipe**: DTOs with class-validator; whitelist and forbidNonWhitelisted

### API

| Method | Route | Description |
|--------|-------|-------------|
| POST | /auth/login | Login (public) → access_token |
| GET | /orders | List orders |
| GET | /orders/:id | Single order |
| POST | /orders | Create (admin) |
| PUT | /orders/:id | Update (admin) |
| DELETE | /orders/:id | Delete (admin) |
| GET | /shipments | List shipments |
| GET | /shipments/:id | Single shipment |
| POST | /shipments | Create (admin) |
| PUT | /shipments/:id | Update (admin) |
| DELETE | /shipments/:id | Delete (admin) |
| GET | /metrics | KPIs |

### WebSocket

- **Connection**: JWT token in `auth.token`
- **Events**: `orderCreated`, `orderUpdated`, `orderDeleted`, `shipmentCreated`, `shipmentUpdated`, `shipmentDeleted`

### Order model (Kanban columns)

| Field | Type | Description |
|-------|------|-------------|
| `auditPassRate` | number (0–100) | Pre-Ship Audit: % of items passed |
| `slotUsagePercent` | number (0–100) | Put Away: % of slot/capacity used |
| `palletsInProgress` | number (≥0) | Put Away: pallets being put away |
| `availableLocations` | number (≥0) | Put Away: available slot locations |

---

## Frontend (warehouse-dashboard-frontend)

### Structure

```
src/
├── app/              → Routes (/, /login, /admin)
├── features/
│   ├── dashboard/    → Kanban, KPIs, ConnectionIndicator
│   └── admin/        → CRUD forms and tables
├── shared/
│   ├── api/          → Axios client, endpoints
│   ├── context/      → RealtimeProvider, socket
│   └── components/   → AuthGuard, AuthLayout
└── components/ui/    → shadcn
```

### Data flow

1. **AuthGuard** → validates token; redirects to /login if missing
2. **RealtimeProvider** → initial fetch + Socket.io; updates state in real time
3. **Fallback**: if socket disconnects for >30s, polling every 30s

### Proxy

`next.config.ts` rewrites `/api/*` and `/socket.io/*` to the backend. Avoids CORS during development.

---

## Communication

```
Frontend                    Backend
    |                          |
    |  POST /auth/login         |
    |  ----------------------->|  → JWT
    |                          |
    |  GET /orders (Bearer)     |
    |  ----------------------->|  → orders[]
    |                          |
    |  Socket.io (auth.token)   |
    |  <======================>|  → orderCreated, etc.
```

---

## Infrastructure

- **MongoDB**: Docker Compose, port 27017
- **Seed**: If DB is empty, imports `data/store.json` or creates mock data
