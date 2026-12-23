# Innovation Sandbox

[![CI](https://github.com/Misimioluwa/innovation-sandbox-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Misimioluwa/innovation-sandbox-api/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111827)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

An independent full-stack innovation management platform where team members can pitch ideas, discover and filter submissions, cast single-vote endorsements, and track review statuses through an admin workflow.

Built with **React**, **TypeScript**, **Node.js**, **Express**, **PostgreSQL**, **Docker**, and **GitHub Actions**.

> For a deeper walkthrough of the design trade-offs, security decisions, and lessons learned, see the [Engineering Case Study](docs/CASE_STUDY.md).

---

## Business Problem & Proposed Solution

In many organisations, product and engineering ideas are scattered across chat threads, documents, and ad-hoc meetings. Good suggestions lose visibility, there is no transparent way to gauge peer interest, and status updates are rarely communicated back to contributors.

**Innovation Sandbox** models a structured alternative:
- Any team member can browse existing ideas, search by keyword, filter by category or workflow status, and sort by community support.
- Authenticated users can submit new ideas, edit or delete their own submissions, and upvote ideas once per user.
- Administrators can moderate submissions and transition ideas through a defined lifecycle (`Submitted` -> `Under Review` -> `Approved` / `Rejected` -> `Completed`).

---

## Motivation

Coming from a background in cloud engineering, DevOps, and cybersecurity, I built the Innovation Sandbox as an independent personal project to strengthen my practical full-stack software engineering capabilities across the entire lifecycle:

- Designing a clean, layered TypeScript REST API (`routes -> middleware -> controllers -> services -> repositories`)
- Modelling relational data and enforcing transactional integrity in PostgreSQL
- Implementing authentication, role-based access control, and input validation from scratch
- Building a responsive React + TypeScript frontend integrated with the API
- Writing automated integration and security tests, containerising the full stack with Docker Compose, and automating verification with GitHub Actions

---

## Application Screenshots

### Dashboard, Search & Filtering
![Innovation Sandbox Dashboard](docs/screenshots/dashboard.png)

| Idea Detail & Admin Workflow | Submit a New Idea |
| :---: | :---: |
| ![Idea Detail and Admin Workflow](docs/screenshots/idea-detail-admin.png) | ![Submit a New Idea Modal](docs/screenshots/submit-idea.png) |

---

## Implemented Features

### Ideas & Discovery
- **Full CRUD lifecycle**: create, list, view, update, and delete ideas
- **SQL-backed search & filtering**: case-insensitive search across `title` and `description` (with `ILIKE` wildcard escaping), filter by `category` or `status`, and sort by `votes` descending
- **Server-controlled defaults & protected fields**: new ideas start with `votes = 0`, `status = "Submitted"`, and author identity (`submittedBy`, `userId`) derived strictly from the authenticated user; `PATCH` explicitly rejects `id`, `votes`, `submittedBy`, and `userId`

### Authentication & Authorisation
- **Argon2 password hashing** with a minimum 15-character password policy
- **Stateless HS256 JWT authentication** requiring a 256-bit (64-hex-character) secret, 1-hour expiry, and `issuer`/`audience` claim verification
- **Ownership & role-based authorisation**: only an idea's owner or an `admin` can edit or delete it; only an `admin` can change an idea's `status`
- **Fresh role lookup**: `authenticate` middleware loads the user record from PostgreSQL on each request so role changes take effect immediately

### Transactional Voting
- **One vote per user per idea**, enforced at both the database layer (`PRIMARY KEY (idea_id, user_id)` on `idea_votes`) and application layer (`BEGIN` / `SELECT ... FOR UPDATE` / `ON CONFLICT DO NOTHING` / `COMMIT`)
- Prevents race conditions under concurrent duplicate requests (verified via concurrent `Promise.all` integration test)

### React Frontend
- Responsive React + TypeScript + Tailwind CSS UI with live API health indicator, summary statistics, debounced search, category/status filters, and top-voted sorting
- Sign In / Register modal (with live 15+ character indicator and auto-login after registration) and persistent session validation via `GET /api/auth/me`
- Role-aware controls: edit/delete actions appear only for idea owners and admins; workflow status controls appear only for admins

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, Lucide icons |
| **Backend** | Node.js 22 (ESM), TypeScript (strict), Express 5 |
| **Database** | PostgreSQL 16, `pg` connection pooling, parameterised SQL |
| **Security** | Argon2 (`argon2`), JWT (`jsonwebtoken`), custom input validation |
| **Testing** | Node.js built-in test runner (`node:test`, `node:assert/strict`), Supertest |
| **DevOps & Delivery** | Multi-stage Dockerfiles, Nginx reverse proxy, Docker Compose, GitHub Actions |

---

## Architecture

### System Overview

```mermaid
flowchart LR
    Browser["Browser (React + Tailwind SPA)"]
    Nginx["web container (Nginx :8080 -> :80)"]
    API["api container (Express + TS :3000)"]
    DB[("db container (PostgreSQL 16 :5432)")]

    Browser -->|"GET / (static assets)"| Nginx
    Browser -->|"/api/* and /health"| Nginx
    Nginx -->|"Reverse proxy (Docker DNS api:3000)"| API
    API -->|"Parameterised SQL & Transactions (db:5432)"| DB
```

### Backend Layered Architecture

```mermaid
flowchart TD
    Routes["Routes (auth.routes.ts, idea.routes.ts)"]
    Middleware["Middleware (authenticate, authorizeIdeaManagement)"]
    Controllers["Controllers (request validation, HTTP status mapping)"]
    Services["Services (business rules, Argon2, JWT, defaults)"]
    Repositories["Repositories (parameterised SQL, transactions)"]
    Database[("PostgreSQL")]

    Routes --> Middleware --> Controllers --> Services --> Repositories --> Database
```

### Repository Structure

```text
innovation-sandbox-api/
├── .github/workflows/ci.yml      # CI pipeline (backend tests, frontend build, Docker builds)
├── database/schema.sql           # Relational schema (users, ideas, idea_votes)
├── docs/CASE_STUDY.md            # Engineering case study & design rationale
├── frontend/                     # React + TypeScript + Tailwind SPA
│   ├── Dockerfile                # Multi-stage Vite build -> Nginx runtime
│   ├── nginx.conf                # SPA fallback + reverse proxy to api:3000
│   └── src/
│       ├── api/                  # Typed fetch client, auth & ideas API modules
│       ├── components/           # Navbar, FilterBar, StatsBar, IdeaCard, Modals, Toast
│       ├── context/              # AuthContext (JWT storage + /api/auth/me bootstrap)
│       └── types/                # Frontend TypeScript interfaces aligned with backend
├── src/                          # Express + TypeScript backend
│   ├── config/                   # PostgreSQL Pool (switches DB when NODE_ENV=test)
│   ├── controllers/              # HTTP request validation & response formatting
│   ├── middleware/               # JWT authentication & owner/admin authorisation
│   ├── models/                   # Domain interfaces & UpdateIdeaInput/VoteResult types
│   ├── repositories/             # Parameterised SQL queries & transactional voting
│   ├── routes/                   # Route definitions grouped by access level
│   ├── services/                 # Business logic (hashing, token issuing, defaults)
│   ├── tests/                    # 39 integration & security tests (node:test + supertest)
│   ├── types/                    # Express Request augmentation (`req.user`)
│   └── utils/                    # Validation type guards & JWT sign/verify helpers
├── Dockerfile                    # Multi-stage backend build (non-root node user + healthcheck)
├── compose.yaml                  # Full-stack orchestration (db + api + web)
├── tsconfig.json                 # Strict TypeScript config (includes tests for typecheck)
└── tsconfig.build.json           # Production compile config (excludes src/tests)
```

---

## API Endpoints

### System & Authentication

| Method | Endpoint | Access | Description | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Service health check | `200` |
| `POST` | `/api/auth/register` | Public | Register a new user (`role` defaults to `user`) | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Public | Authenticate and receive `{ accessToken, user }` | `200`, `400`, `401` |
| `GET` | `/api/auth/me` | Authenticated | Return the currently authenticated public user | `200`, `401` |

### Ideas & Voting

| Method | Endpoint | Access | Description | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/ideas` | Public | List ideas (`?search=`, `?category=`, `?status=`, `?sort=votes`) | `200`, `400` |
| `GET` | `/api/ideas/:id` | Public | Fetch a single idea by positive integer ID | `200`, `400`, `404` |
| `POST` | `/api/ideas` | Authenticated | Create a new idea (`title`, `description`, `category`) | `201`, `400`, `401` |
| `PATCH` | `/api/ideas/:id` | Owner or Admin | Update `title`, `description`, `category` (`status` is **Admin only**) | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/ideas/:id` | Owner or Admin | Delete an idea | `204`, `400`, `401`, `403`, `404` |
| `POST` | `/api/ideas/:id/vote` | Authenticated | Cast a single vote on an idea | `200`, `400`, `401`, `404`, `409` |

---

## Database Design

Defined in [`database/schema.sql`](database/schema.sql):

```mermaid
erDiagram
    users ||--o{ ideas : submits
    users ||--o{ idea_votes : casts
    ideas ||--o{ idea_votes : receives

    users {
        int id PK
        varchar name
        varchar email UK
        text password_hash
        varchar role "user | admin"
        timestamptz created_at
    }

    ideas {
        int id PK
        varchar title
        text description
        varchar submitted_by
        varchar category
        int votes "CHECK >= 0"
        varchar status "Submitted | Under Review | Approved | Rejected | Completed"
        int user_id FK "ON DELETE RESTRICT"
        timestamptz created_at
    }

    idea_votes {
        int idea_id PK, FK "ON DELETE CASCADE"
        int user_id PK, FK "ON DELETE RESTRICT"
        timestamptz created_at
    }
```

Key integrity constraints:
- `users.email` has a `UNIQUE` constraint and registration uses `ON CONFLICT (email) DO NOTHING` to handle duplicate emails cleanly without race conditions.
- `ideas.status` and `users.role` are constrained with `CHECK` clauses; `ideas.votes` enforces `votes >= 0`.
- `idea_votes` uses a composite primary key `(idea_id, user_id)` with `ON DELETE CASCADE` from `ideas` so deleting an idea cleans up its vote records automatically.

---

## Authentication, Authorisation & Security Considerations

- **Password Storage**: Passwords are hashed with **Argon2** (`argon2.hash`) and verified with `argon2.verify`. `passwordHash` is explicitly excluded from all API responses (verified in integration tests).
- **JWT Verification**: Tokens are signed using `HS256` with a mandatory 64-hex-character (256-bit) `JWT_SECRET` validated at startup. Verification pins `algorithms: ["HS256"]`, `issuer`, `audience`, and validates `sub` and `exp`.
- **Generic Login Failure**: Both unknown emails and wrong passwords return `401 Invalid email or password` to reduce account enumeration.
- **Role Escalation Prevention**: `/api/auth/register` never accepts a `role` field; users always default to `'user'`. Promoting an admin is an explicit database operation:
  ```sql
  UPDATE users SET role = 'admin' WHERE email = 'user@example.com';
  ```
- **SQL Injection & Wildcard Safety**: All SQL queries use parameterised `$1..$n` placeholders, and `ILIKE` search patterns escape `\`, `%`, and `_` characters.
- **Input & Payload Hardening**: Strict plain-object body checks, digits-only positive ID parsing, max field lengths (`FIELD_LIMITS`), protected update field rejection, and clean `400` JSON responses for malformed JSON payloads.
- **Container Hardening**: Backend runs as the non-root `node` user in a minimal multi-stage image with no TypeScript compiler or test dependencies; `.dockerignore` prevents `.env` secrets from entering build contexts.

> **Production readiness note**: This is an independent learning/portfolio project. Before a public production deployment, additional hardening such as HTTP rate limiting, security headers (`helmet`), `httpOnly` cookie/refresh-token flows, CORS allowlisting, and structured audit logging would be added (see [Future Improvements](#future-improvements)).

---

## Running with Docker Compose (Recommended)

### Prerequisites
- Docker & Docker Compose

### 1. Configure Environment Variables

```bash
cp .env.example .env
```

Generate a 64-hex-character `JWT_SECRET` and place it in `.env`:

```bash
openssl rand -hex 32
```

### 2. Build and Start the Full Stack

```bash
docker compose up -d --build
```

Docker Compose starts three services in dependency order:
1. **`db`** (`postgres:16`) — waits for `pg_isready` healthcheck and auto-applies `database/schema.sql` on a fresh volume.
2. **`api`** (Express + compiled TypeScript) — connects to `db:5432` and exposes `/health` on `http://localhost:3000` (override with `API_PORT=3001` if port 3000 is busy).
3. **`web`** (React bundle served by Nginx) — waits for `api` to be healthy and serves the application at **`http://localhost:8080`** (proxying `/api/` and `/health` internally to `api:3000`).

### 3. Verify & Stop

```bash
docker compose ps
curl http://localhost:8080/health
docker compose down
```

---

## Local Development Setup

### Prerequisites
- Node.js 22+
- PostgreSQL 16 (you can start only the database container with `docker compose up -d db`)

### 1. Install Dependencies

```bash
npm install
npm install --prefix frontend
```

### 2. Prepare Databases & Schema

Create `.env` from `.env.example` (with a valid 64-hex-char `JWT_SECRET`), start PostgreSQL, and apply the schema to both `innovation_sandbox` and `innovation_sandbox_test`:

```bash
docker compose up -d db
docker exec -i innovation-sandbox-db psql -U postgres -d innovation_sandbox < database/schema.sql
docker exec -i innovation-sandbox-db psql -U postgres -c "CREATE DATABASE innovation_sandbox_test;"
docker exec -i innovation-sandbox-db psql -U postgres -d innovation_sandbox_test < database/schema.sql
```

### 3. Start Backend & Frontend Dev Servers

In two terminals:

```bash
# Terminal 1 — Express API (port 3000 with hot reload)
npm run dev

# Terminal 2 — React + Vite dev server (port 5173, proxies /api and /health to :3000)
npm run dev --prefix frontend
```

Open **`http://localhost:5173`**.

---

## Automated Testing

The backend includes **39 integration and security tests** in [`src/tests/idea.api.test.ts`](src/tests/idea.api.test.ts) using Node.js's built-in test runner and Supertest against a real PostgreSQL test database.

```bash
npm run typecheck
npm test
```

What the suite verifies:
- **Test DB isolation guard**: every `beforeEach` asserts `SELECT current_database()` equals `innovation_sandbox_test` before truncating tables.
- **Public reads, search, filtering & sorting**: SQL `ILIKE` search, `%` wildcard escaping, category/status filtering, combined filter + vote sorting, and invalid parameter rejection.
- **Authentication**: registration (`201`), duplicate email (`409`), login (`200`), wrong password (`401`), invalid JWT (`401`), `/api/auth/me` (`200`), and confirmation that password hashes are never exposed in responses.
- **Authorisation**: unauthenticated write rejection (`401`), owner update/delete (`200`/`204`), non-owner update/delete rejection (`403`), regular user status change rejection (`403`), and admin status change (`200`).
- **Voting & concurrency**: first vote (`200`), duplicate vote (`409`), multi-user voting, and concurrent duplicate requests via `Promise.all` resolving to `[200, 409]` with an exact `+1` vote increment.

---

## GitHub Actions CI Pipeline

Defined in [`.github/workflows/ci.yml`](.github/workflows/ci.yml), running automatically on pushes and pull requests to `main`:

1. **`backend-test`**: launches a `postgres:16` service container, installs dependencies with `npm ci`, runs `npm run typecheck` and `npm run build`, applies `database/schema.sql`, and executes all 39 integration/security tests.
2. **`frontend-build`** *(parallel)*: installs `frontend/` dependencies, runs `tsc -b --noEmit`, and runs `vite build`.
3. **`docker-build`** *(gated by `needs: [backend-test, frontend-build]`)*: verifies both backend and frontend Dockerfiles build cleanly using Docker Buildx with GitHub Actions layer caching.

Workflow hardening includes `permissions: contents: read` (least privilege) and `concurrency` cancellation to avoid wasted runs on rapid pushes.

---

## AI-Assisted Development Approach

Throughout this project I used AI tools intentionally as a **learning, debugging, and code-review partner** rather than a black-box code generator:
- Designing and iterating on architecture, SQL transactions, and error handling while reviewing and testing every change locally.
- Using AI to critique edge cases (such as `ILIKE` wildcard escaping, concurrent vote race conditions, non-admin status update ordering, and multi-stage Docker caching).
- Taking ownership of verifying behaviour against real PostgreSQL databases, automated tests, and containerised builds — and ensuring I can explain every layer of the codebase independently.

---

## Technical Challenges & Lessons Learned

1. **Preventing race conditions in voting**: A naive `SELECT` followed by `INSERT` and `UPDATE` allows concurrent requests from the same user to double-vote. Combining a PostgreSQL transaction (`BEGIN` / `SELECT ... FOR UPDATE`), a composite primary key on `idea_votes`, and `ON CONFLICT DO NOTHING` guarantees atomic single-vote enforcement — verified with a `Promise.all` concurrency test.
2. **Schema drift between code and local containers**: Adding `user_id` and `idea_votes` to `database/schema.sql` caused `500` errors on existing Docker volumes because Postgres's `/docker-entrypoint-initdb.d/` only executes on brand-new volumes. Applying idempotent DDL (`IF NOT EXISTS`) resolved this and highlighted why production apps adopt versioned migration tools.
3. **Separating ownership from admin privileges**: Letting owners edit their own ideas while blocking them from modifying `status` required splitting coarse route-level ownership checks (`authorizeIdeaManagement`) from field-level role checks (`req.user?.role !== "admin"`) and tightening TypeScript types (`UpdateIdeaInput`).
4. **Optimising multi-stage Docker builds**: Running `npm ci` once in the builder stage followed by `npm prune --omit=dev` avoided duplicate registry downloads, kept devDependencies out of the runtime image, and cut rebuild times significantly.

---

## Future Improvements

Planned next steps (not yet implemented):
- **Versioned database migrations** (e.g., `node-pg-migrate`, Drizzle, or Prisma) instead of a single `schema.sql` file
- **Security hardening**: rate limiting on `/api/auth/*`, `helmet` HTTP security headers, and `httpOnly` cookie + refresh-token session management
- **Frontend automated testing**: component tests (Vitest + React Testing Library) and end-to-end tests (Playwright) in CI
- **Product enhancements**: vote toggling (unvote), pagination on `GET /api/ideas`, idea comments/discussion threads, and persisted "already voted" state returned by the API on page reload
- **Observability**: structured JSON logging and request correlation IDs
