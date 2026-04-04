# Property Management Platform — Complete Guide

Single reference for the B2C Moroccan property-management MVP (landlords, tenants, rent, declarations, commissions). This document consolidates the former `README`, `START_HERE`, `QUICKSTART`, `PROJECT_SUMMARY`, `FILE_STRUCTURE`, `COMPLETION_CHECKLIST`, `TIPS_AND_IMPROVEMENTS`, and `docs/ARCHITECTURE`, `docs/DEPLOYMENT`, and `docs/API` material.

---

## Table of contents

1. [Overview](#1-overview)
2. [Tech stack](#2-tech-stack)
3. [Features](#3-features)
4. [Repository layout](#4-repository-layout)
5. [Local setup](#5-local-setup)
6. [Environment variables](#6-environment-variables)
7. [Demo data and test accounts](#7-demo-data-and-test-accounts)
8. [Using the application](#8-using-the-application)
9. [Architecture](#9-architecture)
10. [API reference](#10-api-reference)
11. [Deployment](#11-deployment)
12. [Deliverables checklist](#12-deliverables-checklist)
13. [Troubleshooting](#13-troubleshooting)
14. [Tips, roadmap, and extensions](#14-tips-roadmap-and-extensions)
15. [Security](#15-security)

---

## 1. Overview

The system lets **landlords** manage properties and tenants, track rent and issues, and see platform commission. **Tenants** see assigned properties, must submit **monthly declarations** before paying rent, can pay rent (with commission split shown), report issues, and get notifications. The platform applies a **configurable commission** (default 15%) on each payment.

**Backend:** FastAPI, SQLAlchemy, PostgreSQL, JWT + bcrypt.  
**Frontend:** React 18, Vite, Zustand, Axios.  
**Docs at runtime:** `http://localhost:8000/docs` (Swagger).

---

## 2. Tech stack

| Area | Technology |
|------|------------|
| Frontend | React 18, Zustand, Vite |
| Backend | FastAPI, SQLAlchemy 2.x |
| Database | PostgreSQL (local, Vercel Postgres, Supabase, etc.) |
| Auth | JWT, bcrypt (via passlib) |
| Deployment (typical) | Vercel (frontend), Render / Railway / Fly.io (backend) |

---

## 3. Features

**Landlords:** CRUD properties, assign tenants, dashboards, payments/issues, commission visibility.  
**Tenants:** Mandatory monthly declarations, rent payment flow, issues, notifications, history.  
**Platform:** Commission calculation, notifications, payment records, audit trail for declarations.

**Important rules:**

- **Monthly declaration** must exist for the payment month before `POST /payments/` succeeds.
- **Commission:** `COMMISSION_RATE` in `.env` (e.g. `0.15` = 15%). Example: rent 5000 → commission 750, landlord net 4250.

---

## 4. Repository layout

```
landlord/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI app
│   │   ├── models/           # SQLAlchemy models
│   │   ├── schemas/          # Pydantic schemas
│   │   ├── routers/          # auth, properties, payments, declarations, issues, notifications, dashboard
│   │   ├── services/         # business logic
│   │   └── core/             # config.py, security.py, database.py
│   ├── requirements.txt
│   ├── .env / .env.example
│   └── seed_demo_data.py     # demo seed (idempotent reset + insert)
├── frontend/
│   ├── src/
│   │   ├── pages/            # Home, auth, dashboards, properties, detail, declarations, payments
│   │   ├── components/       # Navbar, etc.
│   │   ├── services/         # API client
│   │   ├── context/          # Zustand store
│   │   ├── App.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   └── .env / .env.example
└── docs/                     # original split docs (optional; this file supersedes for reading)
```

**Entry points:** `backend/app/main.py`, `frontend/src/App.jsx`.

---

## 5. Local setup

**Prerequisites:** Python 3.9+, Node 16+, PostgreSQL 12+ (`python --version`, `node --version`, `psql --version`).

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
createdb property_mgmt     # if it does not exist
```

Copy `backend/.env.example` to `backend/.env` and set **`DATABASE_URL`** (see below). Start the API:

```bash
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- API: `http://localhost:8000`  
- Swagger: `http://localhost:8000/docs`  
- Health: `curl http://localhost:8000/health`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

- App: `http://localhost:3000` (or the port Vite prints).

### Seed demo data (optional)

```bash
cd backend
source venv/bin/activate
python seed_demo_data.py
```

The seed script resets demo-related rows and re-inserts sample landlords, tenants, properties, leases, declarations, payments, and issues.

---

## 6. Environment variables

### Backend `.env`

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT signing secret (use a strong random value in production) |
| `COMMISSION_RATE` | e.g. `0.15` |
| `CORS_ORIGINS` | JSON list of allowed origins, e.g. `["http://localhost:3000"]` |
| `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT settings |

**PostgreSQL URL examples:**

- Typical Linux / cloud: `postgresql://postgres:YOUR_PASSWORD@localhost:5432/property_mgmt`
- **macOS Homebrew Postgres** often uses your **macOS username** as the DB superuser (not `postgres`). Example: `postgresql://yourname@localhost:5432/property_mgmt` if peer/trust auth allows it.

Match the URL to whatever roles and passwords exist on your machine.

### Frontend `.env`

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Backend base URL, e.g. `http://localhost:8000` |

---

## 7. Demo data and test accounts

After `python seed_demo_data.py`:

| Role | Email | Password |
|------|--------|----------|
| Landlord 1 | `landlord@example.com` | `password123` |
| Landlord 2 | `landlord2@example.com` | `password123` |
| Tenant 1 | `tenant@example.com` | `password123` |
| Tenant 2 | `tenant2@example.com` | `password123` |

---

## 8. Using the application

**Fresh start (no seed):** Sign up as landlord → create property → sign up tenant → landlord assigns tenant → tenant opens property → **monthly declaration** → **pay rent** → check dashboards.

**With seed:** Log in as landlord or tenant and explore dashboards, properties, payments, and issues.

**Demo ideas:** Show landlord stats and commission; switch to tenant, show declaration then payment; open Swagger for API calls.

---

## 9. Architecture

### High-level diagram

```
React (Vite)  --HTTPS-->  FastAPI  --SQL-->  PostgreSQL
```

### Database (main entities)

| Table | Role |
|-------|------|
| `users` | Auth, role (landlord / tenant / admin) |
| `landlord_profiles`, `tenant_profiles` | Role-specific rows |
| `properties` | Listings |
| `leases` | Links tenant to property + rent |
| `payments` | Amounts, commission split, month, status |
| `commissions` | Platform commission records (where used) |
| `monthly_declarations` | Mandatory pre-payment declarations |
| `issue_declarations` | Maintenance issues |
| `documents` | Lease files (schema ready) |
| `notifications` | In-app notifications |
| `platform_config` | Key/value settings |

### Commission flow

1. Tenant submits declaration for month M.  
2. Tenant pays rent for month M.  
3. Backend computes commission = amount × `COMMISSION_RATE`, landlord share = remainder.  
4. Rows stored on `payments` (and related commission tracking as implemented).

### Security model

JWT in `Authorization: Bearer <token>`. Routers use role checks (landlord vs tenant). Passwords hashed with bcrypt.

---

## 10. API reference

**Base URL:** `http://localhost:8000` (local) or your deployed API URL.

**Auth header (except signup/login):** `Authorization: Bearer <token>`

### Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/signup` | Register (`role`: `landlord` or `tenant`; optional `cin` for landlords) |
| POST | `/auth/login` | Returns `access_token`, `user_id`, `role` |
| GET | `/auth/me` | Current user |

### Properties

| Method | Path | Description |
|--------|------|-------------|
| GET/POST | `/properties/` | List / create (landlord) |
| GET/PUT/DELETE | `/properties/{id}` | Get / update / delete |
| POST | `/properties/{id}/assign-tenant` | Create lease (tenant id, rent, dates) |
| GET | `/properties/{id}/tenants` | Leases / tenants for property |

### Payments

| Method | Path | Description |
|--------|------|-------------|
| POST | `/payments/` | Pay rent (`lease_id`, `amount`, `month`) — requires declaration |
| GET | `/payments/{lease_id}` | History |
| GET | `/payments/check-declaration/{lease_id}/{month}` | Declaration exists? |

### Declarations

| Method | Path | Description |
|--------|------|-------------|
| POST | `/declarations/monthly` | Submit declaration (property_id, lease_id, month, booleans, acknowledgement) |
| GET | `/declarations/monthly/{lease_id}` | All for lease |
| GET | `/declarations/monthly/{lease_id}/{month}` | One month |

### Issues

| Method | Path | Description |
|--------|------|-------------|
| POST | `/issues/` | Report issue (category, urgency, optional `image_url`) |
| GET | `/issues/property/{property_id}` | List for property |
| GET | `/issues/{issue_id}` | Detail |
| PUT | `/issues/{id}` | Update status (e.g. `in_progress`, `resolved`) |

### Notifications

| Method | Path | Description |
|--------|------|-------------|
| GET | `/notifications/?limit=50` | List |
| PUT | `/notifications/{id}/read` | Mark read |
| GET | `/notifications/unread/count` | Unread count |

### Dashboard

| Method | Path | Description |
|--------|------|-------------|
| GET | `/dashboard/landlord` | Landlord stats |
| GET | `/dashboard/tenant` | Tenant stats |
| GET | `/dashboard/earnings` | Platform commission stats |

### HTTP status codes

200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 500 Server Error.

**Detailed JSON examples:** use **Swagger** (`/docs`) or the original `docs/API.md` in the repo if you need copy-paste bodies.

### Example curl (login + dashboard)

```bash
curl -s -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"landlord@example.com","password":"password123"}'

# Use access_token from response:
curl -s http://localhost:8000/dashboard/landlord \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 11. Deployment

### Checklist before production

- Strong `SECRET_KEY`
- Production `DATABASE_URL`
- `CORS_ORIGINS` = your frontend origin(s) (include `https://`)
- Frontend `VITE_API_URL` = public API URL
- Optional: Stripe, AWS S3 vars if you add those features

### Frontend (Vercel)

- Project root: `frontend` (or monorepo with root set to `frontend`)
- Build: `npm run build`
- Output: `dist` (confirm in `vite.config.js`)
- Env: `VITE_API_URL=https://your-api.example.com`

CLI: `npm i -g vercel && cd frontend && vercel --prod`

### Backend (Render / Railway / Fly.io)

- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT` (Render often sets `PORT`; adjust to platform docs)
- Set the same env vars as local, plus production DB URL

### Database

Create a managed Postgres instance (Vercel Postgres, Supabase, Neon, etc.), set `DATABASE_URL`. Tables are created on first run via SQLAlchemy `create_all` in this MVP (for production, prefer **Alembic** migrations — see `docs/DEPLOYMENT.md` for Alembic sketch).

### Health check

`GET /health` should return `{"status":"healthy"}`.

---

## 12. Deliverables checklist

Summarized from the project checklist:

- **Backend:** REST API, JWT, RBAC, models/schemas/routers/services, commission + payments + declarations + issues + notifications + dashboards, Swagger.
- **Frontend:** Auth, landlord/tenant dashboards, properties CRUD flow, declarations, payments, issues, Zustand, protected routes.
- **Database:** PostgreSQL schema with users, profiles, properties, leases, payments, declarations, issues, notifications, documents, commissions, platform_config where applicable.
- **Ops:** `.env.example`, seed script, deployment instructions.

**Not in scope for the base MVP (typical):** real Stripe charges, email/SMS, S3 uploads, mobile app, full admin panel.

---

## 13. Troubleshooting

| Symptom | What to check |
|---------|----------------|
| Database connection refused | Postgres running? `pg_isready` / `psql -l`. `DATABASE_URL` host/port/user/password/database name. |
| `role "X" does not exist` | URL username must be a real PostgreSQL role (on Mac Homebrew, often your OS user, not `user` or sometimes not `postgres`). |
| Duplicate email on seed | Re-run seed after pulling latest; the script is intended to truncate and reseed (if your clone includes that). |
| CORS errors in browser | Backend `CORS_ORIGINS` must include your frontend origin exactly (scheme + host + port). |
| 401 on API | Bearer token present? Expired? Login again. |
| Frontend “API error” | Backend up? `VITE_API_URL` correct? |
| Port in use | Change uvicorn port or Vite `server.port` in `vite.config.js`. |
| Module errors | `pip install -r requirements.txt` / `npm install`; clear `node_modules` and reinstall if needed. |

**Reset database (destructive):** `dropdb property_mgmt && createdb property_mgmt`, then restart backend and seed again.

---

## 14. Tips, roadmap, and extensions

**Quick wins:** password reset, profile edit, property images, city search, issue filters, CSV export of payments.

**Roadmap (typical):** Stripe, email (SendGrid/SES), S3 documents, Redis caching, rate limiting (e.g. Slowapi), Celery for reminders, React Native client, analytics.

**Adding a feature:** add model → schema → router → register router in `main.py`; follow existing patterns.

**Performance:** index foreign keys and filtered columns; paginate large lists in production.

**Learning links:** [FastAPI](https://fastapi.tiangolo.com), [SQLAlchemy](https://docs.sqlalchemy.org), [Vite](https://vitejs.dev), [Vercel](https://vercel.com/docs), [Render](https://render.com/docs).

---

## 15. Security

- JWT expiry configured via settings.
- Passwords hashed (bcrypt).
- Secrets in environment variables, not in code.
- ORM parameterization reduces SQL injection risk.
- CORS restricted to configured origins.
- For production: HTTPS, strong secrets, rate limiting, monitoring, and regular dependency updates.

---

## License and usage

Provided for demonstration and educational purposes (hackathon / portfolio). Adapt license text if you fork for production.

---

*End of consolidated guide. For interactive API exploration, prefer `http://localhost:8000/docs` when the backend is running.*
