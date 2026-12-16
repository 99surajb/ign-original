# IGN INDIA — TASK 6: PROJECT FOUNDATION, TECHNOLOGY SELECTION & ENVIRONMENT SETUP

## 02. Architecture Decision Records (ADRs)

**Project:** Original gaming news and entertainment website (inspired by IGN India, not a copy)

**ADR format:** Based on the lightweight ADR pattern (title, status, context, decision, consequences, superseded-by).

---

## ADR-001: Frontend framework — React + TypeScript

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
The frontend framework was unresolved at the end of Task 5 (high-priority gap). Node.js v24.22.0 is already installed on the Windows 11 host. The frontend needs a component-based UI framework with TypeScript support for type safety, good ecosystem, and long-term maintainability.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| React + TypeScript | Largest ecosystem, abundant documentation, strong TypeScript support, many component libraries | Larger bundle size, more concepts to learn |
| Vue 3 + TypeScript | Gentle learning curve, excellent docs, good TypeScript support | Smaller ecosystem than React |
| Svelte + TypeScript | Small bundle, simple reactivity model, less boilerplate | Smaller ecosystem, fewer hiring candidates |
| Vanilla JS + TypeScript | No framework overhead, full control | More manual work for state management, routing, component composition |

### Decision
Use React 19 + TypeScript 5.8 with Vite 6 as the build tool.

### Consequences
**Positive:** Large ecosystem, abundant tutorials and Stack Overflow answers, strong TypeScript integration, many UI component libraries available if needed later, TypeScript catches type errors at compile time.
**Negative:** Larger client bundle than vanilla JS, React concepts (hooks, effects) have a learning curve, more dependencies to manage.
**Superseded-by:** None

---

## ADR-002: Backend runtime — Node.js v24 LTS

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
The backend language/runtime was unresolved at the end of Task 5 (high-priority gap). Node.js v24.22.0 is already installed on the Windows 11 host. Using Node.js for both frontend and backend creates a full-stack JavaScript/TypeScript monorepo, reducing context switching and enabling code/shared type sharing between frontend and backend.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| Node.js + Express | Already installed, full-stack JS/TS, large middleware ecosystem | Single-threaded event loop (fine for content site) |
| Python (Django/FastAPI) | Python 3.14.9 installed, excellent for data/ML | Would require context switching, not needed for content site |
| Go | Compiled, fast, concurrent | Not installed on host, smaller web ecosystem |

### Decision
Use Node.js v24 LTS with Express 5.x as the backend framework.

### Consequences
**Positive:** Already installed, full-stack TypeScript, shared types between frontend/backend via Drizzle, large Express middleware ecosystem.
**Negative:** Node.js single-threaded model may need clustering under very high load (not a concern for MVP).
**Superseded-by:** None

---

## ADR-003: Database — PostgreSQL 17

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
Task 4 selected PostgreSQL as the database for its relational model, ACID compliance, and JSONB support for CMS block data. PostgreSQL is NOT yet installed on the Windows host.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| PostgreSQL 17 | Relational, ACID, JSONB, GIN indexes for arrays/FTS, well-supported on Windows | Not yet installed; requires download and setup |
| MongoDB | Document model, flexible schema | Weaker for structured content relationships, less mature transactions |
| SQLite | Zero-config, file-based | Not suitable for concurrent editorial workflow, limited concurrent writes |

### Decision
Use PostgreSQL 17 as the primary data store.

### Consequences
**Positive:** ACID compliance for editorial workflow, relational integrity for content relationships, JSONB for CMS block data, full-text search with GIN indexes.
**Negative:** Requires separate installation on Windows host; not yet installed.
**Superseded-by:** None

---

## ADR-004: ORM — Drizzle ORM

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
Task 4 selected a relational database (PostgreSQL). An ORM is needed for type-safe database access and migrations in TypeScript.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| Drizzle ORM | TypeScript-first, SQL-like API, lightweight, excellent PostgreSQL support, fast | Newer than Prisma, smaller community |
| Prisma | Mature, excellent DX, auto-generated client | Heavier, abstracts SQL more, larger runtime |
| Sequelize | Mature, many features | Heavier, older API style, less TypeScript-native |

### Decision
Use Drizzle ORM for database access and migrations.

### Consequences
**Positive:** TypeScript-first, SQL-like queries feel familiar, lightweight runtime, excellent PostgreSQL support including JSONB and arrays.
**Negative:** Newer ecosystem than Prisma, fewer third-party integrations.
**Superseded-by:** None

---

## ADR-005: Authentication — JWT + HTTP-only cookies + bcrypt

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
Task 4 specified JWT authentication with HTTP-only cookies. Task 2 observed a Login button on IGN India's nav rail but no auth/session state was observable.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| JWT access + refresh tokens (HTTP-only cookies) | Stateless, CSRF-resistant via cookies, short-lived access tokens | Requires refresh token rotation logic |
| Session-based (server-side sessions) | Simple, server controls session | Requires session store (Redis/DB), less scalable |
| OAuth only | No password management | Requires third-party providers, not suitable as sole auth method |

### Decision
Use JWT access tokens (short-lived) + JWT refresh tokens (HTTP-only cookies) + bcrypt password hashing.

### Consequences
**Positive:** HTTP-only cookies protect against XSS token theft, stateless access tokens scale well, refresh tokens allow session renewal without re-login.
**Negative:** Refresh token rotation adds complexity, JWT revocation is difficult (short expiry mitigates).
**Superseded-by:** None

---

## ADR-006: Styling system — CSS custom properties + PostCSS

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
Task 3 design system recommendations specify design tokens (colors, typography, spacing) as original proposals. Task 4 technology stack selected CSS custom properties.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| CSS custom properties + PostCSS | No runtime overhead, design tokens as CSS variables, works with any framework | Requires build step for PostCSS processing |
| Tailwind CSS | Rapid utility-first development, consistent spacing scale | Additional dependency, utility classes can be verbose |
| CSS Modules | Component-scoped styles, no class name collisions | More files to manage, less token reuse |

### Decision
Use CSS custom properties for design tokens + PostCSS 8 for processing (autoprefixer, nesting).

### Consequences
**Positive:** Zero runtime overhead, design tokens are standard CSS, works with React components, easy to theme (dark/light).
**Negative:** Requires PostCSS build step, no utility classes (must write custom CSS).
**Superseded-by:** None

---

## ADR-007: Testing framework — Vitest + Testing Library + Playwright

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
Task 5 development environment plan specifies Vitest/Jest + Testing Library for unit/component tests and Playwright for E2E.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| Vitest + Testing Library | Vite-native, fast, TypeScript-first, React Testing Library compatible | Newer than Jest |
| Jest + React Testing Library | Mature, widely used | Slower than Vitest, more configuration |
| Playwright (E2E only) | Cross-browser, reliable, good debugging | E2E only, not for unit tests |

### Decision
Use Vitest + Testing Library for unit/component tests and Playwright for E2E tests.

### Consequences
**Positive:** Fast test execution, TypeScript-first, Vite integration, Playwright provides reliable cross-browser E2E.
**Negative:** Vitest is newer than Jest (smaller ecosystem), Playwright adds browser dependencies.
**Superseded-by:** None

---

## ADR-008: API style — REST + JSON

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
Task 4 selected REST + JSON for the API architecture. Task 2 observed `/api/videos/get_json_data/${videoId}` as a static candidate.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| REST + JSON | Simple, observable pattern, easy to document, matches IGN India pattern | Less flexible than GraphQL for complex queries |
| GraphQL | Flexible queries, single endpoint | More complex, overkill for content site |

### Decision
Use REST + JSON with `/api/v1/` version prefix.

### Consequences
**Positive:** Simple to implement and understand, easy to cache, matches observed IGN India pattern, well-supported by Express middleware.
**Negative:** May require multiple endpoints for related data (mitigated with nested resources).
**Superseded-by:** None

---

## ADR-009: Monorepo structure — Single repo with frontend/ and backend/

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
Task 5 development environment plan proposes a single repository with frontend/ and backend/ directories.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| Monorepo (single repo) | Shared types, atomic changes, simpler CI/CD | Larger repo, coupled deployment |
| Polyrepo (separate repos) | Independent deployment, smaller repos | Shared types harder to maintain, coordinated releases |

### Decision
Use a monorepo with frontend/ and backend/ directories under a single Git repository.

### Consequences
**Positive:** Shared TypeScript types between frontend/backend, atomic commits, simpler CI/CD pipeline.
**Negative:** Larger repository over time, deployment coupling (mitigated by separate build paths).
**Superseded-by:** None

---

## ADR-010: No third-party ad/tracking integration

**Status:** Accepted  
**Date:** 2026-12-12  
**Deciders:** Project lead

### Context
Task 2 observed prebid11.33.0.js and zad.js on IGN India but explicitly excluded them from reconstruction per project rules. Task 5 confirms ad/tracking scripts excluded.

### Options considered

| Option | Pros | Cons |
|--------|------|------|
| Own ad integration or omit | No third-party tracking, compliant with project rules | No ad revenue from third-party networks |
| Third-party ads (Prebid, Google AdSense) | Revenue potential | Violates project rules, tracking concerns |

### Decision
No third-party ad/tracking integration. AdSlot component exists as a placeholder for future own ad system.

### Consequences
**Positive:** Compliant with project rules, no user tracking, faster page loads (no ad scripts).
**Negative:** No third-party ad revenue.
**Superseded-by:** None
