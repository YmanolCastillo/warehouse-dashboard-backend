# Warehouse Dashboard - Backend

Real-time warehouse operations dashboard. NestJS API

---

## How to run the project

### 1. MongoDB

```bash
docker-compose up -d
```

### 2. Backend

```bash
yarn install
yarn run start:dev
```

→ http://localhost:3000

### 3. Frontend (sibling repository)

```bash
cd ../warehouse-dashboard-frontend
yarn install
yarn run dev
```

→ http://localhost:3001

**Demo credentials:** `admin` / `admin123` | `viewer` / `viewer123`

### 4. Fill MongoDB with data

```bash
yarn db:seed
```

Clears orders and shipments, then inserts fresh seed data (or imports from `data/store.json` if present). Users are preserved.

---

## Project scope coverage

| Requirement                     | Status | Notes                                                         |
| ------------------------------- | ------ | ------------------------------------------------------------- |
| **1. Dashboard (read-only)**    |        |                                                               |
| A. High-level KPIs (top bar)    | ✅     | Total orders today, units, pallets, % on-time                 |
| B. Operational columns (Kanban) |        |                                                               |
| 1. Receiving                    | ✅     | Shipments (carrier, pallets, dock, status)                    |
| 2. Put Away                     | ✅     | Pallets pending, in progress, available locations, capacity % |
| 3. Picking                      | ✅     | Orders, assigned picker, priority score                       |
| 4. Pre-Ship Audit               | ✅     | Orders, pass % (`auditPassRate`)                              |
| 5. Outbound                     | ✅     | Orders + shipments, at-risk highlight                         |
| **2. Order & shipment models**  | ✅     | All required fields                                           |
| **3. Real-time updates**        | ✅     | WebSocket (Socket.io)                                         |
| **4. Admin / control**          | ✅     | Admin page, CRUD forms, API, responsive                       |
| **5. Prioritization**           | ✅     | At-risk (ETA), aging, priority score                          |

---

## Architecture decisions

- **NestJS** – Modular structure, dependency injection, testability.
- **MongoDB + Mongoose** – Real persistence, scalable.
- **Socket.io** – Push updates on create/update/delete; no polling.
- **JWT + roles** – `viewer` (read-only), `admin` (full CRUD).
- **Optimistic locking** – `updatedAt` for conflict detection; 409 on stale update.
- **ValidationPipe** – DTOs with class-validator; whitelist and forbid non-whitelisted.
- **CORS** – Explicit origins via `CORS_ORIGIN`.
- **Next.js rewrites** – `/api/*` and `/socket.io/*` proxied to backend in development.
- **Polling fallback** – If WebSocket disconnects >5s, fetch every 30s.

---

## What I’d improve with more time

- **Tests** – CI/CD and e2e coverage.
- **Health endpoint** – `/health` for monitoring.
- **Rate limiting** – API protection.
- **Drag-and-drop Kanban** – Move cards between columns (e.g. @hello-pangea/dnd).
- **Shipment statuses** – Add Ready/Loading/Delayed for outbound.

---

For API details and module layout, see [ARCHITECTURE.md](./ARCHITECTURE.md).
