# IGN INDIA — TASK 6: PROJECT FOUNDATION, TECHNOLOGY SELECTION & ENVIRONMENT SETUP

## 09. Known Issues and Decisions

**Project:** Original gaming news and entertainment website (inspired by IGN India, not a copy)

---

## 1. Known issues

| ID | Issue | Category | Severity | Impact | Workaround |
|----|-------|----------|----------|--------|------------|
| KI-01 | PostgreSQL 17 not installed on host | Infrastructure | High | Cannot run database locally; backend API cannot connect | Install PostgreSQL 17 from enterprisedb.com or use Docker |
| KI-02 | GitHub CLI (gh) not installed | Infrastructure | Low | Cannot create GitHub repo via CLI | Use git CLI + GitHub web UI |
| KI-03 | No .env file exists | Configuration | High | Application cannot connect to database | Create .env from .env.example with strong secrets |
| KI-04 | No package.json files | Infrastructure | High | Cannot install dependencies | Create frontend/package.json and backend/package.json |
| KI-05 | No TypeScript configuration | Infrastructure | High | Cannot typecheck | Create tsconfig.json for frontend and backend |
| KI-06 | No ESLint/Prettier configuration | Configuration | Medium | No linting/formatting | Create .eslintrc.js and .prettierrc |
| KI-07 | No database migrations | Infrastructure | Medium | Database schema not created | Create Drizzle migrations after Drizzle installed |
| KI-08 | Frontend framework not yet installed | Infrastructure | High | Cannot build frontend | Install React, TypeScript, Vite via npm |
| KI-09 | Backend framework not yet installed | Infrastructure | High | Cannot start API server | Install Express, Drizzle, pg via npm |
| KI-10 | No CI/CD pipeline active | Infrastructure | Low | No automated checks on PR | Create .github/workflows/ci.yml |

---

## 2. Decisions log

| ID | Decision | Made by | Rationale | Status |
|----|----------|---------|-----------|--------|
| D-01 | Frontend framework: React + TypeScript | Project lead | Largest ecosystem, strong TypeScript support, abundant documentation | Accepted |
| D-02 | Backend runtime: Node.js v24 LTS | Project lead | Already installed on host; full-stack JavaScript/TypeScript | Accepted |
| D-03 | Backend framework: Express 5.x | Project lead | Minimal, well-documented, large middleware ecosystem | Accepted |
| D-04 | Database: PostgreSQL 17 | Project lead | Relational model fits content relationships; ACID for editorial workflow | Accepted |
| D-05 | ORM: Drizzle ORM | Project lead | TypeScript-first, SQL-like API, excellent PostgreSQL support | Accepted |
| D-06 | Authentication: JWT + HTTP-only cookies + bcrypt | Project lead | Per Task 4 architecture; HTTP-only cookies protect against XSS | Accepted |
| D-07 | Styling: CSS custom properties + PostCSS | Project lead | Design tokens per Task 3; zero runtime overhead | Accepted |
| D-08 | Testing: Vitest + Testing Library + Playwright | Project lead | Vite-native, fast, TypeScript-first; Playwright for E2E | Accepted |
| D-09 | API style: REST + JSON with /api/v1/ prefix | Project lead | Matches observed IGN India pattern; simple to implement | Accepted |
| D-010 | Repository: Monorepo with frontend/ and backend/ | Project lead | Shared types, atomic changes, simpler CI/CD | Accepted |
| D-011 | No third-party ad/tracking integration | Project lead | Per project rules; excludes prebid11.33.0.js and zad.js | Accepted |
| D-012 | Package manager: npm | Project lead | Bundled with Node.js v24; already installed | Accepted |

---

## 3. Assumptions

| ID | Assumption | Basis | Risk if wrong | Validation approach |
|----|------------|-------|---------------|---------------------|
| A-01 | PostgreSQL 17 can be installed on Windows 11 | PostgreSQL has Windows installer | Cannot run database locally | Try installation; fallback to Docker |
| A-02 | Node.js v24 is compatible with all selected packages | Node.js LTS has broad package compatibility | Some packages may need peer dependency adjustments | Test during npm install |
| A-03 | React 19 is stable for production use | React 19 is current stable release | Potential breaking changes | Monitor React changelog |
| A-04 | Drizzle ORM supports all required PostgreSQL features | Drizzle has good PostgreSQL support | Some advanced features may need raw SQL | Test during migration creation |
| A-05 | Team is comfortable with JavaScript/TypeScript | Node.js already installed; developer familiarity assumed | Learning curve if team prefers other languages | Team skill assessment |
| A-06 | Docker Desktop can run PostgreSQL container | Docker 29.9.3 installed on Windows | Container may need WSL2 configuration | Test Docker PostgreSQL container |

---

## 3a. Decisions deferred to M2+

| ID | Decision | Deferred to | Reason |
|----|----------|-------------|--------|
| D-13 | CSS framework (Tailwind vs custom CSS) | M2 | Custom CSS selected for MVP; Tailwind can be added later |
| D-14 | State management library | M2 | React Context sufficient for MVP; Zustand can be added later |
| D-15 | Icon library | M2 | Inline SVGs used initially; Lucide React can be added later |
| D-16 | Form library (React Hook Form) | M2 | Native form handling sufficient for MVP |
| D-17 | Icon library | M2 | Inline SVGs used initially |

---

## 3b. Decisions explicitly rejected

| ID | Decision | Rejected alternative | Reason |
|----|----------|---------------------|--------|
| R-01 | Next.js | React + Vite + Express | Simpler separation of concerns; no need for server-side rendering framework complexity |
| R-02 | GraphQL | REST + JSON | REST is simpler, matches observed IGN India pattern, easier to cache |
| R-03 | MongoDB | PostgreSQL | Structured content relationships need relational integrity |
| R-04 | Prisma ORM | Drizzle ORM | Drizzle is lighter-weight with more SQL-like API |
| R-05 | Prebid / Google AdSense | No third-party ads | Project rules exclude third-party ad/tracking scripts |
| R-06 | Disqus comments | Own comments system | Third-party integration excluded; own system provides control |
| R-07 | Go backend | Node.js | Go not installed on host; Node.js already available |

---

## 4. Open questions

| ID | Question | Impact | Proposed resolution |
|----|----------|--------|---------------------|
| O-01 | Should the monorepo use npm workspaces or Turborepo? | Build complexity | npm workspaces sufficient for MVP; Turborepo can be added later |
| O-02 | Should Docker Compose be used for local PostgreSQL? | Environment simplicity | Yes, if PostgreSQL Windows installation problematic |
| O-03 | Should ESLint use Flat Config (ESLint 9) or eslintrc? | Config complexity | Flat Config (ESLint 9) is current standard |
| O-04 | Should Vitest use jsdom or happy-dom? | Test environment | jsdom for better DOM compatibility |

---

## 5. Evidence references

| Evidence ID | Supports |
|-------------|----------|
| Task 4 (09) section 3 | Proposed technical decisions with confidence levels |
| Task 4 (09) section 4 | Assumptions log |
| Task 4 (09) section 5 | Risk register |
| Task 5 (05) | Implementation gap analysis |
| Task 5 (09) | Implementation acceptance gate |
| System environment check | Node.js v24.22.0, npm 11.19.1, Git 2.53.0, Docker 29.9.3 installed; PostgreSQL, Go, gh not installed |
