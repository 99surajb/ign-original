# TORN RING Handoff Log

## Agent & Commit (Latest)
- **Agent:** Antigravity
- **Date:** 2026-12-16
- **Branch:** main
- **Phase:** Phase 5 — Production Hardening (Rate Limiting, Security Headers & Dockerfile)

### What Was Done
- Added `backend/src/middleware/rate-limit.ts` (`createRateLimiter` + `securityHeaders`) and mounted both in `backend/src/index.ts` (`/api/` rate limit: 180 req/min).
- Added `backend/src/middleware/rate-limit.test.ts` verifying security headers and HTTP 429 rate-limit enforcement.
- Added `backend/Dockerfile` for containerized backend runs.

### Checks Run
- `npm run test --workspace=backend`: **PASS (20/20 tests — 17 encryption + 2 SEO + 1 rate-limit)**
- `npm run test --workspace=frontend`: **PASS (1/1 test)**
- `npm run typecheck --workspace=frontend`: **PASS (0 errors)**

### Next Steps
- Optional: Add `frontend/Dockerfile` + nginx config if deploying frontend via Docker, and clear remaining `backend` `tsc --noEmit` errors in `backend/src/index.ts`.

---

## Agent & Commit (Previous)
- **Agent:** Antigravity
- **Date:** 2026-12-16
- **Branch:** main
- **Phase:** Phase 4 — Automated API & Frontend Test Suite

### What Was Done
- Added `backend/src/routes/seo.test.ts` with Supertest tests for `/sitemap.xml` and `/rss.xml` (XML structure + entity escaping).
- Added `frontend/src/App.test.tsx` smoke test so `npm run test --workspaces` passes cleanly across both workspaces.

### Checks Run
- `npm run test --workspace=backend`: **PASS (19/19 tests — 17 encryption + 2 SEO)**
- `npm run test --workspace=frontend`: **PASS (1/1 test)**
- `npm run typecheck --workspace=frontend`: **PASS (0 errors)**

### Next Steps
1. **Phase 5:** Production hardening (rate limiting, response caching, multi-stage production Dockerfile) + clearing remaining `backend` `tsc --noEmit` errors.

---

## Agent & Commit (Previous)
- **Agent:** Antigravity
- **Date:** 2026-12-16
- **Branch:** main
- **Phase:** Phase 3 — Autonomous Ingestion, Persisted Article Lookup & SEO

### What Was Done
- **Persisted Article Lookup:** Wired `findPersistedArticleBySlug` into `/api/v1/articles/:slug` in `backend/src/index.ts` so persisted Discover articles in PostgreSQL `content_items` resolve immediately without 404s.
- **SEO & Syndication:** Created `backend/src/routes/seo.ts` serving `/sitemap.xml` and `/rss.xml` from persisted `content_items` (with static route fallback), mounted in `backend/src/index.ts`.
- **Autonomous Scheduler:** Created `backend/src/lib/scheduler.ts` (`startAutonomousScheduler`, 15-min interval with concurrency lock) to periodically run `discoverContent` + `persistDiscoveredArticles`, started on server boot.

### Checks Run
- `npm run typecheck --workspace=frontend`: **PASS (0 errors)**
- `npm run test --workspace=backend`: **PASS (17/17 tests)**

### Next Steps
1. **Phase 4:** Add Supertest API tests for `/api/v1/discover`, `/api/v1/articles/:slug`, `/sitemap.xml`, `/rss.xml`, and upgrade Playwright QA to crawl clicked detail pages.
2. Clear remaining `backend` `tsc --noEmit` errors as remaining routes are extracted from `backend/src/index.ts`.

---

## Agent & Commit (Previous)
- **Agent:** Antigravity
- **Date:** 2026-12-16
- **Branch:** main
- **Phase:** Phase 2 (Part 1) — Frontend Typecheck Clean + Discover Article Persistence

### What Was Done
- **Frontend TypeScript (`tsc --noEmit` → 0 errors):** Fixed all 24 TypeScript errors across `App.tsx`, `DiscoverCard.tsx`, `TopTrendingBar.tsx`, `CategoryFeedPage.tsx`, `DiscoverPage.tsx`, `GamesDirectoryPage.tsx`, `MediaDetailPage.tsx`, and `VideosPage.tsx`.
- **Backend bugfix + cleanup:** Fixed `ReferenceError` scoping bug in `/api/v1/games` `catch` block (`search`, `pageNum`, `limitNum`, `offset`) and removed unused imports in `backend/src/index.ts` and `backend/src/lib/discovery-engine.ts`.
- **Discover Article Persistence:** Added `backend/src/lib/article-store.ts` (`persistDiscoveredArticles`, `findPersistedArticleBySlug`) and wired `persistDiscoveredArticles` into `/api/v1/discover` so discovered articles are saved to PostgreSQL `content_items` and don't 404 after scrolling out of RSS.

### Checks Run
- `npm run typecheck --workspace=frontend`: **PASS (0 errors)**
- `npm run test --workspace=backend`: **PASS (17/17 tests)**
- `npm run typecheck --workspace=backend`: Remaining `catch (e)` (`unknown`) and Drizzle/Express param type errors in `backend/src/index.ts` (to be cleaned up as routes are split out).

### Next Steps
1. Wire `findPersistedArticleBySlug` into `/api/v1/articles/:slug` and split `backend/src/index.ts` routes into `backend/src/routes/`.
2. Clear remaining `backend` `tsc --noEmit` errors.
3. Proceed to **Phase 3** (Autonomous editorial pipeline + SEO/sitemap).

---

## Agent & Commit (Previous)
- **Agent:** Antigravity
- **Date:** 2026-12-16
- **Branch:** main
- **Phase:** Phase 1 — Dev Workflow, Docker & Baseline Checks

### What Was Done
- `backend/package.json`: Switched `dev` script from `npx tsx src/index.ts` to `npx tsx watch src/index.ts` for automatic backend hot-reload.
- `docker-compose.yml`: Added `backend` and `frontend` dev services under `profiles: ["dev"]` with bind mounts and `DATABASE_URL` pointing to `postgres:5432` (`ign-original-postgres` is already healthy). Run `docker compose --profile dev up -d` for full-stack hot-reloading containers, or `docker compose up -d` for Postgres only.
- `.gitignore`: Added `frontend/docs/qa-screenshots/` so large QA screenshot binaries are not committed.
- `package.json`: Fixed root `typecheck` script (`npm run typecheck --workspaces`, replacing invalid `npx tsc --noEmit --workspaces`).
- `docs/HANDOFF.md`: Redacted plaintext RAWG API key from prior entry.

### Checks Run & Baseline Errors
- `npm install --ignore-scripts`: Installed 534 packages (`better-sqlite3` native build fails on Windows without Visual Studio C++ Build Tools; works in Linux/Docker).
- `npm run test`:
  - `backend`: **17/17 passed** (`src/lib/encryption.test.ts`).
  - `frontend`: Exited 1 (`No test files found`).
- `npm run typecheck`:
  - `frontend`: **24 TypeScript errors** across `App.tsx`, `DiscoverCard.tsx`, `TopTrendingBar.tsx`, `CategoryFeedPage.tsx`, `DiscoverPage.tsx`, `GamesDirectoryPage.tsx`, `MediaDetailPage.tsx`, `VideosPage.tsx`.
  - `backend`: Multiple TypeScript errors in `src/index.ts` (unused imports, `unknown` catch variables, `TS2353` / `TS2769` mismatches).

### Next Steps
1. Fix `frontend` and `backend` TypeScript errors so `npm run typecheck` passes cleanly.
2. Add at least one frontend Vitest smoke test (or `--passWithNoTests`) so `npm run test` passes.
3. Proceed to **Phase 2**: Modularize `backend/src/index.ts` (3,477 lines) into route modules and persist discovered articles/games in PostgreSQL to eliminate 404s.

---

## Agent & Commit
- **Agent:** Hermes Agent
- **Date:** 2026-12-16
- **Branch:** main
- **Commit:** 1e75cd0 (pushed to origin/main)

## What Was Done

**Backend (`backend/src/index.ts`):**
- Games detail route (`/api/v1/games/:slug`): Switched to RAWG-first resolution (search by slug, fast/no-OAuth), with IGDB v4 fallback. Fixes "Media Not Found" on Witcher 3, GTA V, Portal 2 detail pages.
- Article detail route (`/api/v1/articles/:slug`): Added fresh discovery fallback — re-fetches `/api/v1/discover?search=<slug>` when cache empty, resolving previously-404ing discover-card links (e.g., Recep Ivedik article).
- Removed PostgreSQL dependency from games detail route (was causing `ign_dev_user` auth failure).

**Backend (`backend/src/lib/rss.ts`):**
- `extractImageUrl()`: Added browser-like Chrome 120 User-Agent, 12s timeout, Accept-Language headers. Now extracts real `og:image` from source sites (Collider, Anime News Network, etc.) instead of random scraped fallbacks.
- `fetchFeed()`: Processes RSS items in parallel via `Promise.allSettled`; populates `sourceUrl` from Google News `<source url="...">` tag.

**Backend (`backend/src/lib/discovery-engine.ts`):**
- Clean slugs based on title only (not Google News redirect URLs) so discover cards link to resolvable `/articles/:slug` routes.
- `sourceUrl` now uses original article URL instead of Google News redirect.
- Unwraps `/api/v1/image-proxy?url=` wrapper for direct image URLs.

## QA Results
- `node qa-audit.cjs`: **13/13 PASS** — all images load (naturalWidth > 0), zero SVG fallbacks, zero console errors.
- Backend endpoints verified via curl: `/api/v1/games/the-witcher-3-wild-hunt` → RAWG data, `/api/v1/articles/recep-ivedik-8-part-1-on-tab` → discovery fallback data.
- `/api/v1/games?search=grand%20theft%20auto` → proper RAWG titles/images.

## Known Issues / Limitations
- ~40% of Discover items still get scraped image fallbacks when source sites block server-side fetches or lack `og:image` meta tags.
- Articles scrolled out of Google News RSS cannot be retrieved (expected for news aggregator).
- Esports items lack cover images (PandaScore API doesn't provide them).
- NVIDIA 70b-instruct models EOL — use `google/gemma-3-12b-it` instead.
- MangaDex needs OAuth for account-protected operations.
- IGDB Twitch OAuth credentials needed for live IGDB data (currently using RAWG fallback + scraped images).

## Next Steps / Blockers
- **Next:** Ask user for IGDB credentials (Twitch Developer Console app with IGDB access enabled).
- **Module 2 (Gaming Database & Discovery)** is ~75% complete — all endpoints tested and working.
- **Next module:** Module 3: Gaming News & Editorial CMS enhancements.
- No pending credentials decisions beyond IGDB.

## Important Notes for Next Agent
- RAWG API key verified working (configured in `backend/.env`, free plan, renews 1/14/2027)
- Gemini editorial pipeline: providerUsed=gemini, totalDbArticles=193
- Frontend runs on Vite port 5173, backend on Express port 3000
- Backend `.env` contains all provider keys (not committed, excluded by `.gitignore`)
- React 19 + react-router-dom v6 (v7 caused "Invalid hook call" blank page — do not upgrade)
