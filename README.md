# Rentify — Zero-Brokerage Verified Rental Marketplace & Operations Ecosystem

**Rentify** is a unified full-stack **Next.js (App Router) + TypeScript + SQLite** platform built around a **"Trust First"** philosophy. Inspired by **NoBroker** (zero brokerage), **Airbnb** (verified discovery & clear pricing), and **Razorpay** (transparent rent ledgers & HRA receipts), it connects **Tenants**, **Owners**, **Field Inspectors**, **Service Providers**, and **Admins** in a single codebase.

---

## Problem Statement & Mindset

Traditional renting breaks down across three gaps:
1. **Ghost listings & broker opacity** → Every new owner listing enters `PENDING_INSPECTION` until a Field Inspector conducts an on-site audit and certifies it (`AVAILABLE`).
2. **Rent & deposit ambiguity** → Monthly rent invoices, UPI/Card/NetBanking checkouts, and printable HRA receipts live in a persistent ledger.
3. **Maintenance black holes** → Structured SLA work orders route from Tenant → Admin/Owner → Service Provider with real-time Server-Sent Events (`/api/events`).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **Database:** Built-in Node.js SQLite (`node:sqlite` → `data/rentify.db`, auto-seeded on first request)
- **Auth & Security:** `jose` HS256 JWT + `bcryptjs` password hashing + Email OTP endpoints
- **Real-time Updates:** Server-Sent Events (`/api/events`)

---

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The SQLite database (`data/rentify.db`) initializes and seeds automatically on the first API request with zero external database setup required.

---

## Seeded Role Accounts

| Role | Username | Password | Email |
| :--- | :--- | :--- | :--- |
| **Admin** | `arjun.admin` | `adminpassword` | `admin@rentify.com` |
| **Owner** | `priya.mehta` | `password123` | `owner@example.com` |
| **Tenant / Renter** | `amit.kumar` | `password123` | `tenant@example.com` |
| **Inspector** | `deepak.rao` | `password123` | `deepak.inspector@example.com` |
| **Service Provider** | `suresh.mistry` | `password123` | `suresh.service@example.com` |

---

## Key Routes

- `/` — Search-led Marketplace Home, Problem/Solution Narrative & 5-Role Switcher
- `/properties` & `/properties/[id]` — Filterable Verified Homes & Tour Request Workflow
- `/login` & `/signup` — Password, Email OTP, and 1-Click Role Launch
- `/dashboard` — Role-adaptive Workspace (`RENTER`, `OWNER`, `INSPECTOR`, `SERVICE`, `ADMIN`)
- `/payments` — Persistent Rent Ledger & Printable HRA Receipts
- `/lease` — Digital Leave & License Agreement with Persistent E-Signing
- `/api/*` — Full-stack Next.js Route Handlers backed by SQLite
