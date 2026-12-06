# NovaCart — Full-Stack Next.js E-Commerce Web App

A complete full-stack e-commerce storefront and administration console built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **MongoDB + Mongoose**, **Auth.js (NextAuth v5)**, **Zustand**, **React Hook Form**, and **Zod**.

---

## Features

### Storefront (Customer Side)
- **Catalog & Discovery**: Home showcase (hero, featured products, category cards, new arrivals), `/products` with server-side pagination, search, sorting (`newest`, `price_asc`, `price_desc`, `rating`), and sidebar filters (category, sub-category, brand, price range).
- **Dynamic Category Browsing**: `/categories` and `/categories/[...slug]` (e.g. `/categories/electronics/mobile`), plus `/shop/[...slug]` and `/store/[[...slug]]`.
- **Product Details**: Variant selector, stock-capped quantity selector, Add to Cart, Wishlist toggle, verified-buyer reviews section (`<Suspense>`), and related products (`<Suspense>`).
- **Persistent Cart & Login Sync**: Guest carts persist in `localStorage` via Zustand; logging in automatically merges guest items into the MongoDB cart, keeps DB as the source of truth while signed in, and clears local cart state on logout.
- **Wishlist**: Zustand-persisted wishlist synced with MongoDB for authenticated users (`/wishlist`).
- **Checkout (Cash on Delivery)**: Protected `/checkout` route using React Hook Form + Zod; server recalculates prices/totals from MongoDB, decrements product stock atomically, creates a `PENDING` order, clears the cart, and redirects to `/orders/[id]/success`.
- **Order Tracking & Self-Service**: `/orders` with status tabs (`All`, `Active`, `Delivered`, `Cancelled`, `Returns`) and `/orders/[id]` with status timeline, **Cancel Order** (for `PENDING` / `CONFIRMED`), and **Request Return** (within 7 days of `DELIVERED`).
- **Verified Buyer Reviews**: Only users with a `DELIVERED` order for a product can submit, edit, or delete their review; product `rating` and `numReviews` recalculate automatically.

### Admin Panel (`/admin`)
- **Role-Protected Console**: Visually distinct dark-sidebar admin interface protected by server session + `ADMIN` role checks in `admin/layout.tsx`, Server Actions, and Route Handlers.
- **Dashboard (`/admin`)**: MongoDB aggregation-powered order stats, Revenue Ledger cards (`Today`, `Yesterday`, `This Week`, `Last Week`, `This Month`, `Total`), 7-day net revenue bar chart, recent orders table, and low-stock inventory alerts (`stock <= 5`).
- **Order Management (`/admin/orders`)**: Defaults to `PENDING` orders with status tabs, search by order number or customer email, pagination, and controlled status transitions with required audit reasons.
- **Product CRUD (`/admin/products`)**: Search/filter/paginate catalog, Add Product (`/admin/products/new`), Edit Product (`/admin/products/[id]/edit` using `.bind(null, id)`), and smart delete (soft-deactivates products referenced in existing orders, hard-deletes otherwise), with on-demand cache revalidation.
- **Users & Reviews Moderation**: `/admin/users` and `/admin/reviews`.

---

## Tech Stack
- **Framework**: Next.js 16.5 (App Router, Cache Components, Server Components, Server Actions, Route Handlers)
- **Language & Styling**: TypeScript, Tailwind CSS v4, Lucide Icons, Sonner
- **Database**: MongoDB with Mongoose
- **Authentication**: Auth.js (`next-auth@beta`) — Credentials (`bcryptjs`) + Google OAuth
- **Client State**: Zustand (`persist` middleware)
- **Forms & Validation**: React Hook Form, Zod, `@hookform/resolvers`

---

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your values:
   ```bash
   cp .env.example .env.local
   ```
   Required variables (see `.env.example`):
   - `MONGODB_URI` — MongoDB connection string (local MongoDB or MongoDB Atlas)
   - `AUTH_SECRET` — Auth.js signing secret
   - `AUTH_URL` — Application base URL (e.g. `http://localhost:3000`)
   - `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` — Optional Google OAuth credentials
   - `NEXT_PUBLIC_STORE_NAME` & `NEXT_PUBLIC_APP_URL` — Public non-sensitive storefront metadata

3. **Seed the database**:
   ```bash
   npm run seed
   ```
   This imports products from `scripts/product.json`, generates local product illustrations in `public/images/products/`, and creates test accounts + sample orders.

4. **Run locally**:
   ```bash
   npm run dev
   ```
   Or build and run in production mode:
   ```bash
   npm run build
   npm run start
   ```

---

## Test Accounts (Seeded)

- **Admin Account**: `admin@novacart.com` / `Admin@123`
- **Customer Account**: `user@novacart.com` / `User@123`

> Note: There is no UI to self-assign the `ADMIN` role. Admin accounts are seeded or updated directly in MongoDB.

---

## Order Status Transition Table & Revenue Rules

Defined once in `src/lib/order-status.ts` and enforced on both the server and UI:

| From | To | Allowed Role | Reason Required | Stock & Revenue Effect |
| :--- | :--- | :--- | :--- | :--- |
| `PENDING` | `CONFIRMED` | `ADMIN` | No | — |
| `PENDING` | `REJECTED` | `ADMIN` | Yes | Restores stock |
| `PENDING` | `CANCELLED` | `USER` or `ADMIN` | Yes | Restores stock |
| `CONFIRMED` | `SHIPPED` | `ADMIN` | No | — |
| `CONFIRMED` | `REJECTED` | `ADMIN` | Yes | Restores stock |
| `CONFIRMED` | `CANCELLED` | `USER` or `ADMIN` | Yes | Restores stock |
| `SHIPPED` | `DELIVERED` | `ADMIN` | No | Sets `deliveredAt`, creates `SALE` `RevenueEntry` (`+total`) |
| `DELIVERED` | `RETURN_REQUESTED` | `USER` (within 7 days) | Yes | — |
| `RETURN_REQUESTED` | `RETURNED` | `ADMIN` | Yes | Restores stock, creates `REFUND` `RevenueEntry` (`-total`) |
| `RETURN_REQUESTED` | `RETURN_REJECTED` | `ADMIN` | Yes | — |

Terminal statuses (`CANCELLED`, `REJECTED`, `RETURNED`, `RETURN_REJECTED`) permit no further transitions.

### Revenue Ledger Rules
- Revenue is tracked as an append-only ledger in the `RevenueEntry` collection (never guessed from mutable order status).
- `PENDING`, `CONFIRMED`, `SHIPPED`, `CANCELLED`, and `REJECTED` orders contribute `0` to revenue (Cash on Delivery).
- Dashboard periods (`Today`, `Yesterday`, `This Week` starting Monday 00:00, `Last Week` Monday–Sunday, `This Month`) use server-local calendar boundaries defined once in `src/lib/date-ranges.ts`.

---

## State Management Architecture

- **Why Zustand for Cart & Wishlist**: Cart and wishlist items need instant, zero-latency client updates across components (product page, navbar badge, cart page, wishlist page) and persistence across browser refreshes for guests via Zustand's `persist` middleware (`localStorage`).
- **Why Local UI State Stays Local**: Ephemeral UI state such as selected product variant, quantity picker before adding to cart, mobile drawer open/close, and confirmation dialog inputs stay inside component `useState` so they do not pollute global state.
- **Why No Context Provider Is Needed for Store State**: Zustand stores (`useCartStore`, `useWishlistStore`) live outside the React tree as module singletons, allowing any Client Component to subscribe selectively without wrapping the Server Component tree in extra state providers (only Auth.js `SessionProvider` + `CartSyncManager` sit in `Providers.tsx`).
- **Why Backend Product Data Is Not the Source of Truth in the Store**: Product catalog data, live stock, and prices are owned by MongoDB and fetched in Server Components / Route Handlers. Even when `localStorage` caches item metadata for guest UX, **checkout and cart sync (`PUT /api/cart`, `placeOrderAction`) always re-read live product prices, active flags, and stock directly from MongoDB on the server**.
- **How Cart Sync Works Across Auth State**:
  - **Guest**: Cart lives only in `localStorage`.
  - **Login (before shopping, while browsing, or from checkout)**: `LoginForm` and `CartSyncManager` push any local guest items to `PUT /api/cart` (`mergeItems`), which merges matching `(productId, variant)` quantities capped at live stock, drops inactive products, saves to MongoDB, and updates the Zustand store (`setItems`).
  - **While Authenticated**: Every cart mutation updates Zustand immediately and persists to `PUT /api/cart` (`replaceItems`), keeping MongoDB as the source of truth.
  - **Logout**: Local Zustand cart and wishlist are cleared (`clearCart()`) so the next guest session starts clean while the user's cart remains safely saved in MongoDB for their next sign-in.
