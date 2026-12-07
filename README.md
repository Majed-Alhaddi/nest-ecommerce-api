<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&height=230&color=0:E0234E,100:6b0f2a&text=E-Commerce%20API&fontColor=ffffff&fontSize=54&fontAlignY=40&desc=A%20modular%20backend%20built%20with%20NestJS&descAlignY=62&descSize=18" alt="E-Commerce API banner" width="100%" />

<img src="https://nestjs.com/img/logo-small.svg" alt="NestJS" width="72" />

<br /><br />

**The complete shopping journey as a modular REST API.**<br />
Authentication, catalog, cart, orders and Stripe payments.

<br />

<img src="https://skillicons.dev/icons?i=nodejs,ts,nestjs,postgres,prisma,swagger,vitest&theme=dark" alt="stack" />

<br /><br />

![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Stripe](https://img.shields.io/badge/Payments-Stripe-635BFF?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)

[Overview](#overview) &nbsp;|&nbsp; [Features](#features) &nbsp;|&nbsp; [Quick start](#quick-start) &nbsp;|&nbsp; [API](#api-reference) &nbsp;|&nbsp; [Structure](#project-structure) &nbsp;|&nbsp; [Roadmap](#roadmap)

</div>

<br />

## Overview

Customers browse products, fill a cart, place orders and pay. Administrators manage the catalog, users and orders. Each step lives in its own module, so the codebase stays easy to follow and extend.

```mermaid
flowchart LR
    A([Customer]) --> B[Auth]
    B --> C[Products]
    C --> D[Cart]
    D --> E[Order]
    E --> F[Stripe]
    F --> G{Paid?}
    G -->|Yes| H[Order processing]
    G -->|No| I[Payment pending]
```

<br />

## Features

<table>
<tr>
<td width="33%" valign="top">

**Auth and users**
- JWT access and refresh tokens
- bcrypt password hashing
- Role-based access
- Profile and password management

</td>
<td width="33%" valign="top">

**Catalog**
- Product and category CRUD
- Search, filters, pagination
- SKU uniqueness
- Inventory management

</td>
<td width="33%" valign="top">

**Cart**
- Stock availability checks
- Automatic quantity merging
- Guest cart merge
- Per-user active cart

</td>
</tr>
<tr>
<td width="33%" valign="top">

**Orders**
- Transactional checkout
- Order history and details
- Admin order management
- Cancel with stock restore

</td>
<td width="33%" valign="top">

**Payments**
- Stripe Payment Intents
- Ownership and amount checks
- Server-side confirmation
- Status tracking

</td>
<td width="33%" valign="top">

**Platform**
- Global request validation
- Rate limiting
- Configurable CORS
- Swagger documentation

</td>
</tr>
</table>

<br />

## Quick start

**Requirements:** Node.js, npm, PostgreSQL, and a Stripe test key.

```bash
git clone https://github.com/Majed-Alhaddi/nest-ecommerce-api.git
cd nest-ecommerce-api
npm install
```

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/DATABASE_NAME"

JWT_SECRET="your-access-token-secret"
JWT_REFRESH_SECRET="your-refresh-token-secret"
JWT_EXPIRES_IN=900

STRIPE_SECRET_KEY="sk_test_your_key"

PORT=3000
ALLOWED_ORIGINS="http://localhost:3000"
NODE_ENV=development
```

Prepare the database, then start the server:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts

npm run dev
```

| | URL |
|---|---|
| API root | `http://localhost:3000/api/v1` |
| Swagger docs | `http://localhost:3000/api/docs` |

<br />

## API reference

Every route below is served under the global prefix `/api/v1`, shown in full so you can copy it as is.
Access levels: **Public** needs nothing, **JWT** needs an access token, **Admin** needs an access token with the `ADMIN` role.

### Root

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/v1` | Public | Health check, returns `Hello World!` |

### Auth

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Create an account and receive tokens |
| POST | `/api/v1/auth/login` | Public | Log in and receive tokens |
| POST | `/api/v1/auth/refresh` | Refresh token | Issue a new token pair |
| POST | `/api/v1/auth/logout` | JWT | Revoke the refresh token |

### Users

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/v1/users/me` | JWT | Current user profile |
| PATCH | `/api/v1/users/me` | JWT | Update profile |
| PATCH | `/api/v1/users/me/password` | JWT | Change password |
| DELETE | `/api/v1/users/me` | JWT | Delete own account |
| GET | `/api/v1/users` | Admin | List all users |
| GET | `/api/v1/users/:id` | Admin | Get a user by ID |
| DELETE | `/api/v1/users/:id` | Admin | Delete a user |

### Categories

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/v1/categories` | Public | List with `isActive`, `search`, `page`, `limit` |
| GET | `/api/v1/categories/:id` | Public | Get by ID |
| GET | `/api/v1/categories/slug/:slug` | Public | Get by slug |
| POST | `/api/v1/categories` | Admin | Create a category |
| PATCH | `/api/v1/categories/:id` | Admin | Update a category |
| DELETE | `/api/v1/categories/:id` | Admin | Delete, blocked if it has products |

### Products

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/v1/products` | Public | List with `category`, `isActive`, `search`, `page`, `limit` |
| GET | `/api/v1/products/:id` | Public | Get by ID |
| POST | `/api/v1/products` | Admin | Create a product |
| PATCH | `/api/v1/products/:id` | Admin | Update a product |
| PATCH | `/api/v1/products/:id/stock` | Admin | Increase or decrease stock |
| DELETE | `/api/v1/products/:id` | Admin | Delete, blocked if linked to orders |

### Cart

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/v1/cart` | JWT | Get or create the active cart |
| POST | `/api/v1/cart/items` | JWT | Add an item |
| PATCH | `/api/v1/cart/items/:id` | JWT | Update item quantity |
| DELETE | `/api/v1/cart/items/:id` | JWT | Remove an item |
| DELETE | `/api/v1/cart` | JWT | Clear the cart |
| POST | `/api/v1/cart/merge` | JWT | Merge a guest cart into the user cart |

### Orders

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/v1/orders` | JWT | Create an order from items and shipping address |
| GET | `/api/v1/orders` | JWT | List own orders with filters and pagination |
| GET | `/api/v1/orders/:id` | JWT | Get one of your orders |
| PATCH | `/api/v1/orders/:id` | JWT | Update one of your orders |
| DELETE | `/api/v1/orders/:id` | JWT | Cancel, only while `PENDING` |
| GET | `/api/v1/orders/admin/all` | Admin | List all orders |
| GET | `/api/v1/orders/admin/:id` | Admin | Get any order |
| PATCH | `/api/v1/orders/admin/:id` | Admin | Update any order |
| DELETE | `/api/v1/orders/admin/:id` | Admin | Cancel any order |

### Payments

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/v1/payments/create-intent` | JWT | Create a Stripe PaymentIntent and a pending payment |
| POST | `/api/v1/payments/confirm` | JWT | Verify with Stripe and complete the payment |
| GET | `/api/v1/payments` | JWT | List own payments |
| GET | `/api/v1/payments/:id` | JWT | Get a payment by ID |
| GET | `/api/v1/payments/order/:orderId` | JWT | Get the payment of an order |

### Documentation

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/docs` | Public | Swagger UI. This one sits outside the `/api/v1` prefix |

<br />

## Payment flow

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant A as API
    participant S as Stripe

    C->>A: POST /api/v1/orders
    C->>A: POST /api/v1/payments/create-intent
    A->>S: Create PaymentIntent
    A-->>C: Payment saved as PENDING
    C->>S: Complete payment
    C->>A: POST /api/v1/payments/confirm
    A->>S: Verify PaymentIntent
    A-->>C: Payment COMPLETED, order PROCESSING
```

<br />

## Project structure

```text
nest-ecommerce-api/
├─ prisma/
│  ├─ schema.prisma                  Data models and enums
│  └─ migrations/
│     ├─ migration_lock.toml
│     └─ 20261205021236_init/
│        └─ migration.sql            Initial tables and relations
│
├─ src/
│  ├─ main.ts                        Entry point: prefix, validation, CORS, Swagger
│  ├─ app.module.ts                  Root module, global throttler
│  ├─ app.controller.ts              GET /api/v1
│  ├─ app.controller.spec.ts
│  ├─ app.service.ts
│  │
│  ├─ common/
│  │  ├─ decrators/                  Roles, current-user and throttle decorators
│  │  ├─ guards/                     JWT and roles guards
│  │  └─ interfaces/                 RequestWithUser
│  │
│  ├─ prisma/
│  │  ├─ prisma.module.ts            Global module
│  │  ├─ prisma.service.ts           Database connection
│  │  └─ prisma.service.spec.ts
│  │
│  └─ modules/                       Each module: *.module.ts, *.controller.ts,
│     │                              *.service.ts, *.spec.ts and a dto/ folder
│     ├─ auth/                       Register, login, refresh, logout, JWT strategies
│     ├─ users/                      Profile and user administration
│     ├─ category/                   Category CRUD
│     ├─ prodcuts/                   Product CRUD and stock
│     ├─ carts/                      Cart and guest merge
│     ├─ orders/                     Orders and admin views
│     └─ payments/                   Stripe integration
│
├─ test/
│  └─ app.e2e-spec.ts                End-to-end test
│
├─ package.json
├─ package-lock.json
├─ nest-cli.json
├─ tsconfig.json
├─ tsconfig.build.json
├─ prisma7.config.ts                 Prisma schema, migrations path, database URL
├─ vitest.config.ts                  Unit test config
├─ vitest.config.e2e.ts              End-to-end test config
├─ eslint.config.mjs
├─ .oxlintrc.json
├─ .prettierrc
└─ .gitignore
```

**Data models:** `User`, `Category`, `Product`, `Cart`, `CartItem`, `Order`, `OrderItem`, `Payment`.

<br />

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server with watch mode |
| `npm run build` | Compile the project |
| `npm run start:prod` | Run the compiled build |
| `npm run test` | Unit tests |
| `npm run test:e2e` | End-to-end tests |
| `npm run test:cov` | Coverage report |
| `npm run lint` | Oxlint |
| `npm run format` | Prettier |

<br />

## Roadmap

- [ ] Stripe webhooks for payment confirmation
- [ ] Server-side price validation when creating orders
- [ ] Email notifications
- [ ] Product image storage
- [ ] Deployment pipeline
- [ ] Wider test coverage

<br />

<div align="center">

[Repository](https://github.com/Majed-Alhaddi/nest-ecommerce-api) &nbsp;|&nbsp; Released under the [MIT License](LICENSE)

<br />

<img src="https://capsule-render.vercel.app/api?type=waving&section=footer&height=100&color=0:E0234E,100:6b0f2a" alt="" width="100%" />

</div>