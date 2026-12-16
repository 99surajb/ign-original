# IGN INDIA — TASK 6: PROJECT FOUNDATION, TECHNOLOGY SELECTION & ENVIRONMENT SETUP

## 04. Project Structure

**Project:** Original gaming news and entertainment website (inspired by IGN India, not a copy)

**Repository structure:** Monorepo with frontend/ and backend/ under a single Git repository.

---

## 1. Directory tree

```
ign-original/
├── .github/
│   └── workflows/
│       └── ci.yml
├── .vscode/
│   └── settings.json
├── docs/
│   ├── architecture-decision-records/
│   └── api-specification/
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── common/
│   │   ├── pages/
│   │   │   ├── HomePage.tsx
│   │   │   ├── CategoryPage.tsx
│   │   │   ├── ArticlePage.tsx
│   │   │   ├── ReviewPage.tsx
│   │   │   ├── GamePage.tsx
│   │   │   ├── VideoPage.tsx
│   │   │   ├── SearchPage.tsx
│   │   │   ├── ProfilePage.tsx
│   │   │   ├── GuidesPage.tsx
│   │   │   └── NotFoundPage.tsx
│   │   ├── layouts/
│   │   │   ├── MainLayout.tsx
│   │   │   └── AuthLayout.tsx
│   │   ├── hooks/
│   │   ├── lib/
│   │   │   └── api.ts
│   │   ├── utils/
│   │   ├── styles/
│   │   │   ├── globals.css
│   │   │   └── tokens.css
│   │   ├── types/
│   │   └── main.tsx
│   ├── tests/
│   │   ├── unit/
│   │   ├── component/
│   │   └── e2e/
│   └── public/
│       └── favicon.svg
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── drizzle.config.ts
│   ├── src/
│   │   ├── index.ts
│   │   ├── routes/
│   │   │   ├── content.ts
│   │   │   ├── categories.ts
│   │   │   ├── videos.ts
│   │   │   ├── search.ts
│   │   │   ├── auth.ts
│   │   │   └── comments.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts
│   │   │   ├── error.ts
│   │   │   └── cors.ts
│   │   ├── services/
│   │   ├── lib/
│   │   │   └── db.ts
│   │   ├── db/
│   │   │   ├── schema.ts
│   │   │   └── migrations/
│   │   └── utils/
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── .env.example
│   └── drizzle.json
├── .env.example
├── .gitignore
├── .eslintrc.js
├── .prettierrc
├── package.json
├── README.md
└── LICENSE
```

---

## 2. Root-level files

| File | Purpose |
|------|---------|
| `package.json` | Root workspace configuration; workspace references for frontend/ and backend/ |
| `.gitignore` | Git ignore rules (node_modules, .env, dist, build, logs, OS files) |
| `.eslintrc.js` | ESLint configuration for TypeScript + React |
| `.prettierrc` | Prettier formatting configuration |
| `.env.example` | Template for environment variables (no secrets) |
| `README.md` | Project overview, setup instructions, contribution guidelines |
| `LICENSE` | Open source license |

---

## 3. Frontend structure

| Path | Purpose |
|------|---------|
| `frontend/package.json` | Frontend dependencies (React, TypeScript, Vite, Vitest, etc.) |
| `frontend/tsconfig.json` | TypeScript configuration (strict mode, path aliases) |
| `frontend/vite.config.ts` | Vite dev server, HMR, build configuration |
| `frontend/postcss.config.js` | PostCSS plugins (autoprefixer, css nesting) |
| `frontend/index.html` | Entry HTML with React root div |
| `frontend/src/main.tsx` | React entry point; renders MainLayout |
| `frontend/src/pages/` | Page-level route components |
| `frontend/src/layouts/` | Layout wrappers (MainLayout with header/footer/sidebar) |
| `frontend/src/components/` | Reusable UI components (StoryCard, VideoPlayer, SearchControl, etc.) |
| `frontend/src/components/ui/` | Primitive UI components (Button, Link, Badge, SectionHeading) |
| `frontend/src/components/layout/` | Layout components (Header, Footer, NavDrawer, Sidebar) |
| `frontend/src/components/common/` | Common components (Skeleton, Pagination, Gallery) |
| `frontend/src/hooks/` | Custom React hooks (useApi, useAuth, useTheme) |
| `frontend/src/lib/` | Library code (api client, auth helpers) |
| `frontend/src/utils/` | Pure utility functions (slug, date formatting) |
| `frontend/src/styles/` | CSS files (globals.css, tokens.css with design tokens) |
| `frontend/src/types/` | TypeScript type definitions |
| `frontend/tests/` | Unit, component, and E2E test files |

---

## 4. Backend structure

| Path | Purpose |
|------|---------|
| `backend/package.json` | Backend dependencies (Express, Drizzle, pg, Zod, etc.) |
| `backend/tsconfig.json` | TypeScript configuration |
| `backend/drizzle.config.ts` | Drizzle ORM configuration |
| `backend/drizzle.json` | Drizzle Kit configuration |
| `backend/src/index.ts` | Express app entry point; server startup |
| `backend/src/routes/` | Route handlers grouped by resource |
| `backend/src/middleware/` | Express middleware (auth, error handling, CORS) |
| `backend/src/services/` | Business logic services |
| `backend/src/lib/` | Library code (database connection, email, etc.) |
| `backend/src/db/schema.ts` | Drizzle schema definitions (all tables) |
| `backend/src/db/migrations/` | SQL migration files |
| `backend/src/utils/` | Pure utility functions |
| `backend/tests/` | Unit and integration test files |
| `backend/.env.example` | Backend environment variable template |

---

## 5. TypeScript path aliases

| Alias | Resolves to | Used in |
|-------|-------------|---------|
| `@/` | `frontend/src/` | Frontend imports |
| `@backend/` | `backend/src/` | Backend imports |
| `@shared/` | Shared types (if extracted) | Cross-cutting type definitions |

---

## 6. Environment variable files

| File | Contents | Committed? |
|------|----------|------------|
| `.env.example` | Template with placeholder values | Yes |
| `.env` | Actual secret values | No (gitignored) |
| `backend/.env.example` | Backend-specific template | Yes |
| `backend/.env` | Backend secret values | No (gitignored) |

---

## 7. Git ignore rules

| Pattern | Reason |
|---------|--------|
| `node_modules/` | Dependencies (installed via npm) |
| `.env` | Secret values |
| `dist/` | Build output |
| `build/` | Build output |
| `.next/` | Next.js cache (if used) |
| `*.log` | Log files |
| `.DS_Store` | macOS metadata |
| `Thumbs.db` | Windows metadata |
| `.vscode/` | Editor settings (optional) |
| `coverage/` | Test coverage output |
| `.turbo/` | Turbo cache (if used) |

---

## 8. Workspace configuration

The root `package.json` uses npm workspaces:

```json
{
  "name": "ign-original",
  "version": "0.1.0",
  "private": true,
  "workspaces": ["frontend", "backend"],
  "scripts": {
    "dev": "concurrently \"npm run dev --workspace=frontend\" \"npm run dev --workspace=backend\"",
    "build": "npm run build --workspaces",
    "lint": "npm run lint --workspaces",
    "test": "npm run test --workspaces"
  },
  "devDependencies": {
    "concurrently": "^9.0.0"
  }
}
```

---

## 9. Evidence references

| Evidence ID | Supports |
|-------------|----------|
| Task 4 (03) section 2 | Frontend application structure |
| Task 4 (03) section 3 | Backend services and module structure |
| Task 4 (04) section 2 | Database entities (users, categories, tags, content_items, etc.) |
| Task 4 (05) section 3 | API endpoints (content, categories, videos, search, auth) |
| Task 5 (06) section 7 | Project directory structure |
| Task 5 (06) section 8 | Git repository strategy |
