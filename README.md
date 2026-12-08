# SwiftParcel — Courier Booking & Tracking System

**ITUE301 External Practical — Set A**  
**Student:** Krisha Shah | **Roll Number:** 24AIML061 | **Batch:** C  
**Repository:** https://github.com/krisha712/itue301-External-24AIML061-C-SET-A

---

## Project Overview & Features

SwiftParcel is a full-stack courier booking, hub management, and parcel tracking platform built with React, Vite, Express.js, and MongoDB.

- **Role-Based JWT Authentication:** Customer registration (`role` forced to `customer`), bcrypt password hashing, 1-hour JWT tokens (`id`, `role`), `authGuard` (`401`), and `authorize` (`403`).
- **Parcel Booking & Server-Side Pricing:** Controlled React booking form with real-time fare preview and authoritative server-side charge calculation `round((50 + 20 × weightKg) × (express ? 1.5 : 1))`.
- **My Parcels Dashboard:** Client-side status filtering (`all`, `booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`), colour-coded status badges, `EXPRESS` priority tags, and owner-only cancellation updating local state without full list refetch.
- **Lazy-Loaded Agent Operations Console:** Code-split `AgentPanel` (`React.lazy` + `Suspense`) restricted to `agent` role for toggling hub operational availability and advancing parcel statuses strictly forward (`booked → in-transit → out-for-delivery → delivered`).
- **In-Memory Caching & Event-Driven Notifications:** `node-cache` (60s TTL) on `GET /api/v1/hubs` with automatic `hubs:all` invalidation and non-blocking `ParcelEventEmitter` SMS notification simulation.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, React Router v6, React Context API, CSS3 |
| **Backend** | Node.js, Express.js, JSON Web Token (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `EventEmitter` |
| **Database** | MongoDB, Mongoose ODM |

---

## Project Structure

```text
awdf_external/
├── backend/
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/{authGuard,authorize,errorHandler,requestLogger,validateParcel}.js
│   ├── models/{Customer,Hub,Parcel}.js
│   ├── routes/{authRoutes,hubRoutes,parcelRoutes}.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/{NavBar,ParcelCard,ProtectedRoute}.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/{AgentPanel,BookParcelPage,LoginPage,MyParcelsPage}.jsx
│   │   ├── utils/api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── 24AIML061_SetA_Report.pdf
└── README.md
```

---

## Environment Configuration

Copy `.env.example` to `.env` in both `backend/` and `frontend/` (never commit `.env` files):

### `backend/.env.example`
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=change_this_to_a_secure_random_secret
JWT_EXPIRES_IN=1h
CLIENT_URL=http://localhost:5173
```

### `frontend/.env.example`
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## MongoDB Setup, Seeding & Running Locally

### 1. Start MongoDB & Install Dependencies
Ensure MongoDB is running locally on `127.0.0.1:27017`.

```bash
# Backend
cd backend
npm install
cp .env.example .env

# Frontend
cd ../frontend
npm install
cp .env.example .env
```

### 2. Seed Database
Seeds 4 regional hubs (including 1 non-operational maintenance hub), 1 customer, 1 agent, and 3 sample parcels:

```bash
cd backend
npm run seed
```

**Seeded Credentials:**
- **Customer:** `krisha@swiftparcel.in` / `Password@123`
- **Agent:** `agent@swiftparcel.in` / `Agent@123`

### 3. Run Servers
```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm start

# Terminal 2 — Frontend Dev (http://localhost:5173)
cd frontend
npm run dev

# Or Production Preview (to test lazy-loaded AgentPanel chunk)
cd frontend
npm run build
npm run preview -- --port 5173
```

---

## REST API Documentation (`/api/v1`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Registers a new user (always enforces `customer` role); returns `201` + JWT (`1h`) or `409` on duplicate email |
| `POST` | `/api/v1/auth/login` | Public | Authenticates email & bcrypt password; returns `200` + JWT (`id`, `role`) or `401` |
| `GET` | `/api/v1/hubs` | Public | Lists all hubs sorted by city & name; sets `X-Cache: MISS` or `HIT` (`node-cache`, 60s TTL) |
| `PATCH` | `/api/v1/hubs/:id` | Agent/Admin | Updates hub operational status/details and invalidates `hubs:all` cache |
| `POST` | `/api/v1/parcels` | Authenticated | Validates input (`validateParcel`), verifies operational hub, computes charge on server, emits `parcel-booked`, returns `201` |
| `GET` | `/api/v1/parcels/my` | Authenticated | Returns logged-in customer's parcels sorted newest first, populating `originHubId` (`name`, `city` only) |
| `GET` | `/api/v1/parcels` | Agent/Admin | Lists all parcels for dispatch queue management |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Verifies ownership (`403` otherwise) and cancels `booked` parcels (`400` for other statuses) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent/Admin | Enforces single-step forward transitions (`booked → in-transit → out-for-delivery → delivered`); rejects skips/rollbacks with `400` |

### Richardson Maturity Model (RMM)
SwiftParcel implements **Level 2** of the Richardson Maturity Model: resources are modeled with clear, noun-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels`) and manipulated using appropriate HTTP methods (`GET`, `POST`, `PATCH`). Every endpoint returns precise HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`) to communicate outcomes cleanly without Level 3 HATEOAS hypermedia controls.

---

## Frontend Bundle-Size Comparison (Lazy Loading)

Measured directly using `vite build` (`vite v6.4.6`):

| Build Variant | Main JS Bundle | Gzip Size | `AgentPanel` Chunk | CSS Bundle |
| :--- | :--- | :--- | :--- | :--- |
| **Before Lazy Loading** (eager import) | `index-DY3rw8_O.js`: **189.90 kB** | **60.60 kB** | Not split (`0 kB`) | `11.57 kB` (`2.99 kB` gzip) |
| **After Lazy Loading** (`React.lazy` + `Suspense`) | `index-D5fa-KyB.js`: **186.43 kB** | **60.20 kB** | `AgentPanel-VncMWH4d.js`: **4.77 kB** (`1.65 kB` gzip) | `11.57 kB` (`2.99 kB` gzip) |

Code-splitting `AgentPanel` removes **3.47 kB** raw (**0.40 kB** gzipped) from the initial customer bundle so customer sessions never download agent-only dispatch tools until `/agent` is opened.

---

## Caching Performance (`GET /api/v1/hubs`)

Measured across 3 cache-invalidation cycles (`PATCH /api/v1/hubs/:id` followed by `MISS` then `HIT`):

| Trial | `X-Cache: MISS` (MongoDB Query) | `X-Cache: HIT` (`node-cache` Memory) |
| :--- | :--- | :--- |
| Request 1 | `8.16 ms` | `3.46 ms` |
| Request 2 | `7.90 ms` | `3.76 ms` |
| Request 3 | `4.22 ms` | `1.93 ms` |
| **Average** | **`6.76 ms`** | **`3.05 ms`** |

**Why HIT is faster than MISS:** On a cache `MISS`, Express must send a query over TCP to MongoDB, scan/sort the `hubs` collection, and hydrate JS objects before serializing the JSON response. On a cache `HIT`, `node-cache` returns the already-fetched array directly from Node.js process RAM, eliminating database I/O and reducing average response latency by **54.9% (~2.2× faster)**.

---

## Horizontal Scaling Analysis

If three SwiftParcel backend instances run behind a load balancer using separate in-memory `node-cache` and `EventEmitter` instances, two consistency issues arise: invalidating `hubs:all` on Instance A leaves stale hub data cached on Instances B and C until TTL expiry, and a `parcel-booked` event emitted on Instance A cannot be observed by listeners on Instances B/C (and is lost if Instance A restarts during the 2-second SMS delay). To support horizontal scaling, replace `node-cache` with a centralized **Redis** cache (shared invalidation across all instances) and replace `EventEmitter` with a durable message broker (**RabbitMQ**, **Apache Kafka**, or **Redis Streams/BullMQ**). Designing backend API nodes to be **stateless**—holding no session, cache, or event-queue state in local RAM—allows the load balancer to route requests to any instance interchangeably.

