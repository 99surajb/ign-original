# TORN RING NEXT ACTIONS

**Project:** TORN RING — Original Gaming & Entertainment Media Platform  
**Version:** 1.0  
**Last Updated:** 2026-12-13  
**Current Module:** Module 2 — Gaming Database & Discovery (IN PROGRESS)
**Next Module:** Module 3 — Gaming News & Editorial CMS

---

## 1. Immediate Next Actions (Priority Order)

| # | Action | Module | Priority | Status |
|---|--------|--------|----------|--------|
| 1 | Create IGDB database tables (games, gamePlatforms, gameGenres, gameMedia) | Module 2 | Critical | COMPLETE |
| 2 | Create IGDB API service module | Module 2 | Critical | COMPLETE |
| 3 | Create IGDB API routes in backend | Module 2 | Critical | COMPLETE |
| 4 | Ask user for IGDB credentials | Module 2 | Critical | PENDING |
| 5 | Begin Module 3: Gaming News & Editorial CMS enhancements | Module 3 | High | PENDING |

---

## 2. Module 2: Gaming Database & Discovery — Detailed Plan

### 2.1 Database Tables to Create
| Table | Columns | Relationships |
|-------|---------|---------------|
| games | id, slug, title, description, coverImage, releaseDate, rating, genreId, platformId, ... | Many-to-one: category, genre, platform |
| gamePlatforms | id, name, slug, manufacturer, releaseDate | One-to-many: games |
| gameGenres | id, name, slug, description | One-to-many: games |
| gameMedia | id, gameId (FK), url, type (screenshot/video), caption | Many-to-one: games |

### 2.2 API Endpoints to Create
| Endpoint | Method | Description |
|----------|--------|-------------|
| /api/v1/games | GET | List games (paginated, filtered) |
| /api/v1/games/:slug | GET | Get single game |
| /api/v1/games/search | GET | Search games |
| /api/v1/games/platforms | GET | List platforms |
| /api/v1/games/genres | GET | List genres |
| /api/v1/admin/games | POST | Create game (admin) |
| /api/v1/admin/games/:id | PUT | Update game (admin) |
| /api/v1/admin/games/:id | DELETE | Delete game (admin) |

### 2.3 Frontend Pages to Create
| Page | Route | Description |
|------|-------|-------------|
| Games listing | /games | List all games with filters |
| Game detail | /games/:slug | Game details, media, related |
| Platforms | /platforms | List all platforms |
| Genre | /genres | List all genres |

---

## 3. Module 3: Gaming News & Editorial CMS — Planned

### CMS Enhancements Needed
- Content tags system
- Content revision history
- Image upload (local storage)
- Content scheduling
- Content moderation (admin)

### New Database Tables
- contentTags
- contentTagMap
- contentRevisions

### New API Endpoints
- POST /api/v1/admin/content/:id/publish
- POST /api/v1/admin/content/:id/schedule
- GET /api/v1/admin/content/:id/revisions
- POST /api/v1/admin/content/:id/images
- GET /api/v1/tags
- POST /api/v1/admin/tags

---

## 4. Credentials Needed (User Action Required)

| Provider | Website | Credentials Needed | Action |
|----------|---------|-------------------|--------|
| IGDB | https://dev.twitch.tv/console | Client ID, Client Secret | Register Twitch app |
| Steam | https://steamcommunity.com/dev/apikey | API Key | Register key |
| RAWG | https://rawg.io/apidocs | API Key | Register key |
| YouTube | https://console.cloud.google.com/ | API Key | Create project |
| TMDB | https://www.themoviedb.org/settings/api | API Key | Create account |
| PandaScore | https://pandascore.co/settings | Personal Access Token | Register |
| Comic Vine | https://comicvine.gamespot.com/ | API Key | Register |
| Reddit | https://www.reddit.com/prefs/apps | Client ID, Secret | Register app |

**Note:** AniList and CheapShark do not require credentials for public read-only access.

---

## 5. Development Workflow (Per Module)

For each module, follow this sequence:

1. **Inspect** existing implementation
2. **Identify** missing functionality
3. **Plan** implementation (database, API, frontend)
4. **Create** database schema (Drizzle)
5. **Create** migration (drizzle-kit generate)
6. **Run** migration (drizzle-kit push)
7. **Create** API routes (Express)
8. **Create** frontend components and pages
9. **Add** validation and error handling
10. **Write** automated tests (Vitest)
11. **Run** TypeScript checks (tsc --noEmit)
12. **Run** ESLint
13. **Run** production build
14. **Fix** failures
15. **Verify** existing functionality intact
16. **Update** documentation
17. **Update** progress tracker
18. **Move to next module**

---

## 7. Immediate Next Step

**Start Module 2: Gaming Database & Discovery**

First action: Create the IGDB database tables in `backend/src/db/schema.ts`:
- `gamePlatforms` table
- `gameGenres` table  
- `games` table
- `gameMedia` table

Then create the IGDB API service and routes.

**Blocker:** Need Twitch Client ID and Client Secret for IGDB API access (IGDB uses Twitch OAuth). The user has already configured Twitch credentials, but IGDB access needs to be enabled in the Twitch Developer Console.
