# RationNet — Smart Ration Distribution Platform

A full-stack MERN application to digitise the government ration process, prevent hoarding, and ensure equitable food distribution.

---

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 18 + Vite, React Router v6    |
| Styling   | Plain CSS with CSS custom properties|
| Charts    | Recharts                            |
| Backend   | Node.js + Express 4                 |
| Database  | MongoDB + Mongoose 8                |
| Auth      | JWT (jsonwebtoken + bcryptjs)       |
| Toasts    | react-hot-toast                     |

---

## Project Structure

```
ration-platform/
├── backend/
│   ├── config/        db.js
│   ├── controllers/   auth, booking, inventory, user
│   ├── middleware/    authMiddleware.js
│   ├── models/        User, Slot, Inventory
│   ├── routes/        auth, booking, inventory, user
│   ├── utils/         AppError, catchAsync
│   └── server.js
└── frontend/
    └── src/
        ├── components/common/   Sidebar, AppLayout, ProtectedRoute
        ├── context/             AuthContext
        ├── pages/
        │   ├── auth/            Login, Register
        │   ├── beneficiary/     Dashboard, MyOrders, Profile
        │   └── admin/           Dashboard, Bookings, Inventory, Users
        ├── services/            api.js (axios)
        └── utils/               helpers.js
```

---

## Quick Start

### Prerequisites
- Node.js ≥ 18
- MongoDB running locally **with replica set** (required for transactions)
  ```bash
  mongod --replSet rs0
  # In mongo shell: rs.initiate()
  ```
  Or use **MongoDB Atlas** (transactions enabled by default).

### 1. Backend

```bash
cd backend
cp .env.example .env          # Fill in your MONGO_URI and JWT_SECRET
npm install
npm run dev                   # Runs on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                   # Runs on http://localhost:5173
```

The Vite dev server proxies `/api/*` to `localhost:5000` automatically.

---

## Environment Variables (`backend/.env`)

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/ration_platform
JWT_SECRET=change_this_to_something_long_and_random
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

---

## Key Design Decisions

### One-per-month enforcement (belt-and-suspenders)
1. **App-level check** — `Slot.findOne({ userId, month, year })` fast-fails with a friendly 409.
2. **DB-level index** — `{ userId: 1, month: 1, year: 1 }` unique index catches any race condition and returns error code `11000`.
3. **Atomic transaction** — `Slot.create` + `Inventory.$inc` run in a single MongoDB session so inventory can never go out of sync.

### Status transition guard
Slots move through a strict state machine: `Pending → Ready → Picked Up` (or `→ Cancelled`). Terminal states (`Picked Up`, `Cancelled`) reject any further updates at the API level.

### Role-based access
Three roles — `beneficiary`, `officer`, `admin`. The `protect` middleware validates the JWT; `restrictTo(...roles)` guards individual routes.

---

## API Reference

| Method | Endpoint                      | Role              | Description              |
|--------|-------------------------------|-------------------|--------------------------|
| POST   | /api/auth/register            | Public            | Register new user        |
| POST   | /api/auth/login               | Public            | Login, receive JWT       |
| GET    | /api/auth/me                  | Any               | Get current user         |
| POST   | /api/bookings                 | beneficiary       | Book slot for this month |
| GET    | /api/bookings/mine            | beneficiary       | My booking history       |
| GET    | /api/bookings                 | officer/admin     | All bookings (filterable)|
| GET    | /api/bookings/stats           | officer/admin     | Monthly stats            |
| PATCH  | /api/bookings/:id/status      | officer/admin     | Update slot status       |
| GET    | /api/inventory/current        | Any (auth)        | Current month inventory  |
| GET    | /api/inventory                | officer/admin     | All inventory            |
| POST   | /api/inventory                | officer/admin     | Create inventory entry   |
| PATCH  | /api/inventory/:id            | officer/admin     | Update inventory         |
| DELETE | /api/inventory/:id            | admin             | Delete inventory         |
| GET    | /api/users                    | officer/admin     | All users                |
| PATCH  | /api/users/me                 | Any (auth)        | Update own profile       |
| PATCH  | /api/users/:id/status         | admin             | Toggle user active state |
