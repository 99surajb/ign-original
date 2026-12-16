# TORN RING Handoff Log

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
- RAWG API key verified working: `ded368010beb4301aff403175df70255` (free plan, renews 1/14/2027)
- Gemini editorial pipeline: providerUsed=gemini, totalDbArticles=193
- Frontend runs on Vite port 5173, backend on Express port 3000
- Backend `.env` contains all provider keys (not committed, excluded by `.gitignore`)
- React 19 + react-router-dom v6 (v7 caused "Invalid hook call" blank page — do not upgrade)
