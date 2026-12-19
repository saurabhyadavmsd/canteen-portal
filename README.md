# Canteen Portal

A two-sided campus food ordering web application that connects **consumers** (students and staff) with **vendors** across multiple canteens. Built with **React, Node.js, Express.js and MongoDB**, and packaged with **Docker**.

## Screenshots

| Canteens | Menu |
|---|---|
| ![Canteen list](docs/canteens.png) | ![Menu](docs/menu.png) |
| **Cart** | **Vendor order board** |
| ![Cart](docs/cart.png) | ![Vendor dashboard](docs/vendor-orders.png) |


## Features

**Consumers**
- Browse and search all campus canteens, with open/closed status and hours
- View a canteen's menu by category, with a veg-only filter
- Cart for one canteen at a time, with quantities and an order note
- Place orders (pay at pickup) and follow their status: placed → accepted → preparing → ready → completed
- Cancel an order until the vendor accepts it

**Vendors**
- Register with their canteen and manage its details and open/closed status
- Add, edit, mark sold out and delete menu items
- Order board: accept or reject new orders and move them through preparation to completion
- Count of active orders and revenue from completed orders

**Security and correctness**
- Passwords hashed with bcrypt; JWT authentication; role checks on every vendor and consumer action
- Order totals are computed on the server from database prices, never taken from the client
- Order status changes follow a fixed set of allowed transitions

## Architecture

```
React (Vite) ──/api──► Express REST API ──► MongoDB (Mongoose)
   client/                server/
```

| Path | Purpose |
|---|---|
| `server/src/models/index.js` | Mongoose models: User, Canteen, MenuItem, Order |
| `server/src/routes/auth.js` | Register, log in, current user |
| `server/src/routes/canteens.js` | Public browsing; vendor canteen and menu management |
| `server/src/routes/orders.js` | Placing, listing, cancelling orders; vendor status updates |
| `server/src/seed.js` | Demo data |
| `client/src/pages/` | Canteen list, menu, cart, my orders, vendor dashboard, login/register |

### API

| Method | Endpoint | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Anyone |
| GET | `/api/auth/me` | Logged in |
| GET | `/api/canteens?search=`, `/api/canteens/:id/menu?veg=true` | Anyone |
| PATCH | `/api/canteens/mine` | Vendor |
| POST / PATCH / DELETE | `/api/canteens/mine/menu[/:itemId]` | Vendor |
| POST | `/api/orders` | Consumer |
| GET | `/api/orders/mine?status=` | Consumer (own) / Vendor (their canteen) |
| PATCH | `/api/orders/:id/status` | Vendor |
| POST | `/api/orders/:id/cancel` | Consumer |

## Run with Docker

```bash
docker compose up --build
docker compose exec server node src/seed.js   # optional demo data
```

Open http://localhost:8080. Demo logins (password `password123`): `student@demo.com`, `juice@demo.com`, `mess@demo.com`.

## Run locally

Needs Node.js 18+ and MongoDB running on `localhost:27017`.

```bash
cd server && cp .env.example .env && npm install && npm run seed && npm run dev
cd client && npm install && npm run dev        # http://localhost:5173
```

## Tests

```bash
cd server && npm test
```

API tests use Jest, Supertest and an in-memory MongoDB (`mongodb-memory-server`, which downloads a MongoDB binary on its first run).
