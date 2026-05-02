# ShopFlow — Full-Stack E-Commerce Application

## Overview
ShopFlow is a full-stack e-commerce web application with a React+Vite frontend, Express backend, and PostgreSQL database.

## Architecture

### Stack
- **Frontend**: React + Vite + Wouter routing + TanStack Query + shadcn/ui + Tailwind CSS
- **Backend**: Express 5 + Drizzle ORM + PostgreSQL
- **Auth**: Session-based (tokens stored in `sessions` table), JWT-like Bearer tokens in `localStorage`
- **API Contract**: OpenAPI spec → Orval codegen → typed React Query hooks + Zod schemas

### Workspace Structure
```
artifacts/
  api-server/       — Express API server (port 8080, serves /api)
  ecommerce/        — React+Vite frontend (serves /)
lib/
  db/               — Drizzle ORM schema + database connection
  api-spec/         — OpenAPI spec + Orval codegen config
  api-client-react/ — Generated TanStack Query hooks
  api-zod/          — Generated Zod validation schemas
scripts/
  src/seed.ts       — Database seeder (run via db package)
```

## Running the App

### Workflows
- `artifacts/api-server: API Server` — Express backend
- `artifacts/ecommerce: web` — Vite dev server

### Database Seeding
```bash
pnpm --filter @workspace/db run seed
```

### DB Schema Push
```bash
pnpm --filter @workspace/db run push
```

### API Codegen
```bash
pnpm --filter @workspace/api-spec run codegen
```

## Features
- **Auth**: Register, login, logout, session management
- **Product Catalog**: Search, filter by category/price, sort, pagination
- **Product Detail**: Images, ratings, quantity selector, add to cart/wishlist
- **Shopping Cart**: Add/update/remove items, cart total
- **Checkout**: Shipping address form, COD/mock payment, order creation
- **Order Management**: Order history, order detail with status tracker
- **Wishlist**: Save/remove favorite products
- **Admin Dashboard**: Revenue stats, charts, recent orders
- **Admin Products**: Full CRUD with image URL, pricing, category, featured flag
- **Admin Orders**: Status management (pending → processing → shipped → delivered)
- **Admin Users**: View all registered users

## Demo Credentials
- Admin: `admin@shopflow.com` / `admin123`

## Auth Flow
- Tokens stored in `localStorage` under `auth_token` and `auth_user`
- `custom-fetch.ts` auto-injects `Authorization: Bearer <token>` on every API call
- 401 responses clear localStorage auth state
- Password hashing: SHA-256 + `SESSION_SECRET` env var

## Database Tables
- `users` — User accounts with roles (user/admin)
- `categories` — Product categories with slug
- `products` — Products with pricing, stock, images, rating
- `orders` — Orders with JSON items and shipping address
- `cart_items` — Per-user cart items
- `wishlist` — Per-user saved products
- `sessions` — Auth tokens with expiry

## Route Paths
- `/` — Homepage (featured products, categories)
- `/products` — Product catalog with filters
- `/products/:id` — Product detail
- `/cart` — Shopping cart
- `/checkout` — Checkout form
- `/orders` — Order history
- `/orders/:id` — Order detail
- `/wishlist` — Saved products
- `/login` — Sign in
- `/register` — Create account
- `/admin` — Admin dashboard
- `/admin/products` — Product management
- `/admin/orders` — Order management
- `/admin/users` — User management

## API Routes
All routes served under `/api`:
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Sign in
- `POST /api/auth/logout` — Sign out
- `GET /api/auth/me` — Current user
- `GET /api/categories` — List categories
- `GET /api/products` — List products (with query params)
- `GET /api/products/featured` — Featured products
- `GET /api/products/:id` — Single product
- `GET /api/cart` — Get cart
- `POST /api/cart/items` — Add to cart
- `PUT /api/cart/items/:productId` — Update cart item
- `DELETE /api/cart/items/:productId` — Remove cart item
- `DELETE /api/cart` — Clear cart
- `GET /api/orders` — My orders
- `POST /api/orders` — Create order
- `GET /api/orders/:id` — Order detail
- `GET /api/wishlist` — My wishlist
- `POST /api/wishlist/:productId` — Add to wishlist
- `DELETE /api/wishlist/:productId` — Remove from wishlist
- `GET /api/admin/stats` — Admin stats (admin only)
- `GET /api/admin/orders` — All orders (admin only)
- `PUT /api/admin/orders/:id/status` — Update order status (admin only)
- `GET /api/admin/users` — All users (admin only)
