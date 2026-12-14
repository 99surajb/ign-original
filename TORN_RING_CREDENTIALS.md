# TORN RING CREDENTIALS DOCUMENTATION

**Project:** TORN RING — Original Gaming & Entertainment Media Platform  
**Version:** 1.0  
**Last Updated:** 2026-12-13  
**WARNING:** This file contains NO actual secrets. It documents what credentials are needed, where to get them, and their status.

---

## 1. Credential Tracker

| # | Provider | Status | Credentials Needed | Configured | Credit Card | Free Tier | User Action |
|---|----------|--------|-------------------|------------|-------------|-----------|-------------|
| 1 | PostgreSQL | CONFIGURED | User, Password, DB | YES | No | Yes (self-hosted) | None |
| 2 | Twitch | PARTIAL | Client ID, Client Secret | PARTIAL | No | Yes | Register app |
| 3 | IGDB | MISSING | Client ID, Client Secret | NO | No | Yes | Register app |
| 4 | Steam | MISSING | API Key | NO | No | Yes | Register key |
| 5 | RAWG | MISSING | API Key | NO | No | Yes (limited) | Register key |
| 6 | YouTube Data API | MISSING | API Key | NO | No | Yes (quota) | Create project |
| 7 | TMDB | MISSING | API Key | NO | No | Yes | Create account |
| 8 | AniList | PENDING | None (public read) | NO | No | Yes | None |
| 9 | CheapShark | PENDING | None | NO | No | Yes | None |
| 10 | PandaScore | MISSING | Personal Access Token | NO | No | Yes (limited) | Register |
| 11 | Comic Vine | MISSING | API Key | NO | No | Yes (limited) | Register |
| 12 | Reddit | MISSING | Client ID, Client Secret | NO | No | Yes | Register app |
| 13 | JustWatch | NOT USED | API Key | NO | YES (paid) | No | N/A |

---

## 2. Detailed Credential Requirements

### Twitch (PARTIAL - Partially Configured)
| Field | Value | Source |
|-------|-------|--------|
| Client ID | `1musow1wh89urc8fwtlseqj7195bhe` | Twitch Developer Console |
| Client Secret | Configured in `.env` | Twitch Developer Console |
| Redirect URI | `http://localhost:3000/api/v1/auth/twitch/callback` | Configured |
| Token Encryption Key | Configured in `.env` | Generated locally |

**Status:** OAuth flow implemented and tested. Ready for end-to-end testing with real credentials.

### IGDB (MISSING)
| Field | Source |
|-------|--------|
| Client ID | Twitch Developer Console application |
| Client Secret | Twitch Developer Console application |

**Registration:** https://dev.twitch.tv/console/apps/create  
**Cost:** Free  
**Credit Card:** No  
**Rate Limit:** 60 requests/minute  
**User Action:** Create Twitch application, enable IGDB access, provide Client ID and Secret

### Steam (MISSING)
| Field | Source |
|-------|--------|
| API Key | https://steamcommunity.com/dev/apikey |

**Registration:** https://steamcommunity.com/dev/apikey  
**Cost:** Free  
**Credit Card:** No  
**Rate Limit:** 200,000 requests/day  
**User Action:** Register for Steam Web API key

### RAWG (MISSING)
| Field | Source |
|-------|--------|
| API Key | https://rawg.io/apidocs |

**Registration:** https://rawg.io/apidocs  
**Cost:** Free (50 requests/day)  
**Credit Card:** No  
**Rate Limit:** 50 requests/day  
**User Action:** Register for RAWG API key

### YouTube Data API (MISSING)
| Field | Source |
|-------|--------|
| API Key | Google Cloud Console |

**Registration:** https://console.cloud.google.com/  
**Cost:** Free (10,000 units/day)  
**Credit Card:** No (Google account required)  
**Rate Limit:** 10,000 units/day  
**User Action:** Create Google Cloud project, enable YouTube Data API, create API key

### TMDB (MISSING)
| Field | Source |
|-------|--------|
| API Key | https://www.themoviedb.org/settings/api |

**Registration:** https://www.themoviedb.org/settings/api  
**Cost:** Free  
**Credit Card:** No  
**Rate Limit:** 40 requests/10 seconds  
**User Action:** Create TMDB account, request API key

### PandaScore (MISSING)
| Field | Source |
|-------|--------|
| Personal Access Token | https://pandascore.co/settings |

**Registration:** https://pandascore.co/settings  
**Cost:** Free (limited)  
**Credit Card:** No  
**Rate Limit:** Varies  
**User Action:** Register for PandaScore API key

### Comic Vine (MISSING)
| Field | Source |
|-------|--------|
| API Key | Comic Vine developer registration |

**Registration:** https://comicvine.gamespot.com/api/documentation  
**Cost:** Free (limited)  
**Credit Card:** No  
**Rate Limit:** Varies  
**User Action:** Register for Comic Vine API key

### Reddit (MISSING)
| Field | Source |
|-------|--------|
| Client ID | Reddit app registration |
| Client Secret | Reddit app registration |

**Registration:** https://www.reddit.com/prefs/apps  
**Cost:** Free  
**Credit Card:** No  
**Rate Limit:** 600 requests/10 minutes  
**User Action:** Register Reddit application

---

## 3. Credential Status Summary

| Status | Count | Providers |
|--------|-------|-----------|
| Configured | 2 | PostgreSQL, Twitch (partial) |
| Missing | 10 | IGDB, Steam, RAWG, YouTube, TMDB, PandaScore, Comic Vine, Reddit, AniList (public), CheapShark (public) |
| Not Used | 1 | JustWatch (paid) |

---

## 4. Credential Request Template

When asking the user for credentials, use this format:

```
INTEGRATION: [Provider Name]
Status: Waiting for credentials.
Website: [Official registration URL]
Required:
- [Credential 1]
- [Credential 2]
Cost: Free (or paid with details)
Credit Card: No/Yes
Rate Limits: [Rate limit info]
Action required:
Ask the user to complete any necessary account registration and application setup.
```

---

## 5. Security Rules

1. **Never commit .env to version control** — .env is in .gitignore
2. **Never expose secrets in logs, documentation, or terminal output**
3. **Never invent credentials** — always ask the user
4. **Never expose secrets in API responses** — tokens are encrypted at rest
5. **User enters credentials directly** into their local .env file
6. **Rotate keys if compromised** — generate new encryption key

---

## 6. Next Credential Actions

| Priority | Provider | Action |
|----------|----------|--------|
| 1 | IGDB | Ask user to register Twitch app, enable IGDB |
| 2 | Steam | Ask user to register for API key |
| 3 | RAWG | Ask user to register for API key |
| 4 | YouTube | Ask user to create Google Cloud project |
| 5 | TMDB | Ask user to create account, request API key |
