<div align="center">
  <img src="docs/assets/hero-banner.svg" alt="Scruple Health Banner" width="100%" />

  <br /><br />

  <img src="docs/assets/typing-tagline.svg" alt="Scruple Health animated tagline" width="820" />

  <p>
    <img src="https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/MongoDB-7.0%20Replica%20Set-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0B1220" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Flutter-3.x-02569B?style=flat-square&logo=flutter&logoColor=white" alt="Flutter" />
    <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
  </p>

  <p>
    <a href="#-architecture">Architecture</a> ·
    <a href="#-key-features">Features</a> ·
    <a href="#-api-reference">API Reference</a> ·
    <a href="#-getting-started">Getting Started</a> ·
    <a href="#-security">Security</a> ·
    <a href="#-testing">Testing</a>
  </p>
</div>

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</p>

## Overview

**Scruple Health** is a full-stack, multi-tenant pharmacy inventory and operations platform. It connects a **FastAPI** backend and **MongoDB** replica-set ledger with a **React 19** management portal for owners and managers, plus a **Flutter** mobile app for staff barcode scanning and rapid stock updates.

### Monorepo Layout

```text
Scruple-Health/
├── backend/              # FastAPI + Motor/PyMongo API, Argon2/JWT auth, tests
├── web/                  # React 19 + Vite + TypeScript + Tailwind v4 portal
├── mobile/               # Flutter staff app (barcode scanner + secure session)
├── docs/assets/          # Self-contained animated SVG assets for documentation
└── docker-compose.yml    # Local MongoDB 7.0 replica set + FastAPI stack
```

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</p>

## 🏗 Architecture

Both clients communicate directly with the unified `/api/v1` FastAPI backend, which enforces strict tenant isolation (`pharmacy_id`), role-based access control, and idempotent stock movements backed by MongoDB replica-set schema validation and indexes.

```mermaid
flowchart LR
    Web["Web Portal\n(React 19 + Vite + TanStack Query)"] -->|HTTPS + Bearer JWT| API["Scruple Health API\n(FastAPI + Pydantic v2)"]
    Mobile["Staff Mobile App\n(Flutter + mobile_scanner)"] -->|HTTPS + Bearer JWT\n+ Idempotency-Key| API
    API -->|Motor async driver| DB[("MongoDB 7.0\nReplica Set (rs0)")]
    API -.->|BSON Schema\n& Unique Indexes| DB
```

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</p>

## ✨ Key Features

| Module | Capabilities |
| --- | --- |
| **Multi-Tenant Tenancy** | Pharmacy registration, strict tenant-scoped queries bound to BSON `ObjectId` `pharmacy_id`, soft deletes, and member management |
| **Role-Based Access Control** | Enforced roles: `Owner`, `Manager`, `Pharmacist`, and `Technician` |
| **Product Catalog** | Unique tenant-scoped `sku` and `barcode` partial indexes, instant barcode lookup, search & filtering |
| **Atomic Stock Ledger** | Inventory movements with `Idempotency-Key` protection against duplicate writes, daily movement summaries, and reorder watchlists |
| **Web Portal (`web/`)** | Dashboard KPIs, inventory & movements tables, staff & pharmacy settings, account password updates, Zod-validated forms, and landing page |
| **Mobile App (`mobile/`)** | Camera barcode capture (`mobile_scanner`), quick stock adjustments, activity log, and encrypted token storage (`flutter_secure_storage`) |

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</p>

## 🔌 API Reference

All feature routes are mounted under `/api/v1`.

### System
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Service banner and status check |
| `GET` | `/health` | Database connectivity and replica-set status |

### Authentication
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register-pharmacy` | Register a new pharmacy tenant and owner account |
| `POST` | `/api/v1/auth/login` | Authenticate user and issue JWT (max 24h) |
| `GET` | `/api/v1/auth/me` | Return authenticated user profile |
| `POST` | `/api/v1/auth/change-password` | Update current user password |

### Pharmacies & Tenancy
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/pharmacies` | List pharmacies bound to the current user |
| `GET` | `/api/v1/pharmacies/{pharmacy_id}` | Retrieve pharmacy details |
| `PATCH` | `/api/v1/pharmacies/{pharmacy_id}` | Update pharmacy contact details |
| `POST` | `/api/v1/pharmacies/{pharmacy_id}/members` | Add staff member to the pharmacy |
| `GET` | `/api/v1/pharmacies/{pharmacy_id}/members` | List pharmacy members |
| `DELETE` | `/api/v1/pharmacies/{pharmacy_id}/members/{member_id}` | Remove/deactivate a member |

### Products & Inventory
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/v1/pharmacies/{pharmacy_id}/products` | Create product SKU/barcode entry |
| `GET` | `/api/v1/pharmacies/{pharmacy_id}/products` | List/search pharmacy products |
| `GET` | `/api/v1/pharmacies/{pharmacy_id}/products/barcode/{barcode}` | Lookup product by barcode |
| `GET` | `/api/v1/pharmacies/{pharmacy_id}/products/{product_id}` | Get product by ID |
| `PATCH` | `/api/v1/pharmacies/{pharmacy_id}/products/{product_id}` | Update product metadata |
| `DELETE` | `/api/v1/pharmacies/{pharmacy_id}/products/{product_id}` | Soft-delete product |
| `POST` | `/api/v1/pharmacies/{pharmacy_id}/inventory/movements` | Record stock movement (supports `Idempotency-Key`) |
| `GET` | `/api/v1/pharmacies/{pharmacy_id}/inventory/movements` | List stock movement ledger |
| `GET` | `/api/v1/pharmacies/{pharmacy_id}/inventory/movements/summary` | Daily aggregated movement summary |

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</p>

## 🚀 Getting Started

### Prerequisites
- **Python 3.12+** (backend)
- **Node.js 20+** and npm (web portal)
- **Flutter SDK 3.x** (mobile app)
- **Docker** (optional, for local MongoDB 7.0 replica set + backend)

### 1. Configure Environment Variables

Copy the example templates and fill in local values (never commit real `.env` files):

```bash
cp backend/.env.example backend/.env
cp web/.env.example web/.env
```

Generate a strong `JWT_SECRET_KEY` for `backend/.env`:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

> **Note:** In `web/.env`, all `VITE_*` variables are embedded in the public browser bundle. Only store public configuration such as `VITE_API_BASE_URL` and `VITE_CURRENCY_CODE` there.

### 2. Run Backend + MongoDB (Docker Compose)

```bash
docker compose up --build
```

The API runs at `http://localhost:8000` (interactive docs at `/docs`) with a local MongoDB 7.0 replica set (`rs0`) at `mongodb://localhost:27017`.

### 3. Run Backend Manually

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 4. Run Web Portal

```bash
cd web
npm install
npm run dev
```

### 5. Run Mobile Staff App

```bash
cd mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://localhost:8000/api/v1
```

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</p>

## 🔒 Security

- **Password hashing:** Argon2 (`argon2-cffi`) with transparent legacy bcrypt verification and automatic rehash on login.
- **JWT authentication:** Short-lived bearer tokens (capped at 24h / `1440` min) with unique `jti` claims.
- **Startup guardrails:** When `ENVIRONMENT=production`, [`backend/app/core/config.py`](backend/app/core/config.py) enforces a 32+ character non-placeholder `JWT_SECRET_KEY` and rejects `localhost` `MONGO_URI` values.
- **Secret hygiene:** `.env`, keystores, certificates, `service-account*.json`, and `key.properties` are ignored at the repository root and in subproject `.gitignore` files.
- **Tenant & schema integrity:** MongoDB `$jsonSchema` validators enforce BSON `ObjectId` foreign keys and allowed roles.

<p align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</p>

## 🧪 Testing

```bash
# Backend (FastAPI + mongomock-motor)
cd backend && pip install -r requirements-dev.txt && pytest

# Web (TypeScript build, lint, Vitest)
cd web && npm run lint && npm test && npm run build

# Mobile (Flutter widget & unit tests)
cd mobile && flutter test
```

## ☁️ Deployment

- **Backend (`backend/vercel.json`):** Serverless Python entrypoint at `api/index.py` with `ENVIRONMENT=production`. Set `MONGO_URI`, `DB_NAME`, `JWT_SECRET_KEY`, and `CORS_ORIGINS` as project environment variables in Vercel.
- **Web (`web/vercel.json`):** Vite SPA build (`npm run build` → `dist/`) with fallback rewrites to `/index.html`. Set `VITE_API_BASE_URL` and `VITE_CURRENCY_CODE` in Vercel.

<p align="center">
  <img src="docs/assets/footer-wave.svg" alt="" width="100%" />
</p>

<div align="center">
  <sub>Built with care for accurate, resilient pharmacy operations · <strong>Scruple Health</strong></sub>
</div>
