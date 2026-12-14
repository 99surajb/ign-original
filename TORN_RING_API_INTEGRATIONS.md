# TORN RING API INTEGRATIONS

**Project:** TORN RING — Original Gaming & Entertainment Media Platform  
**Version:** 1.0  
**Last Updated:** 2026-12-13  
**Policy:** ZERO-COST — No paid APIs, no credit cards required

---

## 1. Integration Inventory

| # | Service | Purpose | Status | Cost | Auth | Rate Limit | Credentials |
|---|---------|---------|--------|------|------|------------|-------------|
| 1 | Twitch | OAuth login, live streams | IMPLEMENTED | Free | OAuth 2.0 | Varies | Client ID, Secret |
| 2 | IGDB | Gaming database, game metadata | PENDING | Free (twitch-owned) | OAuth 2.0 | 60 req/min | Client ID, Secret |
| 3 | Steam | Game data, user profiles | PENDING | Free | API Key | 200k req/day | API Key |
| 4 | RAWG | Video game database | PENDING | Free (limited) | API Key | 60 req/min | API Key |
| 5 | YouTube Data API | Video content | PENDING | Free (quota) | OAuth 2.0 / API Key | 10k units/day | API Key |
| 6 | TMDB | Movies & TV | PENDING | Free | API Key | 40 req/10s | API Key |
| 7 | AniList | Anime & manga | PENDING | Free | OAuth 2.0 / Public | 90 req/min | None (public) |
| 8 | CheapShark | Game deals & prices | PENDING | Free | None | No limit | None |
| 9 | PandaScore | Esports data | PENDING | Free (limited) | API Key | Varies | API Key |
| 10 | Comic Vine | Comics data | PENDING | Free (limited) | API Key | Varies | API Key |
| 11 | JustWatch | Streaming availability | PENDING | Paid (not used) | API Key | Varies | API Key |
| 12 | Reddit | Community content | PENDING | Free | OAuth 2.0 | 600 req/10min | Client ID, Secret |

---

## 2. Twitch Integration (IMPLEMENTED)

### Configuration
| Setting | Value |
|---------|-------|
| Client ID | `1musow1wh89urc8fwtlseqj7195bhe` (configured in .env) |
| Client Secret | Configured in .env (not exposed) |
| Redirect URI | `http://localhost:3000/api/v1/auth/twitch/callback` |
| Scope | `user:read:email` |

### Endpoints Used
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `https://id.twitch.tv/oauth2/authorize` | GET | User authorization |
| `https://id.twitch.tv/oauth2/token` | POST | Token exchange |
| `https://api.twitch.tv/helix/users` | GET | User profile |

### Implementation Status
- ✅ OAuth authorization flow
- ✅ Token exchange
- ✅ Profile fetching
- ✅ Account linking to TORN RING users
- ✅ AES-256-GCM encrypted token storage
- ✅ 17 unit tests

### Pending
- ⬜ Twitch stream embedding
- ❌ Twitch API v5 endpoints (deprecated, use Helix)

---

## 3. IGDB Integration (PENDING)

### Investigation Required
- **Website:** https://www.igdb.com/
- **API Documentation:** https://api-docs.igdb.com/
- **Authentication:** OAuth 2.0 (via Twitch)
- **Free Tier:** Yes, free for developers
- **Credit Card Required:** No
- **Rate Limits:** 60 requests per minute per IP
- **Commercial Use:** Allowed with attribution

### Required Credentials
| Credential | Source |
|------------|--------|
| Client ID | Twitch Developer Console application |
| Client Secret | Twitch Developer Console application |

### Data to Fetch
- Game titles, descriptions, cover art
- Release dates, platforms, genres
- Game ratings and summaries
- Franchise information

### Next Action
Ask user to create Twitch application and enable IGDB access.

---

## 4. Steam Integration (PENDING)

### Investigation Required
- **Website:** https://steamapi.xpaw.me/
- **API Documentation:** https://developer.valvesoftware.com/wiki/Steam_Web_API
- **Authentication:** API Key
- **Free Tier:** Yes
- **Credit Card Required:** No
- **Rate Limits:** 200,000 requests per day

### Required Credentials
| Credential | Source |
|------------|--------|
| API Key | https://steamcommunity.com/dev/apikey |

### Data to Fetch
- Game details, prices, release dates
- User profiles and game libraries
- Achievement data

### Next Action
Ask user to register for Steam Web API key.

---

## 5. RAWG Integration (PENDING)

### Investigation Required
- **Website:** https://rawg.io/
- **API Documentation:** https://api.rawg.io/docs/
- **Authentication:** API Key
- **Free Tier:** Yes (50 requests/day)
- **Credit Card Required:** No

### Required Credentials
| Credential | Source |
|------------|--------|
| API Key | https://rawg.io/apidocs |

### Data to Fetch
- Game details, ratings, release dates
- Screenshots, videos, genres
- Platform information

### Next Action
Ask user to register for RAWG API key.

---

## 6. YouTube Data API (PENDING)

### Investigation Required
- **Website:** https://developers.google.com/youtube/v3
- **API Documentation:** https://developers.google.com/youtube/v3/docs
- **Authentication:** API Key or OAuth 2.0
- **Free Tier:** Yes (10,000 units/day)
- **Credit Card Required:** No (but Google account required)

### Required Credentials
| Credential | Source |
|------------|--------|
| API Key | Google Cloud Console |

### Data to Fetch
- Video details, thumbnails, descriptions
- Channel information
- Search results

### Next Action
Ask user to create Google Cloud project and enable YouTube Data API.

---

## 7. TMDB Integration (PENDING)

### Investigation Required
- **Website:** https://www.themoviedb.org/
- **API Documentation:** https://developers.themoviedb.org/3
- **Authentication:** API Key (v3)
- **Free Tier:** Yes
- **Credit Card Required:** No

### Required Credentials
| Credential | Source |
|------------|--------|
| API Key | https://www.themoviedb.org/settings/api |

### Data to Fetch
- Movie details, posters, ratings
- TV show details, seasons, episodes
- Cast and crew information

### Next Action
Ask user to create TMDB account and request API key.

---

## 8. AniList Integration (PENDING)

### Investigation Required
- **Website:** https://anilist.co/
- **API Documentation:** https://github.com/AniList/ApiV2-GraphQL-Docs
- **Authentication:** OAuth 2.0 (or public for read-only)
- **Free Tier:** Yes
- **Credit Card Required:** No
- **Rate Limits:** 90 requests per minute

### Data to Fetch
- Anime details, titles, descriptions
- Manga details, chapters
- Character information
- Studio information

### Next Action
No credentials required for public read-only access. Can implement immediately.

---

## 9. CheapShark Integration (PENDING)

### Investigation Required
- **Website:** https://www.cheapshark.com/
- **API Documentation:** https://www.cheapshark.com/api
- **Authentication:** None required
- **Free Tier:** Yes
- **Credit Card Required:** No

### Data to Fetch
- Game deals, prices, stores
- Price history (limited)
- Game titles, release dates

### Next Action
No credentials required. Can implement immediately.

---

## 10. PandaScore Integration (PENDING)

### Investigation Required
- **Website:** https://pandascore.co/
- **API Documentation:** https://developers.pandascore.co/
- **Authentication:** API Key (Personal Access Token)
- **Free Tier:** Yes (limited)
- **Credit Card Required:** No

### Required Credentials
| Credential | Source |
|------------|--------|
| Personal Access Token | https://pandascore.co/settings |

### Data to Fetch
- Esports tournaments, matches
- Teams, players, rankings
- Match results and schedules

### Next Action
Ask user to register for PandaScore API key.

---

## 11. Comic Vine Integration (PENDING)

### Investigation Required
- **Website:** https://comicvine.gamespot.com/
- **API Documentation:** https://comicvine.gamespot.com/api/documentation
- **Authentication:** API Key
- **Free Tier:** Yes (limited)
- **Credit Card Required:** No

### Required Credentials
| Credential | Source |
|------------|--------|
| API Key | Comic Vine developer registration |

### Data to Fetch
- Comic book details, covers, issues
- Character information
- Publisher information

### Next Action
Ask user to register for Comic Vine API key.

---

## 12. Reddit Integration (PENDING)

### Investigation Required
- **Website:** https://www.reddit.com/
- **API Documentation:** https://www.reddit.com/dev/api/
- **Authentication:** OAuth 2.0
- **Free Tier:** Yes
- **Credit Card Required:** No
- **Rate Limits:** 600 requests per 10 minutes

### Required Credentials
| Credential | Source |
|------------|--------|
| Client ID | Reddit app registration |
| Client Secret | Reddit app registration |

### Data to Fetch
- Gaming subreddit posts
- Community discussions
- User comments

### Next Action
Ask user to register Reddit application.

---

## 13. JustWatch Integration (NOT USED)

### Reason
Requires paid API access. Not compatible with zero-cost policy.

### Alternative
Manual entry of streaming availability or user-submitted data.

---

## 14. Integration Priority Order

| Priority | Service | Reason |
|----------|---------|--------|
| 1 | IGDB | Core gaming database, free |
| 2 | RAWG | Gaming database alternative, free |
| 3 | Steam | Game data, free API key |
| 4 | YouTube | Video content, free quota |
| 5 | AniList | Anime/manga, no auth required |
| 6 | CheapShark | Game deals, no auth required |
| 7 | TMDB | Movies/TV, free API key |
| 8 | PandaScore | Esports, free API key |
| 9 | Comic Vine | Comics, free API key |
| 10 | Reddit | Community, free OAuth |

---

## 15. Integration Implementation Pattern

For each new integration:

1. Create API service module in `backend/src/lib/`
2. Define Zod schemas for request/response validation
3. Implement API client with fetch
4. Implement rate limiting (if needed)
5. Create database schema for stored data
6. Create API routes in `backend/src/index.ts`
7. Create frontend components and pages
8. Add unit tests
9. Update documentation

### Example Pattern
```typescript
// backend/src/lib/igdb.ts
import { z } from 'zod';

const IGDB_BASE_URL = 'https://api.igdb.com/v4';

export async function fetchGames(query: string): Promise<any[]> {
  // Implementation with OAuth 2.0 token
}
```

---

## 16. Credential Storage

| Credential | Storage Location | Encryption |
|------------|-----------------|------------|
| TWITCH_CLIENT_ID | .env | Plaintext (public) |
| TWITCH_CLIENT_SECRET | .env | Plaintext (secret) |
| TWITCH_TOKEN_ENCRYPTION_KEY | .env | Plaintext (encryption key) |
| IGDB_CLIENT_ID | .env (pending) | Plaintext (public) |
| IGDB_CLIENT_SECRET | .env (pending) | Plaintext (secret) |
| STEAM_API_KEY | .env (pending) | Plaintext (secret) |
| RAWG_API_KEY | .env (pending) | Plaintext (secret) |

**Never commit .env to version control.**
