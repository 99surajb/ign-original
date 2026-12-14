# TORN RING MASTER PLAN

**Project:** TORN RING — Original Gaming & Entertainment Media Platform  
**Version:** 1.0  
**Created:** 2026-12-13  
**Status:** Active Development  
**Project Root:** C:/Users/Suraj/AppData/Local/hermes/cache/scratch/task6-project-foundation/ign-original/

---

## 1. Project Vision

Build a complete, original gaming and entertainment media platform comparable in breadth to IGN, but built with original content, branding, and architecture. Zero-cost deployment using free services only.

## 2. Current State (Task 10 Complete)

### Existing Infrastructure
| Layer | Technology | Status |
|-------|-----------|--------|
| Frontend | React 19 + TypeScript 5 + Vite | ✅ Complete |
| Backend | Node.js 24 + Express 5 + TypeScript | ✅ Complete |
| Database | PostgreSQL 17 + Drizzle ORM | ✅ Complete |
| Auth | JWT + bcrypt password hashing | ✅ Complete |
| OAuth | Twitch OAuth 2.0 with AES-256-GCM encrypted tokens | ✅ Complete |
| CSS | CSS custom properties (design tokens) | ✅ Complete |

### Existing Database Tables
| Table | Status |
|-------|--------|
| users | ✅ Complete |
| categories | ✅ Complete |
| content_items | ✅ Complete |
| videos | ✅ Complete |
| comments | ✅ Complete |
| twitch_accounts | ✅ Complete (encrypted tokens) |

### Existing API Endpoints
| Endpoint | Method | Status |
|----------|--------|--------|
| /api/v1/health | GET | ✅ |
| /api/v1 | GET | ✅ |
| /api/v1/auth/register | POST | ✅ |
| /api/v1/auth/login | POST | ✅ |
| /api/v1/auth/logout | POST | ✅ |
| /api/v1/auth/me | GET | ✅ |
| /api/v1/auth/twitch | GET | ✅ |
| /api/v1/auth/twitch/callback | GET | ✅ |
| /api/v1/categories | GET | ✅ |
| /api/v1/admin/categories | POST | ✅ |
| /api/v1/content | GET | ✅ |
| /api/v1/content/:slug | GET | ✅ |
| /api/v1/admin/content | POST | ✅ |
| /api/v1/admin/content/:id | PUT | ✅ |
| /api/v1/admin/content/:id | DELETE | ✅ |
| /api/v1/videos | GET | ✅ |
| /api/v1/search | GET | ✅ |

### Existing Frontend Routes
| Route | Component | Status |
|-------|-----------|--------|
| / | HomePage | ✅ |
| /article/:slug | ArticlePage | ✅ |
| /category/:slug | CategoryPage | ✅ |
| /search | SearchPage | ✅ |
| /login | LoginPage | ✅ |
| /register | RegisterPage | ✅ |
| /admin | AdminDashboardPage | ✅ |
| /admin/content | AdminContentPage | ✅ |
| * | NotFoundPage | ✅ |

---

## 3. Development Roadmap (20 Modules)

| Module | Name | Status | Dependencies |
|--------|------|--------|--------------|
| 1 | Foundation Audit & Architecture | In Progress | None |
| 2 | Gaming Database & Discovery | Pending | Module 1 |
| 3 | Gaming News & Editorial CMS | Pending | Module 2 |
| 4 | Reviews, Ratings & Previews | Pending | Module 3 |
| 5 | Guides & Walkthroughs | Pending | Module 3 |
| 6 | Video & Media Platform | Pending | Module 3 |
| 7 | Twitch Live Gaming | Pending | Module 3, Task 10 |
| 8 | Esports & Tournaments | Pending | Module 3 |
| 9 | Movies & Television | Pending | Module 3 |
| 10 | Anime, Manga & Comics | Pending | Module 3 |
| 11 | Technology & Hardware | Pending | Module 3 |
| 12 | Deals & Price Discovery | Pending | Module 3 |
| 13 | Community & User Profiles | Pending | Module 3 |
| 14 | Events & Release Calendars | Pending | Module 3 |
| 15 | Search & Recommendation Engine | Pending | Module 3 |
| 16 | AI-Powered Content Intelligence | Pending | Module 3 |
| 17 | Notifications & Newsletters | Pending | Module 3 |
| 18 | Advertising & Monetization Infrastructure | Pending | Module 3 |
| 19 | Complete Homepage & Navigation | Pending | Modules 2-13 |
| 20 | Performance, Security, Accessibility & Production Readiness | Pending | All modules |

---

## 4. Zero-Cost Policy

| Resource | Policy |
|----------|--------|
| APIs | Free tiers only, no credit card |
| Hosting | Free tiers only |
| Databases | PostgreSQL Community Edition |
| AI services | Local models only, no paid APIs |
| Domains | Free subdomains only |
| Software | Open source only |

---

## 5. Key Design Decisions

- Monorepo with npm workspaces (frontend + backend)
- PostgreSQL 17 in Docker for local development
- Drizzle ORM for database access
- JWT authentication with bcrypt password hashing
- AES-256-GCM encryption for OAuth tokens at rest
- CSS custom properties design system (dark theme, red accent)
- React Router DOM for client-side routing

---

## 6. Known Issues / Limitations

- No unit/integration test coverage beyond encryption tests
- No database migrations generated yet (schema pushed directly)
- No responsive design testing on multiple viewports
- No automated CI/CD pipeline beyond GitHub Actions workflow file
- No API rate limiting
- No image upload functionality
- No content moderation tools
- No email notification system

---

## 7. Next Actions

1. Complete Module 1: Foundation audit and documentation
2. Begin Module 2: Gaming database and discovery (IGDB integration)
3. Research IGDB API free tier and credential requirements
4. Create IGDB database tables and API routes
5. Build frontend gaming database pages
