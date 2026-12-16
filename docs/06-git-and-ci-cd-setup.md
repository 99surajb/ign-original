# IGN INDIA — TASK 6: PROJECT FOUNDATION, TECHNOLOGY SELECTION & ENVIRONMENT SETUP

## 06. Git and CI/CD Setup

**Project:** Original gaming news and entertainment website (inspired by IGN India, not a copy)

---

## 1. Git configuration

### 1.1 Required Git configuration

```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
git config --global core.autocrlf true
git config --global init.defaultBranch main
```

### 1.2 Branch strategy

| Branch | Purpose | Protection |
|--------|---------|------------|
| `main` | Production-ready code | Protected; requires PR review |
| `develop` | Integration branch | Optional; protected |
| `feature/<ticket>-<description>` | Feature development | Not protected; deleted after merge |

### 1.3 Commit convention

Conventional Commits format:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

Types: `feat`, `fix`, `docs`, `chore`, `style`, `refactor`, `test`, `ci`, `build`, `perf`, `revert`

Example: `feat(nav): add responsive hamburger menu`

---

## 2. .gitignore

```gitignore
# Dependencies
node_modules/
.pnp
.pnp.js

# Build outputs
dist/
build/
.next/
out/

# Environment files
.env
.env.local
.env.*.local
backend/.env

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
*.log

# OS files
.DS_Store
Thumbs.db
desktop.ini

# Editor
.vscode/*
!.vscode/settings.json
.idea/
*.swp
*.swo

# Test coverage
coverage/
.nyc_output/

# TypeScript
*.tsbuildinfo

# Turbo
.turbo/

# Misc
*.tsbuildinfo
.env.backup
```

---

## 3. GitHub Actions CI workflow

### 3.1 `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'
      - run: npm ci --workspaces
      - run: npm run lint --workspaces

  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'
      - run: npm ci --workspaces
      - run: npx tsc --noEmit --workspaces

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'
      - run: npm ci --workspaces
      - run: npm run test --workspaces

  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'
      - run: npm ci --workspaces
      - run: npm run build --workflows
```

### 3.2 CI job summary

| Job | Purpose | Steps |
|-----|---------|-------|
| lint | ESLint + Prettier check | checkout → setup-node → npm ci → npm run lint |
| typecheck | TypeScript compilation check | checkout → setup-node → npm ci → tsc --noEmit |
| test | Unit and component tests | checkout → setup-node → npm ci → npm run test |
| build | Production build verification | checkout → setup-node → npm ci → npm run build |

---

## 4. npm scripts

### 4.1 Root `package.json`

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
    "test": "npm run test --workspaces",
    "typecheck": "npx tsc --noEmit --workspaces"
  },
  "devDependencies": {
    "concurrently": "^9.0.0"
  }
}
```

### 4.2 Frontend `package.json` scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint src --ext ts,tsx",
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  }
}
```

### 4.3 Backend `package.json` scripts

```json
{
  "scripts": {
    "dev": "npx tsx src/index.ts",
    "build": "npx tsc",
    "lint": "eslint src --ext ts",
    "test": "vitest run",
    "typecheck": "tsc --noEmit",
    "db:generate": "drizzle-kit generate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio"
  }
}
```

---

## 5. ESLint configuration

### 5.1 `.eslintrc.js`

```javascript
module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended-type-checked',
    'plugin:react-hooks/recommended',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: ['./tsconfig.json', './frontend/tsconfig.json', './backend/tsconfig.json'],
  },
  plugins: ['@typescript-eslint', 'react-hooks'],
  rules: {
    '@typescript-eslint/no-unused-vars': 'warn',
    '@typescript-eslint/no-explicit-any': 'warn',
    'react-hooks/exhaustive-deps': 'warn',
  },
  ignorePatterns: ['node_modules/', 'dist/', 'build/', 'drizzle/'],
};
```

---

## 6. Prettier configuration

### 6.1 `.prettierrc`

```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "bracketSpacing": true,
  "arrowParens": "avoid",
  "printWidth": 100
}
```

---

## 7. CI/CD pipeline summary

| Trigger | Jobs | Purpose |
|---------|------|---------|
| Push to main | lint, typecheck, test, build | Verify main branch health |
| Pull request to main | lint, typecheck, test, build | Gate PR merges |

### 6.1 Pipeline failure handling

| Failure type | Action |
|--------------|---------|
| Lint failure | Fix ESLint/Prettier issues; re-run `npm run lint` |
| TypeScript failure | Fix type errors; re-run `npm run typecheck` |
| Test failure | Fix failing tests; re-run `npm run test` |
| Build failure | Fix build errors; re-run `npm run build` |

---

## 8. Evidence references

| Evidence ID | Supports |
|-------------|----------|
| Task 5 (06) section 8 | Git repository strategy |
| Task 5 (06) section 9 | Testing tools |
| Task 5 (06) section 10 | Deployment prerequisites |
| Task 5 (09) section 5 | Risk: framework selection delays |
| Task 4 (08) | Testing strategy |
