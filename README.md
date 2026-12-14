# Stackyard with Predictive Recommendation Engines

<div align="center">

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Docker](https://img.shields.io/badge/Docker-single%20image-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

</div>

A production-style, full-stack B2B marketplace platform for enterprise commerce, built with TypeScript, Node.js, Express.js, MongoDB, React, Vite, and Tailwind CSS. It combines secure buyer-vendor workflows, analytics dashboards, product commerce, and predictive recommendation logic in a single SaaS-ready application.

## Overview

This project is designed to model a modern B2B marketplace where:

- buyers discover products and complete procurement workflows
- vendors onboard and publish catalog offerings
- admins monitor activity and operational KPIs
- recommendation logic surfaces relevant products based on intent and demand
- the UI delivers a polished enterprise commerce experience

## Why this project

The platform addresses core enterprise commerce needs:

- procurement and supplier discovery
- multi-role access control
- product and order management
- secure authentication and session handling
- recommendation-driven discovery
- deployment-ready structure for modern hosting environments

## Tech Stack

### Frontend
- React 19
- Vite
- TypeScript
- Tailwind CSS
- React Router
- Axios

### Backend
- Node.js
- Express.js
- TypeScript
- MongoDB + Mongoose
- JWT
- bcryptjs
- cookie-parser
- Helmet
- CORS
- express-rate-limit
- morgan
- OpenAI SDK
- zod

### Infrastructure and Deployment
- Docker (single multi-stage Dockerfile: nginx + Node backend in one container)
- Nginx
- MongoMemoryServer for local fallback
- environment-based configuration

## Architecture

```text
Client Browser
    |
    v
React Frontend
    |
    | HTTP + Cookies
    v
Express.js API
    |
    +--> Authentication middleware
    +--> Route handlers
    +--> Marketplace services
    +--> MongoDB models
    +--> Recommendation engine
```

## Features

### Buyer experience
- browse the marketplace catalog
- search and filter products
- add items to cart
- proceed through checkout
- track order history
- view personalized recommendations

### Vendor experience
- onboard a company profile
- create business identity and vendor metadata
- publish and manage products
- access dashboard visibility for business performance

### Admin experience
- monitor platform KPIs
- view marketplace growth and operational health
- track core business activity

### Recommendation system
- deterministic product ranking based on buyer intent and product relevance
- inventory and pricing-aware scoring
- demand and review signals
- optional AI enhancement through OpenAI integration

### Security
- JWT access and refresh tokens
- HttpOnly cookie authentication
- password hashing with bcryptjs
- CORS allowlisting
- rate limiting
- Helmet security headers

## Roles

### Buyer
- browses the catalog
- manages cart and orders
- interacts with recommendations

### Vendor
- manages organization profile
- publishes and updates inventory
- participates in marketplace supply flow

### Admin
- monitors operational metrics and marketplace activity
- oversees platform-level functions

## Demo credentials

The app automatically seeds demo users when missing.

- Admin: admin@marketplace.com / Password123!
- Buyer: buyer@marketplace.com / Password123!
- Vendor: vendor@marketplace.com / Password123!

## Repository structure

```text
Stackyard/
├── backend/
│   ├── src/
│   │   ├── app.ts
│   │   ├── server.ts
│   │   ├── config/
│   │   │   ├── db.ts
│   │   │   ├── env.ts
│   │   │   └── seed.ts
│   │   ├── controllers/
│   │   │   ├── authController.ts
│   │   │   ├── marketplaceController.ts
│   │   │   └── salesController.ts
│   │   ├── middleware/
│   │   │   └── auth.ts
│   │   ├── models/
│   │   │   ├── Cart.ts
│   │   │   ├── Order.ts
│   │   │   ├── Organization.ts
│   │   │   ├── Product.ts
│   │   │   ├── Recommendation.ts
│   │   │   ├── RefreshToken.ts
│   │   │   ├── Review.ts
│   │   │   └── User.ts
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   ├── .env.example
│   ├── e2e.mjs
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── types/
│   ├── public/
│   ├── nginx.conf
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── Dockerfile          # single multi-stage image: frontend + backend + nginx
├── start.sh
├── .env.production.example
└── README.md
```

## Local development

### Prerequisites
- Node.js 18+
- npm
- MongoDB, or use the in-memory fallback

### 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Backend default URL:

```text
http://localhost:5000
```

### 2. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Frontend default URL:

```text
http://localhost:5173
```

## Production build

### Backend

```bash
cd backend
npm install
npm run build
npm run start
```

### Frontend

```bash
cd frontend
npm install
npm run build
npm run preview -- --host 0.0.0.0 --port 4173
```

Preview URL:

```text
http://localhost:4173
```

## Docker deployment

Build and run the single all-in-one image (nginx serves the frontend and proxies `/api` to the backend in the same container):

```bash
docker build -t stackyard .
docker run -p 80:80 --env-file backend/.env stackyard
```

Use a real MongoDB (e.g. Atlas) via `MONGO_URI`; the container has no built-in database.

### Deploy to Render

1. Create a **Web Service** from the GitHub repo, runtime **Docker**.
2. Root directory: repo root, Dockerfile path: `Dockerfile`, port: `80`.
3. Set env vars: `NODE_ENV=production`, `MONGO_URI` (Atlas), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGINS`, `FRONTEND_URL` (both pointing at the Render URL). See `.env.production.example`.

## Environment variables

### Backend

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/b2b_marketplace
JWT_ACCESS_SECRET=change_me_access_secret
JWT_REFRESH_SECRET=change_me_refresh_secret
CORS_ORIGINS=http://localhost:5173,http://localhost:4173
FRONTEND_URL=http://localhost:4173
```

### Production template

See [`.env.production.example`](.env.production.example) for the full template. Key values:

```env
NODE_ENV=production
PORT=5000
MONGO_URI=<atlas-connection-string>
JWT_ACCESS_SECRET=replace_with_strong_access_secret
JWT_REFRESH_SECRET=replace_with_strong_refresh_secret
CORS_ORIGINS=https://your-app.onrender.com
FRONTEND_URL=https://your-app.onrender.com
```

## API routes

### Authentication

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/refresh-token
GET  /api/auth/me
POST /api/auth/vendor/onboard
```

### Marketplace

```text
GET    /api/marketplace/products
GET    /api/marketplace/products/:id
POST   /api/marketplace/products
PUT    /api/marketplace/products/:id
DELETE /api/marketplace/products/:id
GET    /api/marketplace/cart
POST   /api/marketplace/cart
DELETE /api/marketplace/cart/:id
POST   /api/marketplace/checkout
GET    /api/marketplace/orders
GET    /api/marketplace/orders/:id
POST   /api/marketplace/reviews
GET    /api/marketplace/recommendations
```

## Security considerations

- JWT tokens are signed and validated server-side
- access tokens and refresh tokens are stored in HttpOnly cookies
- passwords are hashed with bcryptjs
- CORS is restricted to known origins
- request rate limiting is enabled
- Helmet headers improve baseline protection
- production secrets should be managed externally, not committed to source control

## Deployment readiness

This project is structured for modern deployment workflows, including:

- local development execution
- production builds
- single-container Dockerized deployment (nginx + backend)
- Nginx-based frontend hosting
- environment-driven configuration

Recommended production additions:

- managed MongoDB service
- TLS termination and domain configuration
- centralized secret management
- CI/CD pipeline setup
- health checks and observability monitoring

## Deployment targets

- Render (Docker web service — current setup)
- Azure Container Apps
- Azure App Service
- Docker hosts
- Kubernetes clusters
- Railway / Fly.io / similar PaaS platforms

## Roadmap

Planned enhancements include:

- Stripe or PayPal payment integration
- richer admin analytics and sales reporting
- vendor inventory controls and stock workflows
- approval processes for marketplace listings
- AI-driven personalization
- multi-tenant enterprise support
- notifications and audit logs

## License

This project is currently intended for prototype and educational use. For commercial deployment, add a formal license and review legal requirements before public release.

## Summary

The Stackyard with Predictive Recommendation Engines is a secure, enterprise-style commerce application that combines product discovery, vendor onboarding, transactional workflows, analytics, and recommendation intelligence in a modern full-stack stack. It is designed as a strong foundation for a real-world B2B SaaS product or internal enterprise marketplace.

## What’s new

- 3D category picker, tilting product cards, side-by-side comparison and CSV order export
- Delivery address at checkout; vendors update order status; reviews only after delivery
- End-to-end tests for stock limits, review rules and restocking

## End-to-end tests

Point the API at a **throwaway** MongoDB replica set, start it, then run `npm run test:e2e` in `backend` (set `API_URL` if it isn’t on port 5000).

## Changelog

### UI/UX overhaul

No new dependencies were added. Rebuild the backend (`cd backend && npm run build`) if you start it with `npm start`, because `dist/` is compiled output.

**Navigation and layout**
- One shared app shell: sticky navbar (marketplace, orders, dashboard, search, theme toggle, cart with live count, account menu), footer, skip-to-content link, scroll reset on navigation. Previously every page had its own header and no way to move between them consistently.
- Cart is now a slide-over available on every page (it used to exist only on the marketplace page, and "Add to cart" on a product page threw you back to the catalog).
- Light and dark themes (follows the system setting, remembered, no flash on load).
- Proper 404 page, per-page browser tab titles, and sign-in now returns you to the page you were trying to reach.

**Marketplace**
- Filters were decorative. Now working: search (name, description, category, tags), multi-select categories with counts, price range, in-stock only, and sorting.
- Filters live in the URL, so back/forward and shared links work. Active filters show as removable chips.
- Mobile gets a filter sheet; cards are scannable (stock status, rating, price, one-tap add).
- Loading skeletons, retryable error state, and helpful empty states.

**Product page**
- Breadcrumbs, quantity selector, line total, stock-aware button, tag links, related products.
- Reviews: the API existed but the UI never showed them. Now you can read reviews and write one.
- Removed invented details ("4.7 day avg. cycle", fake vendor IDs).

**Cart and checkout**
- Quantity stepper, remove, and a total that mirrors the backend (10% tax, flat shipping).
- Order confirmation inside the drawer, plus a new **Orders** page with expandable line items.

**Dashboard**
- The numbers were hardcoded for everyone ($1.24M GMV, etc.). Now computed from real data, per role (buyer: orders, spend, open orders, cart; vendor/admin: listings, units, inventory value, low stock).
- Tabs: Overview and My catalog (vendors) or Sell on the marketplace (buyers, 3-step onboarding).
- Catalog table with inline edit of price and stock, and a two-step delete confirmation.
- Recommendation "match" no longer shows values like 16030%.

**Forms and feedback**
- Server error messages are shown (before, you always saw "Request failed with status code 401").
- Toasts for success and failure, labelled fields with autocomplete, show/hide password.
- Accessible by default: visible focus rings, focus-trapped dialogs with Escape to close, labelled controls, reduced-motion support.

**Backend fixes made along the way**
- **Security:** `POST /auth/register` accepted `role: "admin"` from anyone. It now only allows buyer or vendor.
- **Security:** any vendor could edit or delete any other vendor’s product, and PATCH accepted arbitrary fields. Now owner/admin only, with a field allow-list.
- New `PATCH /marketplace/cart/:productId` to set a quantity; add-to-cart now validates quantity and stock.
- Product slugs get a unique suffix, so two products with the same name no longer fail with a duplicate-key error.

### Known limitations

- The catalog endpoint returns at most 50 products; add pagination before the catalog outgrows that.
- Recommendations use a fixed profile (Software, $1,500 average order), not the user’s real history.
