# IGN INDIA — TASK 6: PROJECT FOUNDATION, TECHNOLOGY SELECTION & ENVIRONMENT SETUP

## 01. Technology Selection

**Project:** Original gaming news and entertainment website (inspired by IGN India, not a copy)

**Task 5 gate verdict:** PARTIALLY READY — CONDITIONAL PROCEED. Two high-priority gaps must be resolved in M1:
1. Frontend framework not selected
2. Backend language/runtime not selected

**Task 6 objective:** Resolve these decisions and establish a clean, functional development foundation.

---

## 1. Technology Selection Decisions

The following selections are based on:
- Tools already installed on the Windows 11 host (Node.js v24.22.0, npm 11.19.1, Python 3.14.9, Git 2.53, Docker 29.9)
- Tools NOT installed (Go, PostgreSQL, GitHub CLI)
- Task 4 architecture recommendations
- Task 5 development environment plan
- Windows 11 compatibility

| Layer | Selected Technology | Version | Rationale | Already Installed |
|-------|--------------------|---------|-----------|-------------------|
| Frontend framework | React + TypeScript | React 19, TS 5.8 | Most popular React ecosystem; strong TypeScript support; abundant documentation and hiring pool | No (Node.js is installed) |
| Frontend build tool | Vite | 6.x | Fast dev server, HMR, optimized builds | No |
| Styling system | CSS custom properties + PostCSS | PostCSS 8 | Design tokens per Task 3 recommendations; no framework lock-in | No |
| Backend runtime | Node.js | v24 LTS | Already installed on host; full-stack JavaScript/TypeScript | Yes (v24.22.0) |
| Backend framework | Express | 5.x | Minimal, well-documented, large middleware ecosystem | No |
| Database | PostgreSQL | 17 | Relational model fits content relationships (articles↔authors↔categories↔tags↔games↔videos); ACID for editorial workflow | No (psql not found) |
| ORM | Drizzle ORM | Latest | TypeScript-first, SQL-like API, excellent PostgreSQL support | No |
| Authentication | JWT + HTTP-only cookies + bcrypt | jsonwebtoken + bcrypt | Per Task 4 architecture; HTTP-only cookies protect against XSS token theft | No |
| Session/refresh tokens | JWT refresh tokens | jsonwebtoken | Short-lived access + long-lived refresh tokens | No |
| Validation | Zod | Latest | TypeScript-first schema validation; works well with Express middleware | No |
| Styling approach | CSS custom properties (design tokens) | PostCSS 8 | Design tokens per Task 3 original recommendations | No |
| Testing framework | Vitest + Testing Library | Latest | Fast, Vite-native, TypeScript-first | No |
| E2E testing | Playwright | Latest | Cross-browser, reliable | No |
| Linting | ESLint + Prettier | Latest | Standard code quality and formatting | No |
| Package manager | npm | 11.19.1 | Bundled with Node.js | Yes |
| Containerization | Docker | 29.9.3 | Already installed; optional for local PostgreSQL | Yes |

### Technologies explicitly NOT selected

| Technology | Reason |
|------------|--------|
| Vue / Svelte / Angular | No installed ecosystem; React has larger community and more resources |
| Python (Django/FastAPI) | Python 3.14.9 is installed but Node.js is the natural full-stack choice given Node is already installed |
| Go | Not installed on host |
| MongoDB | Document store less suitable for structured content relationships; PostgreSQL selected per Task 4 |
| Prisma ORM | Drizzle selected for lighter-weight, SQL-like TypeScript API |
| Next.js | Vite + Express chosen for simpler separation of frontend/backend concerns |
| GraphQL | REST selected per Task 4 API specification (simpler, matches observed pattern) |

---

## 2. Selected technology stack summary

| Layer | Technology | Version | Role |
|-------|-----------|---------|------|
| Runtime | Node.js | 24 LTS | Backend + build tooling |
| Package manager | npm | 11.19.1 | Dependency management |
| Frontend framework | React | 19 | UI component framework |
| Frontend language | TypeScript | 5.8 | Type-safe JavaScript |
| Frontend build tool | Vite | 6.x | Dev server, HMR, builds |
| Backend framework | Express | 5.x | REST API server |
| ORM | Drizzle ORM | Latest | PostgreSQL ORM/migrations |
| Database | PostgreSQL | 17 | Primary data store |
| Auth | JWT + bcrypt | — | Stateless authentication |
| Validation | Zod | Latest | Request/response validation |
| Styling | CSS custom properties + PostCSS | PostCSS 8 | Design tokens, component styles |
| Testing | Vitest + Testing Library | Latest | Unit + component tests |
| E2E | Playwright | Latest | Critical user journeys |
| Linting | ESLint + Prettier | Latest | Code quality + formatting |
| CI/CD | GitHub Actions | — | Automated checks on PR |
| Containerization | Docker | 29.9.3 | Optional local PostgreSQL |

---

## 3. Evidence base for selections

| Selection | Supporting evidence |
|-----------|-------------------|
| Node.js backend | Already installed on host (v24.22.0); Task 4 technology stack allows Node.js; Task 5 dev environment plan lists Node.js as Option A |
| React + TypeScript | Task 4 frontend framework TBD; React is the most common choice with strong TypeScript support |
| PostgreSQL | Task 4 database selection (relational model for content relationships); Task 5 tech compatibility report validates PostgreSQL 17 |
| Drizzle ORM | TypeScript-first ORM; lighter alternative to Prisma; good PostgreSQL support |
| JWT + bcrypt | Task 4 security controls; Task 4 API specification (auth endpoints) |
| Vitest + Testing Library | Task 5 development environment plan (testing tools) |
| ESLint + Prettier | Task 5 development environment plan (linting) |
| CSS custom properties | Task 3 design system recommendations (design tokens) |

---

## 4. What remains to be installed

| Component | Status | Action required |
|-----------|--------|-----------------|
| PostgreSQL 17 | NOT installed | Download Windows installer from enterprisedb.com; create database + user |
| React, TypeScript, Vite, Express, Drizzle, etc. | NOT installed | npm install during project setup |
| GitHub CLI (gh) | NOT installed | Optional; git operations can use git CLI directly |
| Playwright | NOT installed | npm install during project setup |

---

## 5. Evidence references

| Evidence ID | Supports |
|-------------|----------|
| Task 4 (02) section 14 | Open decisions: frontend framework, backend language |
| Task 4 (02) section 1 | Technology stack summary |
| Task 4 (09) section 3 | Proposed decisions D1 (framework), D4 (backend language), D5 (database) |
| Task 5 (06) | Development environment plan with Windows compatibility |
| Task 5 (09) | Acceptance gate: framework/backend language must be selected in M1 |
| Task 1 environment | Chrome 158, Windows 11, Node.js not yet installed at Task 1 time |
