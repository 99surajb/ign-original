# IGN INDIA — TASK 6: PROJECT FOUNDATION, TECHNOLOGY SELECTION & ENVIRONMENT SETUP

## 05. Dependency Inventory

**Project:** Original gaming news and entertainment website (inspired by IGN India, not a copy)

---

## 1. Frontend dependencies

### 1.1 Production dependencies

| Package | Version | Purpose | License |
|---------|---------|---------|---------|
| react | ^19.0.0 | UI component framework | MIT |
| react-dom | ^19.0.0 | React DOM renderer | MIT |
| react-router-dom | ^7.0.0 | Client-side routing | MIT |
| zod | ^3.24.0 | Schema validation | MIT |
| clsx | ^2.1.0 | Conditional CSS classes | MIT |
| tailwind-merge | ^2.5.0 | Tailwind class merging | MIT |

### 1.2 Development dependencies

| Package | Version | Purpose | License |
|---------|---------|---------|---------|
| typescript | ^5.8.0 | Type-safe JavaScript | Apache-2.0 |
| vite | ^6.0.0 | Build tool, dev server, HMR | MIT |
| @vitejs/plugin-react | ^4.3.0 | Vite React plugin | MIT |
| @types/react | ^19.0.0 | React type definitions | MIT |
| @types/react-dom | ^19.0.0 | React DOM type definitions | MIT |
| @types/react-router-dom | ^7.0.0 | React Router type definitions | MIT |
| vitest | ^2.1.0 | Unit and component test runner | MIT |
| @testing-library/react | ^16.1.0 | React component testing | MIT |
| @testing-library/jest-dom | ^6.6.0 | DOM assertions for tests | MIT |
| jsdom | ^25.0.0 | DOM implementation for tests | MIT |
| eslint | ^9.15.0 | Code linting | MIT |
| eslint-plugin-react-hooks | ^5.0.0 | React hooks linting | MIT |
| eslint-plugin-react-refresh | ^0.4.0 | Fast React refresh | MIT |
| prettier | ^3.4.0 | Code formatting | MIT |
| postcss | ^8.4.0 | CSS processing | MIT |
| autoprefixer | ^10.4.0 | CSS vendor prefixes | MIT |
| postcss-nesting | ^13.0.0 | CSS nesting support | MIT |

### 1.3 Total: ~27 packages

---

## 2. Backend dependencies

### 2.1 Production dependencies

| Package | Version | Purpose | License |
|---------|---------|---------|---------|
| express | ^5.0.0 | HTTP API server | MIT |
| @types/express | ^5.0.0 | Express type definitions | MIT |
| drizzle-orm | ^0.38.0 | TypeScript ORM | MIT |
| pg | ^8.13.0 | PostgreSQL client for Node.js | MIT |
| bcrypt | ^5.1.1 | Password hashing | MIT |
| @types/bcrypt | ^5.0.0 | bcrypt type definitions | MIT |
| jsonwebtoken | ^9.0.2 | JWT signing and verification | MIT |
| @types/jsonwebtoken | ^9.0.6 | JWT type definitions | MIT |
| zod | ^3.24.0 | Schema validation | MIT |
| cors | ^2.8.5 | Cross-origin resource sharing | MIT |
| @types/cors | ^2.8.5 | CORS type definitions | MIT |
| dotenv | ^16.4.0 | Environment variable loading | MIT |

### 2.2 Development dependencies

| Package | Version | Purpose | License |
|---------|---------|---------|---------|
| typescript | ^5.8.0 | Type-safe JavaScript | Apache-2.0 |
| tsx | ^4.19.0 | TypeScript execution for Node.js | MIT |
| nodemon | ^3.1.0 | Auto-restart on file changes | MIT |
| drizzle-kit | ^0.30.0 | Drizzle migration CLI | MIT |
| vitest | ^2.1.0 | Unit and integration test runner | MIT |
| supertest | ^7.0.0 | HTTP assertion testing | MIT |
| eslint | ^9.15.0 | Code linting | MIT |
| prettier | ^3.4.0 | Code formatting | MIT |

### 2.3 Total: ~21 packages

---

## 3. Shared/root dependencies

| Package | Version | Purpose | License |
|---------|---------|---------|---------|
| concurrently | ^9.0.0 | Run multiple commands concurrently | MIT |

### 3.1 Grand total: ~49 packages

---

## 4. Dependency groups by concern

| Concern | Packages |
|---------|----------|
| UI framework | react, react-dom, react-router-dom |
| Build tooling | vite, @vitejs/plugin-react, typescript |
| Styling | postcss, autoprefixer, postcss-nesting |
| Validation | zod |
| Database ORM | drizzle-orm, pg |
| Authentication | bcrypt, jsonwebtoken |
| HTTP server | express, cors, dotenv |
| Testing | vitest, @testing-library/react, jsdom, supertest |
| Linting/formatting | eslint, prettier, eslint-plugin-react-hooks, eslint-plugin-react-refresh |
| Monorepo | concurrently |

---

## 5. Optional dependencies (deferred)

| Package | Purpose | Reason deferred |
|---------|---------|-----------------|
| @tanstack/react-query | Server state management | Not needed for MVP; can add later |
| zustand | Client state management | React Context sufficient for MVP |
| framer-motion | Animations | Not required for MVP |
| lucide-react | Icon library | Can use inline SVGs initially |
| next-auth | Authentication library | Custom JWT implementation sufficient |

---

## 6. License summary

All selected packages use permissive licenses (MIT, Apache-2.0, ISC). No GPL or copyleft licenses that would require derivative works to be open source.

---

## 7. Evidence references

| Evidence ID | Supports |
|-------------|----------|
| Task 4 (02) section 2 | Frontend framework and rendering strategy |
| Task 4 (02) section 3 | Backend architecture |
| Task 4 (02) section 4 | Database and content storage |
| Task 4 (02) section 5 | CMS and editorial publishing |
| Task 4 (02) section 6 | Authentication and user accounts |
| Task 4 (02) section 7 | Search and filtering |
| Task 4 (02) section 8 | Image and video delivery |
| Task 4 (02) section 9 | API architecture |
| Task 5 (06) section 3 | Required dependencies |
| Task 5 (06) section 9 | Testing tools |
