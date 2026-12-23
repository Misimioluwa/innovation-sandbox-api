# Engineering Case Study: Innovation Sandbox

**Project type:** Independent full-stack personal project  
**Repository:** [Misimioluwa/innovation-sandbox-api](https://github.com/Misimioluwa/innovation-sandbox-api)  
**Target competencies:** Full-stack TypeScript engineering (React, Node.js, Express, PostgreSQL), application security, automated testing, containerisation, and CI/CD

---

## 1. The Problem

Organisations frequently struggle to capture and prioritise internal ideas. Suggestions shared across chat channels or ad-hoc documents quickly disappear, colleagues cannot easily discover or endorse existing proposals, and submitters rarely receive visibility into whether an idea is under review, approved, or completed.

The goal of **Innovation Sandbox** was to design and build a clean, end-to-end web application that models how an organisation could collect ideas, let authenticated employees upvote proposals fairly, and allow administrators to manage review statuses.

---

## 2. Motivation

With prior experience in technology consulting, cloud engineering, and DevOps at Deloitte and current MSc Cyber Security studies at the University of Kent, I already understood infrastructure, automation, and security principles. I built this project independently to bridge the gap into **hands-on full-stack software engineering** — moving from provisioning and operating systems to designing APIs, writing relational SQL, managing frontend state in React, and testing software end to end.

---

## 3. Technical Approach

Rather than scaffolding a heavy framework with hidden magic, I intentionally chose a focused, transparent stack so every architectural boundary remained clear:

- **Backend**: Node.js + Express 5 + TypeScript (`strict: true`) with explicit `routes -> middleware -> controllers -> services -> repositories` separation.
- **Database**: PostgreSQL 16 accessed via parameterised SQL (`pg`), giving direct control over constraints, transactions, and query behaviour.
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 with a thin typed `fetch` wrapper and React Context for auth state.
- **Delivery**: Multi-stage Dockerfiles, Nginx reverse proxying, Docker Compose orchestration, and GitHub Actions CI.

---

## 4. Architecture & Design Decisions

### Layered Backend Separation
Splitting the API into distinct layers kept each module testable and easy to reason about:
- **Routes** declare HTTP paths and compose middleware chains by access tier (public read, authenticated write, owner/admin management).
- **Middleware** isolates cross-cutting concerns (`authenticate` for JWT verification and fresh DB user lookup; `authorizeIdeaManagement` for ownership/admin checks).
- **Controllers** validate inputs using reusable TypeScript type guards (`isPlainObject`, `isValidString`, `parsePositiveId`, `validEmail`, `validPass`) and map domain outcomes to HTTP status codes.
- **Services** own application rules (Argon2 hashing, JWT issuance, default values `votes: 0` and `status: "Submitted"`).
- **Repositories** encapsulate SQL queries and PostgreSQL transactions without leaking Express types into the data layer.

### Restricting Mutable Update Fields at Compile Time and Runtime
To prevent mass-assignment bugs on `PATCH /api/ideas/:id`:
- At compile time, `UpdateIdeaInput` is defined as `Partial<Pick<Idea, "title" | "description" | "category" | "status">>`, preventing services and repositories from ever accepting `id`, `votes`, `submittedBy`, or `userId`.
- At runtime, `updateIdea` explicitly rejects protected fields with `400`, and rejects any `status` modification by non-admins with `403`.

### Single-Origin Proxying in Dev and Production
- In local development, Vite proxies `/api` and `/health` to `http://localhost:3000`.
- In Docker Compose, Nginx serves the static React build and reverse-proxies `/api/` and `/health` to `http://api:3000` over Docker's internal network.

This keeps frontend API calls relative (`/api/ideas`), eliminates dev/prod URL drift, and avoids overly permissive CORS rules.

---

## 5. Implementation Challenges

### Atomic Single-Vote Enforcement Under Concurrency
Allowing each user to vote once per idea sounds simple until two requests arrive simultaneously. A non-transactional check-then-insert pattern suffers from a race condition where both requests observe zero prior votes and increment `ideas.votes` twice.

**Solution:**
1. Added an `idea_votes` join table with `PRIMARY KEY (idea_id, user_id)` and `ON DELETE CASCADE` from `ideas`.
2. Wrapped voting in `voteOnce()` using a dedicated client connection from `pool.connect()`:
   - `BEGIN`
   - `SELECT id FROM ideas WHERE id = $1 FOR UPDATE` (locks the row and returns `not_found` if missing)
   - `INSERT INTO idea_votes (idea_id, user_id) VALUES ($1, $2) ON CONFLICT (idea_id, user_id) DO NOTHING` (returns `already_voted` if `rowCount === 0`)
   - `UPDATE ideas SET votes = votes + 1 WHERE id = $1 RETURNING ...`
   - `COMMIT` (or `ROLLBACK` on early exit / error, releasing the client in `finally`)
3. Verified the fix with a concurrent `Promise.all` integration test asserting sorted HTTP statuses `[200, 409]` and an exact `+1` vote count.

### Keeping Existing Tests Aligned with Evolving Auth Rules
When authentication and ownership were introduced, existing integration tests needed realistic fixtures without slowing down the suite. Generating one Argon2 hash in `before()` and seeding three distinct personas (`Misimi` user, `John` user, `Sarah` admin) in `beforeEach()` kept the entire 39-test database suite executing in ~2 seconds.

### Multi-Stage Docker Build Efficiency
Running `npm ci` separately in builder and runtime stages initially doubled registry downloads and caused a network timeout on slower connections. Refactoring the backend Dockerfile to run `npm ci` once in `builder`, compile via `tsconfig.build.json` (excluding `src/tests`), and run `npm prune --omit=dev` before copying `node_modules` and `dist/` into the runtime stage cut build time and reduced the runtime dependency set from 150 to 107 packages.

---

## 6. Security Considerations

Applying cybersecurity fundamentals throughout the stack:
- **Credential protection**: Argon2 hashing, minimum 15-character password policy, and explicit assertions across `/register`, `/login`, and `/me` that password hashes are never returned.
- **Strict JWT validation**: startup check enforcing a 64-hex-character (256-bit) secret; verification restricts `algorithms: ["HS256"]`, `issuer`, `audience`, and validates numeric `sub` and `exp`.
- **Database-backed role checks**: `authenticate` fetches the public user record on each request so role changes or deleted accounts take effect immediately rather than waiting for token expiry.
- **Injection & wildcard defence**: 100% parameterised SQL plus explicit escaping of `\`, `%`, and `_` in `ILIKE` search queries.
- **Least-privilege runtime & CI**: non-root `USER node` in the backend container, `.dockerignore` excluding `.env`, and `permissions: contents: read` in GitHub Actions.

---

## 7. Testing Strategy

Instead of mocking the database and missing real SQL or constraint bugs, the test suite (`src/tests/idea.api.test.ts`) exercises the full Express app via Supertest against a real PostgreSQL `innovation_sandbox_test` database:
- **39 passing tests** covering health checks, search/filter/sort, CRUD validation, authentication (`201`, `409`, `200`, `401`), authorisation (`401`, `403`, owner vs non-owner vs admin), single-vote enforcement, concurrent voting, and password-hash non-exposure.
- **Safety guardrail**: `beforeEach` asserts `current_database() === 'innovation_sandbox_test'` before truncating tables so tests can never accidentally wipe a development database.

---

## 8. DevOps & Delivery Practices

- **Reproducible local & containerised environments**: `compose.yaml` orchestrates `db`, `api`, and `web` using healthchecks (`pg_isready` and HTTP `/health`), `depends_on: condition: service_healthy`, and auto-initialised schema mounting on fresh volumes.
- **Automated CI pipeline (`.github/workflows/ci.yml`)**:
  - `backend-test` runs typecheck, production build, schema application, and all 39 tests against a `postgres:16` service container.
  - `frontend-build` runs TypeScript checks and Vite production bundling in parallel.
  - `docker-build` runs after both pass to ensure both Dockerfiles stay buildable with GitHub Actions layer caching.

---

## 9. Lessons Learned

1. **Database constraints and application code work best together**: encoding invariants in PostgreSQL (`UNIQUE`, `CHECK`, composite PKs, transactions) provides a hard safety net behind application validation.
2. **TypeScript strictness pays off across the stack**: mirroring API types between backend and frontend (and using type predicates for validation) caught potential runtime bugs like unguarded `req.user` access and unintended `status` edits before code ever ran.
3. **Cloud/DevOps experience multiplies software engineering**: thinking about healthchecks, non-root containers, CI service databases, and reproducible setup early made the application significantly easier to test, demo, and maintain.
4. **AI works best with engineering rigour**: using AI iteratively for design review, debugging, and refactoring accelerated learning — but verifying every claim with real tests, typechecks, and container runs remained essential.
