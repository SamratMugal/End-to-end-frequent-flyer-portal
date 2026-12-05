# End-to-End Frequent Flyer Portal

A full-stack Airline Loyalty Management System built for airport terminal staff and loyalty operations administrators. The application manages member enrollment, tier progression, flight mileage accrual, missing miles claims with duplicate prevention, atomic rewards redemption, staff role-based access control, and PostgreSQL-backed operational analytics.

---

## Features

- **Staff & Admin Authentication**: Email/password sign-in using bcrypt password hashing, JWT bearer tokens, protected API routes, and role-based access control (`admin` and `staff`).
- **Responsive Airline Staff Dashboard**: Monochromatic corporate interface with collapsible sidebar navigation, operational KPI cards, and network state simulation (`Online`, `Slow 3G`, `Offline`).
- **Member Management & Search**: Multi-field search (name, frequent flyer number, passport, email, airport) combined with Tier, Account Status, and Home Airport filters, member enrollment (with 2,500 welcome bonus miles), and account status management (`Active`, `Flagged`, `Suspended`).
- **Miles Ledger & Transactions**: Tracks Available Miles, Total Earned Miles, Total Redeemed Miles, Lifetime Distance, and Tier Qualifying Points across a dedicated `miles_transactions` audit ledger (`WELCOME_BONUS`, `EARN`, `CLAIM`, `REDEEM`, `ADJUSTMENT`).
- **Missing Miles Claims Workflow**: Supports both direct desk flight credits and queued missing miles claims with database-level duplicate prevention (`member_id + flight_number + flight_date`) and atomic `Approved` / `Rejected` review processing.
- **Rewards Redemption System**: Driven by the `rewards` catalog table with four demonstration reward tiers:
  - Business Class Upgrade (25,000 Miles)
  - Premium Economy Upgrade (15,000 Miles)
  - International Lounge Pass (5,000 Miles)
  - Additional Checked Baggage (3,000 Miles)
  All redemptions run inside PostgreSQL `BEGIN / COMMIT` row-locked (`FOR UPDATE`) transactions to prevent insufficient-balance redemptions or double spending, and support status updates (`Pending`, `Approved`, `Completed`, `Cancelled` with atomic mileage refund).
- **Admin Dashboard, Reports & Staff Management**: Live operational totals, monthly issued vs. redeemed SVG transaction chart, tier distribution breakdown, top member activity table, admin-only staff account provisioning/deactivation, and persistent custom domain settings.
- **Compliance & Security**: Input sanitization (`DOMPurify` + server-side stripping), Zod request validation, parameterized SQL queries, Helmet HTTP headers, Privacy Policy, and Terms and Conditions pages.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, Lucide React, DOMPurify
- **Backend**: Node.js, Express 5, TypeScript, Zod, bcryptjs, jsonwebtoken, Helmet, CORS
- **Database**: PostgreSQL (`pg` connection pool + SQL migrations & seed script)
- **Testing & Quality**: Vitest + React Testing Library + jsdom (Frontend), Node Test Runner + Supertest (Backend PostgreSQL integration tests), Oxlint

---

## Architecture

```text
end-to-end-frequent-flyer-portal-/
├── public/                 # Favicon and static assets
├── src/                    # React + TypeScript frontend
│   ├── api/                # Typed fetch client with auth & network mode handling
│   ├── components/         # Dashboard, sidebar, login, modals, reports, legal views
│   ├── hooks/              # useAuth and useFrequentFlyerStore
│   ├── test/               # Frontend Vitest + Testing Library suite
│   └── types/              # Shared TypeScript interfaces
├── server/                 # Node.js + Express + PostgreSQL REST API
│   ├── src/
│   │   ├── config/         # Environment loader (.env)
│   │   ├── db/             # Pool, schema.sql, migrate.ts, seed.ts, verify.ts
│   │   ├── middleware/     # JWT auth, role guards, centralized error handler
│   │   ├── routes/         # auth, staff, members, claims, rewards, transactions, reports, settings
│   │   └── utils/          # Tier calculations, unique code generators, sanitization
│   └── tests/              # Supertest integration tests against PostgreSQL
├── .env.example            # Template environment configuration
└── README.md
```

---

## Database Structure

Schema defined in `server/src/db/schema.sql`:

1. **`staff`**: Staff and administrator accounts (`staff_code`, `full_name`, `email`, `password_hash`, `role`, `department`, `is_active`, `last_login_at`).
2. **`members`**: Frequent flyer profiles and balances (`ff_number`, `tier`, `tier_points`, `available_miles`, `total_earned_miles`, `total_redeemed_miles`, `lifetime_miles`, `status`).
3. **`flights`**: Credited flight segments with unique constraint `(member_id, flight_number, flight_date)`.
4. **`miles_transactions`**: Immutable mileage audit ledger (`transaction_code`, `member_id`, `transaction_type`, `miles_delta`, `balance_after`, `reference_id`, `transaction_date`).
5. **`rewards`**: Active redemption reward catalog (`code`, `title`, `category`, `miles_cost`).
6. **`redemption_requests`**: Member reward redemptions and fulfillment statuses (`Pending`, `Approved`, `Completed`, `Cancelled`).
7. **`miles_claims`**: Missing miles claim queue with partial unique index preventing duplicate `Pending` or `Approved` claims for the same member, flight number, and flight date.
8. **`portal_settings`**: Persisted operational configuration such as custom domain settings.

---

## Installation & Environment Configuration

### Prerequisites
- Node.js 20+
- PostgreSQL 16+ (verified with PostgreSQL 18 / 19)

### 1. Configure Environment Variables
Copy `.env.example` to `.env` in the project root and set your PostgreSQL connection string and JWT secret:

```bash
cp .env.example .env
```

Required variables in `.env`:
- `DATABASE_URL`: PostgreSQL connection string (e.g., `postgresql://postgres:<password>@localhost:5432/frequent_flyer_portal`)
- `PORT`: Backend API port (default `4000`)
- `CORS_ORIGIN`: Frontend origin URL (default `http://localhost:5173`)
- `JWT_SECRET`: Secret key for signing staff session JWTs (16+ characters)
- `SEED_ADMIN_PASSWORD` / `SEED_STAFF_PASSWORD` (optional): Custom passwords for seeded demo accounts

### 2. Install Dependencies & Initialize Database

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install

# Create database (if missing), apply schema, verify connection, and seed demo data
npm run db:migrate
npm run db:verify
npm run db:seed
```

---

## Running Frontend and Backend

Start both the backend API (`http://localhost:4000`) and frontend dev server (`http://localhost:5173`) with a single command from the project root:
```bash
npm run dev
```

Or run them separately:
```bash
# Backend API server
npm run dev:server

# Frontend Vite dev server (proxies /api/* to localhost:4000)
npm run dev:client
```

For production single-server execution (serving both `dist/` and `/api/*` from Express on port `4000`):
```bash
npm run build
npm run build:server
npm start
```

### Deploying to Vercel

This repository includes `vercel.json` and Vercel Serverless API routes (`api/[...route].ts` and `api/index.ts`).

1. Provision a managed cloud PostgreSQL database (such as **Neon**, **Supabase**, or **Vercel Postgres**), since Vercel serverless functions cannot reach a local `localhost:5432` database.
2. In **Vercel Project Settings -> Environment Variables**, configure:
   - `DATABASE_URL`: Your cloud PostgreSQL connection string (with SSL enabled)
   - `JWT_SECRET`: A 16+ character random secret string
   - Optional: `SEED_ADMIN_PASSWORD` and `SEED_STAFF_PASSWORD`
3. Deploy from GitHub. On the first `/api/*` request, the serverless function automatically applies `server/src/db/schema.sql` and seeds the initial rewards catalog and demo accounts if empty.

### Running Tests & Builds

```bash
# Backend integration tests (runs against PostgreSQL) and TypeScript build
cd server
npm test
npm run build

# Frontend unit tests, linter, and production build (from project root)
cd ..
npm test
npm run lint
npm run build
```

---

## Demo Login Instructions (Safe Test Accounts)

When `npm run db:seed` runs with default seed settings, two non-production test accounts are provisioned:

| Role | Email | Default Seed Password | Permissions |
| :--- | :--- | :--- | :--- |
| Administrator | `admin@skyline-airways.test` | `AdminDemo#2026` (or `SEED_ADMIN_PASSWORD`) | Full access including Staff Management, Analytics, and Admin Domain Settings |
| Floor Staff | `staff@skyline-airways.test` | `StaffDemo#2026` (or `SEED_STAFF_PASSWORD`) | Member lookup, enrollment, mileage claims, and reward redemptions |

> Note: These accounts and reward mileage values are demonstration fixtures for local evaluation and portfolio testing only, not live airline integrations.

---

## Screenshots

Add screenshots of the running portal in `docs/screenshots/` for portfolio presentation:
- Staff Sign-In & Role-Based Terminal
- Members Directory, Filters & Miles Transaction Ledger
- Admin Operations Dashboard & Monthly Miles Chart
- Missing Miles Claims Queue & Rewards Redemption Modal
