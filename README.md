# Local Farmer Market

Local Farmer Market is a marketplace that connects buyers with local farmers. Buyers can discover products, manage delivery addresses, place orders, and leave product or shop reviews. Farmers can request a shop profile, manage products after approval, and process incoming orders. Administrators review farmer applications and manage marketplace categories and orders.

## Table of Contents

- [Features and current limitations](#features-and-current-limitations)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Prerequisites and setup](#prerequisites-and-setup)
- [Environment variables](#environment-variables)
- [Database and Prisma](#database-and-prisma)
- [Authentication and authorization](#authentication-and-authorization)
- [API reference](#api-reference)
- [Testing and build](#testing-and-build)

## Features and current limitations

| Area              | Current implementation                                                                                                                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication    | Custom registration and login. Registration creates a Buyer account; approved Farmers and Admins use role-protected routes.                                                                                                                          |
| Farmer shops      | A Buyer or Farmer can request a shop profile. New profiles are `PENDING`; an Admin must approve the profile before its owner can manage products. Public storefronts show approved shops.                                                            |
| Products          | Farmers can create and edit their products. Products can be archived as `INACTIVE`, restored by changing the status to `ACTIVE`, or permanently deleted when no cart, order, or review references need to be preserved.                              |
| Product images    | JPEG, PNG, and WEBP uploads are checked by MIME type and file signature, limited to 5 MB per file, and stored as PostgreSQL `BYTEA` in `ProductImage`. There is no Supabase Storage bucket or binary data in normal product-list responses.          |
| Cart and checkout | Cart state is held in Zustand and persisted in browser `localStorage` separately for each signed-in user; it is not stored on the server. Checkout creates a separate Order for each shop in a database transaction and reserves stock.              |
| Shipping          | The server calculates **฿10 per shop/order** and ignores a client-supplied shipping fee. Cart shows an estimate based on the number of distinct shops.                                                                                               |
| Payments          | Cash on delivery (`COD`) is available as an order method. `ONLINE` can be recorded, but no payment gateway, webhook, or settlement is implemented; its Payment remains `PENDING`. Do not treat an order as paid without a real payment confirmation. |
| Orders            | Buyer order history and Farmer incoming orders are separate views. Farmers can advance orders through `SHIPPED`; only the owning Buyer can confirm delivery. Admins have global order management endpoints. |
| Addresses         | Buyers can create, edit, delete, and mark an address as default. Thai address fields are entered manually.                                                                                                                                           |
| Reviews           | Product reviews are public and limited to one per Buyer/product. Shop reviews are public, require a delivered order owned by the Buyer, and are limited to one per order. Storefronts show rating summaries and reviews.                             |
| Admin             | The dashboard displays live counts. Admins can approve farmer shops, manage categories, and inspect global orders.                                                                                                                                   |

Product hard delete is deliberately restricted: the API rejects deletion if the product has OrderItems, product reviews, or CartItems. When deletion is allowed, product images and the product are removed in a transaction. Archive preserves the product and its images.

The project has no Cart API, no server-side cart synchronization, no payment gateway, and no user-management API (`/api/users/*` currently returns `501`). There is no separate frontend Order Detail route; order information is shown in the order views, while the API provides an order detail endpoint.

## Technology stack

| Area                 | Technologies                                                     |
| -------------------- | ---------------------------------------------------------------- |
| Frontend             | React 19, TypeScript 5.9, Vite 7, React Router 7, Tailwind CSS 4 |
| Client state         | Zustand                                                          |
| API data and caching | TanStack Query and Axios                                         |
| UI utilities         | Lucide React                                                     |
| Backend              | Node.js, TypeScript, Express 5, Zod                              |
| Database             | PostgreSQL (the project can use Supabase PostgreSQL)             |
| ORM                  | Prisma ORM 7.10.1 with `@prisma/adapter-pg`                      |
| Authentication       | Bearer JWT via `jose`; passwords hashed with Argon2id            |
| Image upload         | Multer memory storage; PostgreSQL `BYTEA` image data             |

## Architecture

The Vite frontend calls the Express REST API using Axios. The API is mounted at `/api`. Backend controllers handle HTTP input and responses; validators check request data; services enforce business rules and use Prisma to access PostgreSQL. Authorization uses the authenticated user, role, Farmer approval status, and record ownership checked by the backend.

Product list and detail responses include image metadata and a content URL. The separate image-content endpoint returns the binary with its MIME type. Product list APIs do not include binary or Base64 image data.

Checkout groups requested products by their owning Farmer. The backend re-reads product status, approval, price, and stock; reserves stock and creates one Order and Payment per shop in a transaction. Each Order receives the server-defined ฿10 shipping fee. The optional legacy `shippingFee` request field is ignored by the calculation.

After a Farmer marks an order as `SHIPPED`, the Buyer who owns it confirms receipt from My Orders. The API atomically changes the status to `DELIVERED` and records `deliveredAt`; other users, repeated confirmations, and orders in other statuses are rejected. Shop reviews remain available only for the Buyer’s own delivered orders.

## Project structure

```text
backend/
  prisma/
    migrations/          Versioned Prisma migrations
    schema.prisma         Database models and relations
    seed.ts               Seed categories and 47 products for existing approved Farmer profiles
  src/
    config/               Database and authentication configuration
    controllers/          HTTP handlers
    middlewares/          Authentication, authorization, upload, validation, and errors
    routes/               REST API route registration
    services/              Business logic and Prisma queries
    validators/            Zod request schemas
    generated/prisma/       Generated Prisma Client (do not edit manually)
    utils/                 Shared server utilities
    tests/                 Backend unit and API tests
  prisma7.config.ts       Prisma CLI configuration; migrations use DIRECT_URL
frontend/
  src/
    components/            Shared UI components
    features/               Feature services and components (auth, cart, orders, products, reviews, etc.)
    layouts/                App, marketplace, and Admin layouts
    pages/                  Route pages
    routes/                 React Router and protected routes
    stores/                 Zustand stores
    lib/                    Axios, Query Client, and shared helpers
  tests/                    Frontend unit tests
```

## Prerequisites and setup

- Node.js 22.12 or later and npm 10 or later (the repository was checked with Node 24.21.0 and npm 11.19.0).
- A PostgreSQL database reachable by the backend. For hosted PostgreSQL, use connection strings supplied by the database provider without committing them.

Install dependencies from the repository root:

```bash
npm install
```

Create local environment files from the examples. For PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

For Bash:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Set the required values described below in the local files or a secret manager. Do not commit `.env` files or paste secret values into documentation.

Before running the application against a database, validate the Prisma schema and inspect migration status. Prisma migrations can change the configured database; `migrate deploy` applies **all pending migrations** and should only be run after reviewing the pending list and SQL and obtaining the required project approval.

```bash
cd backend
npm run prisma:validate
npm run prisma:generate
npx prisma migrate status --config prisma7.config.ts
```

If deployment is approved, the migration command is:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

Do not use `prisma db push` or `prisma migrate reset` for a database whose data must be preserved.

The seed is a write operation. It expects the three configured Farmer accounts and their `APPROVED` FarmerProfiles to already exist; it does not create users or credentials. It creates missing categories, upserts products with the seed SKU prefix `LFM-DEMO-`, updates provinces for those FarmerProfiles, and preserves seeded products with order history. Review `backend/prisma/seed.ts` and the target database before running it. Do not run it against production without a deliberate review.

Start both applications from the repository root:

```bash
npm run dev
```

Or run them separately in two terminals:

```bash
npm run dev:frontend
npm run dev:backend
```

The frontend defaults to `http://localhost:5173`; the backend defaults to `http://localhost:3000`. Backend health check: `GET http://localhost:3000/api/health`.

## Environment variables

The active code reads the following variables. Values below are descriptions or placeholders only; never put real credentials in this README.

| Variable                     | Required                              | Purpose / accepted format                                                                                                                            |
| ---------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`               | Yes, backend runtime                  | PostgreSQL connection string used by PrismaPg in the API and seed script.                                                                            |
| `DIRECT_URL`                 | Yes, Prisma CLI                       | PostgreSQL connection string read by `backend/prisma7.config.ts` for migrations and Prisma seed configuration.                                       |
| `ACCESS_TOKEN_SECRET`        | Yes                                   | JWT signing secret with at least 32 UTF-8 bytes.                                                                                                     |
| `NATIONAL_ID_ENCRYPTION_KEY` | Yes for protected identity operations | Hex string of exactly 64 characters, decoding to 32 bytes for AES-256-GCM.                                                                           |
| `NATIONAL_ID_HASH_SECRET`    | Yes for protected identity operations | Text secret of at least 32 characters used with HMAC-SHA256. Keep it distinct from the encryption key.                                               |
| `FRONTEND_URL`               | Recommended                           | Comma-separated exact frontend origins allowed by CORS and trusted-origin checks, e.g. `http://localhost:5173`. Wildcard origins are rejected.       |
| `PORT`                       | No                                    | Backend HTTP port; defaults to `3000`.                                                                                                               |
| `ACCESS_TOKEN_ISSUER`        | No                                    | JWT issuer; defaults to `local-farmer-market-api`.                                                                                                   |
| `ACCESS_TOKEN_AUDIENCE`      | No                                    | JWT audience; defaults to `local-farmer-market-web`.                                                                                                 |
| `ACCESS_TOKEN_TTL_SECONDS`   | No                                    | Access-token lifetime in seconds; defaults to `3600`, with a supported range of 60–3600.                                                             |
| `VITE_API_URL`               | No                                    | Frontend API base URL; defaults to `http://localhost:3000/api`. This variable is exposed to the browser, so never put secrets in a `VITE_` variable. |
| `NODE_ENV`                   | No                                    | Controls environment-specific login rate limiting; development uses a higher limit than other environments.                                          |

`backend/.env.example` also contains legacy Supabase Storage and refresh-cookie/token placeholders. Current application code does not read those settings: product images use PostgreSQL, and the active authentication flow does not use refresh tokens or cookies. Their presence in the example file does not enable those features.

## Database and Prisma

The schema is `backend/prisma/schema.prisma`. It defines these models:

`User`, `AuthSession`, `UserRoleAssignment`, `FarmerProfile`, `Category`, `Product`, `ProductImage`, `Address`, `Cart`, `CartItem`, `Order`, `OrderItem`, `Payment`, `Review`, and `ShopReview`.

Enums: `AppRole`, `FarmerVerificationStatus`, `ProductStatus`, `OrderStatus`, `PaymentMethod`, and `PaymentStatus`.

Important relations and constraints:

- A User has role assignments and may have one FarmerProfile and one Cart; a User may also own addresses, buyer orders, and product reviews.
- A FarmerProfile owns products and incoming orders. A Product belongs to a FarmerProfile and Category and can have images, cart items, order items, product reviews, and shop reviews indirectly through Orders.
- An Order belongs to one Buyer and one Farmer, contains OrderItems and Payments, and may have one ShopReview.
- Product SKU, User email (including a functional unique index on `lower(btrim(email))`), FarmerProfile user ID, Cart user ID, `(CartItem.cartId, productId)`, `(Review.userId, productId)`, and ShopReview order ID have uniqueness constraints as defined by the schema/migrations.
- Product images store optional `Bytes` (`BYTEA`) in `ProductImage.imageData`; `mimeType` and `fileSize` hold metadata. `storagePath` remains in the schema for compatibility. No Supabase Storage bucket is required.
- Product images are limited to 5 MB per upload and must match JPEG, PNG, or WEBP file signatures.

The repository currently contains these eight migrations:

| Migration                                          | Purpose                                        |
| -------------------------------------------------- | ---------------------------------------------- |
| `20261122143754_init`                              | Initial application tables and relations       |
| `20261122153000_custom_auth_expand`                | Custom-auth fields and auth session table      |
| `20261123110000_add_farmer_province`               | Farmer shop province                           |
| `20261123130000_add_product_image_binary`          | Product image binary and metadata fields       |
| `20261123150000_add_farmer_identity_fields`        | Encrypted and hashed farmer identity fields    |
| `20261202120000_add_case_insensitive_email_unique` | Case-insensitive normalized email unique index |
| `20261203120000_add_shop_review`                   | Shop review table and order relation           |
| `20261204120000_add_order_delivered_at`             | Nullable timestamp recorded when Buyer confirms delivery |

Migration and client commands (run from `backend/`):

```bash
npm run prisma:validate
npm run prisma:generate
npx prisma migrate status --config prisma7.config.ts
```

Only after reviewing all pending migrations and SQL and receiving authorization for the target database:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

The Prisma CLI configuration reads `DIRECT_URL`; the API runtime reads `DATABASE_URL`. A deploy applies every pending migration, not just one selected migration. Never edit a migration that has already been applied. Do not use `db push` or `migrate reset` on a data-preserving environment.

## Authentication and authorization

Registration creates a Buyer account. Login issues a Bearer access JWT with a default lifetime of one hour. The frontend stores the access token in `localStorage`, restores the current user after refresh through `GET /api/auth/me`, and clears the current auth state when the token expires or is invalid. Logout clears the frontend session and user-specific query state.

The active flow does not use refresh-token rotation or HttpOnly auth cookies. Legacy `POST /api/auth/refresh` and `POST /api/auth/logout-all` endpoints return `410 Gone`; the `AuthSession` model is not used by the current flow. Roles are `BUYER`, `FARMER`, and `ADMIN`. Farmer product management and image operations require an approved profile and ownership. Admin routes require the `ADMIN` role.

When a Farmer opens a shop, the API validates the phone format and the 13-digit national ID checksum, encrypts the ID using AES-256-GCM, and stores an HMAC-SHA256 hash for duplicate detection. This is not an identity check against a government service. Shop names and national ID hashes are checked for uniqueness, and one User can have one FarmerProfile.

## API reference

All routes are prefixed with `/api`. Unless stated otherwise, protected routes require `Authorization: Bearer <access-token>` and the listed role. Ownership, approval, and order-status rules are enforced by the backend.

### Health and authentication

| Method | Endpoint               | Access         | Purpose                                           |
| ------ | ---------------------- | -------------- | ------------------------------------------------- |
| GET    | `/api/health`          | Public         | Backend health check                              |
| POST   | `/api/auth/register`   | Public         | Register a Buyer                                  |
| POST   | `/api/auth/login`      | Public         | Login and receive an access token                 |
| GET    | `/api/auth/me`         | Authenticated  | Return the current user and roles                 |
| POST   | `/api/auth/logout`     | Trusted Origin | Acknowledge logout; the frontend clears its token |
| POST   | `/api/auth/refresh`    | Legacy         | Returns `410 Gone`                                |
| POST   | `/api/auth/logout-all` | Legacy         | Returns `410 Gone`                                |

### Products, storefronts, and images

| Method | Endpoint                                    | Access                | Purpose                                                                        |
| ------ | ------------------------------------------- | --------------------- | ------------------------------------------------------------------------------ |
| GET    | `/api/products`                             | Public                | Paginated products; supports search, category, farmer, and province filters    |
| GET    | `/api/products/:id`                         | Public                | Product detail                                                                 |
| GET    | `/api/farmers/:id/store`                    | Public                | Approved storefront, public profile, product page, and shop review summary     |
| GET    | `/api/products/mine`                        | FARMER                | Products owned by the current Farmer                                           |
| POST   | `/api/products`                             | Approved FARMER       | Create a product                                                               |
| PATCH  | `/api/products/:id`                         | Approved owner FARMER | Edit product; setting status to `ACTIVE` restores an archived product          |
| PATCH  | `/api/products/:id/archive`                 | Approved owner FARMER | Archive product as `INACTIVE`                                                  |
| DELETE | `/api/products/:id`                         | Approved owner FARMER | Permanently delete only when no cart/order/review references must be preserved |
| POST   | `/api/products/:id/images`                  | Approved owner FARMER | Upload multipart JPEG, PNG, or WEBP images                                     |
| PATCH  | `/api/products/:id/images/:imageId/primary` | Approved owner FARMER | Set the primary product image                                                  |
| DELETE | `/api/products/:id/images/:imageId`         | Approved owner FARMER | Delete one product image                                                       |
| GET    | `/api/products/:id/images/:imageId/content` | Public                | Return image bytes with the correct content type                               |

### Categories, farmers, and addresses

| Method | Endpoint                         | Access               | Purpose                                                       |
| ------ | -------------------------------- | -------------------- | ------------------------------------------------------------- |
| GET    | `/api/categories`                | Public               | List categories                                               |
| GET    | `/api/categories/:id`            | Public               | Read one category                                             |
| POST   | `/api/categories`                | ADMIN                | Create a category                                             |
| PATCH  | `/api/categories/:id`            | ADMIN                | Update a category                                             |
| DELETE | `/api/categories/:id`            | ADMIN                | Delete only when no products or child categories reference it |
| GET    | `/api/farmers/profile`           | Authenticated Farmer | Read the current shop profile                                 |
| POST   | `/api/farmers/profile`           | BUYER or FARMER      | Request a shop profile                                        |
| PATCH  | `/api/farmers/profile`           | FARMER               | Update the current shop profile                               |
| GET    | `/api/farmers/admin/pending`     | ADMIN                | List pending farmer applications                              |
| PATCH  | `/api/farmers/admin/:id/approve` | ADMIN                | Approve a pending profile                                     |
| GET    | `/api/addresses`                 | BUYER                | List the current Buyer’s addresses                            |
| GET    | `/api/addresses/:id`             | BUYER                | Read an owned address                                         |
| POST   | `/api/addresses`                 | BUYER                | Create an address; supports `isDefault`                       |
| PATCH  | `/api/addresses/:id`             | BUYER                | Update an owned address and default status                    |
| DELETE | `/api/addresses/:id`             | BUYER                | Delete an owned address                                       |

### Orders and reviews

| Method | Endpoint                            | Access               | Purpose                                                                                      |
| ------ | ----------------------------------- | -------------------- | -------------------------------------------------------------------------------------------- |
| GET    | `/api/orders`                       | BUYER, FARMER, ADMIN | Personal order history scoped to the authenticated Buyer                                     |
| GET    | `/api/orders/incoming`              | FARMER               | Orders for the current Farmer profile                                                        |
| GET    | `/api/orders/:id`                   | Authenticated        | Read an order owned by the authenticated Buyer; Farmers and Admins use their dedicated views |
| POST   | `/api/orders`                       | BUYER                | Create one order per shop; server calculates shipping and reserves stock                     |
| PATCH  | `/api/orders/:id/status`            | BUYER, FARMER, ADMIN | Update an order subject to ownership and transition rules; cannot set `DELIVERED` directly   |
| PATCH  | `/api/orders/:id/confirm-delivery`  | BUYER                | Confirm receipt of an owned `SHIPPED` order; records `deliveredAt`                            |
| GET    | `/api/admin/orders/incoming`        | ADMIN                | Paginated global Admin order list                                                            |
| GET    | `/api/admin/orders/buyer`           | ADMIN                | Paginated global Admin order list                                                            |
| GET    | `/api/admin/dashboard/summary`      | ADMIN                | Live user, farmer, product, and order counts                                                 |
| GET    | `/api/reviews?productId=<uuid>`     | Public               | List product reviews                                                                         |
| POST   | `/api/reviews`                      | BUYER                | Create a product review; one per Buyer/product                                               |
| PATCH  | `/api/reviews/:id`                  | BUYER, review owner  | Update a product review                                                                      |
| DELETE | `/api/reviews/:id`                  | BUYER, review owner  | Delete a product review                                                                      |
| GET    | `/api/shop-reviews?farmerId=<uuid>` | Public               | List approved shop reviews with pagination                                                   |
| GET    | `/api/shop-reviews/order-status`    | BUYER                | Read the current Buyer’s order review status                                                 |
| POST   | `/api/shop-reviews`                 | BUYER                | Review an owned delivered order; one review per order                                        |
| PATCH  | `/api/shop-reviews/:id`             | BUYER, review owner  | Update a shop review                                                                         |
| DELETE | `/api/shop-reviews/:id`             | BUYER, review owner  | Delete a shop review                                                                         |

User management routes under `/api/users/*` are placeholders and return `501 Not Implemented`. The frontend cart is not backed by a Cart API.

## Testing and build

Run from the repository root:

```bash
# All current Backend tests
npm run test --workspace=backend

# All current Frontend tests
npm run test --workspace=frontend

# TypeScript checks for both workspaces
npm run typecheck

# Production builds for both workspaces
npm run build

# Check Prettier formatting
npm run format:check
```

Backend tests use Node’s test runner through `tsx` and include unit/API tests. Frontend tests use Node’s test runner and Node’s TypeScript type stripping. These suites do not constitute full browser-based end-to-end coverage or a real payment-provider test. Configure a safe test environment before running API tests; do not use live customer data for tests.

## Limitations

- No online payment gateway, payment webhook, or settlement is connected. `ONLINE` orders remain pending until a real payment integration confirms payment.
- COD is recorded as an order method but is not connected to a shipping carrier or cash-collection service.
- Shipping is currently a fixed ฿10 per shop/order; it is not calculated by distance, weight, or carrier rates.
- Cart data is persisted in the current browser’s localStorage per user, not synchronized with the backend or across devices.
- Farmer approval and checksum validation do not verify national IDs against a government registry.
- User management API is not implemented; Admin dashboard analytics beyond the live summary counts are not provided.
- Test coverage is automated unit/API coverage; full browser, device, and external-provider coverage must be performed separately.
