# Loan Management & Chit Fund System

A robust, multi-tenant Microfinance and Chit Fund Management software designed for small-to-medium lenders, microfinance institutions, and chit organizers. It tracks borrowers, loan accounts, daily/weekly/monthly collections, vouchers, cash balances, and chit funds.

---

## 🛠️ Tech Stack

- **Frontend (Client):** React, Vite, Tailwind CSS, Shadcn UI, Redux (State Management), Axios
- **Backend (Server):** NestJS (TypeScript framework), Prisma ORM
- **Database:** MySQL
- **Messaging:** RabbitMQ (configured for background delayed events)

---

## 📂 Repository Architecture

This is a monorepo containing frontend and backend code:

```
├── client/                     # React Single Page Application (SPA)
│   ├── src/
│   │   ├── components/         # Global reusable UI components
│   │   ├── pages/              # Page components (Chits, Lines, Accounts, Customers)
│   │   ├── store/              # Redux slices and store configuration
│   │   ├── schemas/            # Yup/Zod validation schemas
│   │   ├── utils/              # Helper utilities and API Client
│   │   └── App.jsx             # Main router and layout orchestrator
│
├── server/                     # NestJS Rest API Server
│   ├── src/
│   │   ├── modules/            # Core business modules (Accounts, Collections, Chits, Users)
│   │   ├── common/             # Guards, interceptors, pipes, custom decorators, and helper utilities
│   │   ├── configs/            # Config variables & default policies (e.g., roles default permissions)
│   │   └── main.ts             # Server entry point
│   └── prisma/
│       └── schema.prisma       # Database design containing 18 relational tables
```

---

## 🗄️ Database & Core Entities

The system uses Prisma with MySQL (`server/prisma/schema.prisma`). Here is a summary of the 18 key entities:

1. **Client (`organztion`):** Represents tenants/lenders. Multi-tenant design isolates customer and financial data per client.
2. **SuperAdmin (`organztion_users`):** The staff, collectors, and admins belonging to a Client.
3. **Role & Permission:** Role-Based Access Control (RBAC) mapping policies to endpoints.
4. **Customer:** Borrowers' profile details, ID/Address proof attachments, and area details.
5. **Document:** KYC document uploads attached to customers.
6. **Line (`lines`):** Collections are grouped into lines (routes/routes schedules, e.g., weekly lines, daily lines).
7. **LoanAccount (`loan_accounts`):** Loan contract. Tracks loan amount, interest, due amounts, balance, status (`ACTIVE`, `CLOSED`, `DEFAULTED`, `RENEWED`).
8. **Collection (`collections`):** Repayments logging date, amount, payment mode (`CASH`, `UPI`, `BANK`), and balance updates.
9. **Voucher (`vouchers`):** Cash flow system tracking expenses and investments categorized into lines, employee payroll, receipts, and payments.
10. **CashInHand (`cash_in_hand`):** Tracks physical currency cash counts (e.g., count of ₹500, ₹200 notes) per line and day.
11. **Chit & ChitEntry:** Supports Chit funds. Tracks chit amount, pool entries, due status, commission, and pick records.
12. **Subscription:** Platform billing management for Clients.

---

## 🔑 Key Core Modules & Logic Locations

### 1. Loan Management & Ledger Logic
- **Backend:** `server/src/modules/accounts/`
  - [accounts.service.ts](file:///home/dell/Arun/Projects/loan-management/server/src/modules/accounts/accounts.service.ts) implements the primary financial calculations for loan accounts, amortization schedules, penalty charges, interest calculations, and closing logic.
- **Frontend:** `client/src/pages/line/`
  - Includes loan opening, detail tracking, collection logs, and customer sheets.

### 2. Collection Sheets & Lines
- **Backend:** `server/src/modules/collections/`
  - Handles repayment postings, collection ordering, and collection sheets generation.
- **Frontend:** [Control.jsx](file:///home/dell/Arun/Projects/loan-management/client/src/pages/line/Control.jsx) and [View.jsx](file:///home/dell/Arun/Projects/loan-management/client/src/pages/line/View.jsx) inside client line pages.

### 3. Chit Funds (Savings & Bidding Pools)
- **Backend:** `server/src/modules/chits/`
  - Manages pool entry calculations, picking/auction wins, and dividend breakdowns.
- **Frontend:** `client/src/pages/chit/`

### 4. Cash ledger & Vouchers
- **Backend:** `server/src/modules/vouchers/` and `server/src/modules/cash-in-hand/`
- **Frontend:** [Voucher.jsx](file:///home/dell/Arun/Projects/loan-management/client/src/pages/chit/Voucher.jsx) and Line cash tracking.

---

## 🤖 Guide for Future AI Agents & Developers

When reading or updating this codebase, adhere to the following rules:

1. **Keep Imports Single-Line:** Do NOT split imports across multiple lines. Format destructured named imports on a single line (e.g., `import { Row, Col, Card } from 'library'`).
2. **Follow NestJS Standards:** Use standard decorators, interceptors, and guards in backend modules. Keep core service layer business logic separated from API Controllers.
3. **Respect Multi-Tenancy:** When writing queries, always filter transactions, loans, and users using the client organization ID (`clientId` or `orgId`) to prevent data leaks.
4. **Financial Calculations:** All loan computations (principal, balance, paid, interest, penalty) must be kept strictly consistent between the database formulas, NestJS services, and React frontends.
5. **Routing & Auth:** Secure routes using NestJS `JwtAuthGuard` and `RolesGuard`. For React, verify layouts using `AdminLayout` or `SuperAdminLayout`.

---

## 🚀 How to Run Locally

### 1. Prerequisite Database
Make sure you have a local MySQL instance running. Configure connection parameters in configurations.
- Default database credentials:
  - Database Host: `127.0.0.1`
  - Username: `root`
  - Password: `Pass@123`
  - DB Name: `ak_dev`

### 2. Backend Server Setup
```bash
cd server
npm install
npm run start:dev  # Runs NestJS on port 5050
```

### 3. Frontend Client Setup
```bash
cd client
npm install
npm run dev        # Runs React Vite server
```

---

## Deployment Note
- Deployed on Vercel / Railway with environment-based `DATABASE_URL` configuration.

