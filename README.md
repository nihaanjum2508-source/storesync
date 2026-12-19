# StoreSync

StoreSync is a responsive e-commerce storefront and inventory management application. Customers can browse and filter a product catalogue, save items, manage a cart, and place and track orders. Administrators have a protected workspace for managing products, inventory, customer orders, and customer profiles.

- **Live site:** https://storesync-rosy.vercel.app/
- **GitHub:** https://github.com/nihaanjum2508-source/storesync

## Features

### Storefront

- Responsive home page with featured products and product categories.
- Product catalogue with search, category selection, price-range filtering, availability filtering, sorting, and pagination.
- Product detail pages with stock information, variants, ratings, and customer reviews.
- Guest cart and wishlist saved in browser storage.
- Signed-in cart and wishlist stored in Supabase; guest items are merged into the account after signing in.
- Customer registration, sign-in, profile editing, order placement, order history, and order cancellation.
- Checkout collects delivery details and creates an order. **A payment provider is not integrated**; new orders are recorded with a pending payment status.

### Administration

The admin area is restricted to accounts with the `admin` role. It includes:

- A dashboard with sales, order, customer, and low-stock totals.
- Product creation, editing, and deletion, including product image uploads.
- Inventory quantity management and low-stock indicators.
- Order review and status updates.
- Customer profile and role overview.

## Technology

- **React 19** for the user interface.
- **Vite 8** for local development and production builds.
- **React Router** for client-side routes.
- **Supabase** for authentication, PostgreSQL data, row-level security, and product image storage.
- **Lucide React** for interface icons.
- **Oxlint** for linting.

## Getting started

### Requirements

- Node.js and npm.
- A Supabase project for authentication and persistent application data.

### Install and configure

1. Clone the repository and enter the project directory:

   ```sh
   git clone https://github.com/nihaanjum2508-source/storesync.git
   cd storesync
   ```

2. Install dependencies:

   ```sh
   npm install
   ```

3. Create a Supabase project. In its SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql). This sets up the tables, functions, row-level security policies, product image bucket, and initial catalogue data.

4. Copy `.env.example` to `.env` and fill in the project URL and **anon/public** key from your Supabase project settings:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

   These `VITE_` variables are included in the browser build. Use only the Supabase anon/public key here—**never put a Supabase service-role key in this frontend project**.

5. In Supabase Authentication settings, enable the Email provider.

6. Start the development server:

   ```sh
   npm run dev
   ```

   Vite prints a local URL (usually `http://localhost:5173`).

If Supabase is not configured, the application displays a setup notice and database-backed features will not be available.

## Creating an administrator

1. Register an account through the app.
2. Find the account's user UUID in Supabase Authentication.
3. Run this query in the Supabase SQL Editor, replacing the placeholder with that UUID:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = 'YOUR_AUTH_USER_UUID';
   ```

4. Sign out and sign in again. The app reads the profile role after authentication.

Keep admin access limited to trusted accounts. Database access is governed by the row-level security policies created by the schema.

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server. |
| `npm run build` | Create the optimized production build in `dist/`. |
| `npm run preview` | Serve the production build locally for a quick check. |
| `npm run lint` | Run Oxlint on the project. |

## Project structure

```text
.
├── public/                 # Static assets and product images
├── src/
│   ├── components/         # Shared product and shop UI components
│   ├── context/            # Authentication context
│   ├── lib/                # Supabase client configuration
│   ├── pages/              # Home and catalogue pages
│   ├── utils/              # Cart, wishlist, currency, and image helpers
│   ├── App.jsx             # Routes, shopping flows, profile, and admin pages
│   ├── App.css             # Application styling
│   └── main.jsx            # React application entry point
├── supabase/
│   ├── schema.sql          # Database schema, policies, functions, and seed data
│   ├── catalog-fill.sql    # Additional catalogue seed/update script
│   ├── cart-permissions-fix.sql
│   ├── profiles-permissions-fix.sql
│   └── shopping-fixes.sql  # Shopping and order policy/function updates
├── .env.example            # Required client-side environment variable names
├── index.html
└── vite.config.js
```

### Main routes

| Route | Purpose |
| --- | --- |
| `/` | Storefront home page |
| `/products` | Searchable and filterable product catalogue |
| `/products/:id` | Product details and reviews |
| `/wishlist` | Saved products |
| `/cart` | Shopping cart |
| `/checkout` | Delivery details and order placement |
| `/orders` | Signed-in customer's order history |
| `/profile` | Signed-in customer's profile |
| `/admin` | Protected admin dashboard |
| `/admin/products` | Admin product management |
| `/admin/inventory` | Admin inventory management |
| `/admin/orders` | Admin order management |
| `/admin/customers` | Admin customer overview |

## Supabase data model

The main schema uses these tables:

- `profiles` — customer contact details and application role.
- `categories` and `products` — catalogue information and inventory counts.
- `cart_items` and `wishlist_items` — per-customer shopping state.
- `orders` and `order_items` — order totals, delivery details, status, and purchased items.
- `reviews` — product ratings and comments.

The schema enables row-level security and defines policies for public catalogue reads, customer-owned data, and admin operations. Product images use the `product-images` storage bucket.

The SQL scripts are intended for Supabase. Review them before applying any changes to a database that already contains data. `schema.sql` is the primary setup script; the other scripts provide catalogue updates and targeted shopping-policy/function updates.

If Supabase reports `permission denied for table profiles`, run [`supabase/profiles-permissions-fix.sql`](./supabase/profiles-permissions-fix.sql) in the Supabase SQL Editor. It restores the `authenticated` role's table privileges without disabling row-level security.

## Deployment

The project is configured as a Vite app and can be deployed to Vercel:

1. Import the GitHub repository into Vercel.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project's environment variables for the environments you use.
3. Use the Vite defaults: build command `npm run build` and output directory `dist`.
4. Deploy and verify the site and Supabase authentication from the deployed domain.

Do not commit `.env` or other secrets. The repository ignores local environment files while allowing `.env.example` to be shared.
