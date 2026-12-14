# TORN RING FREE SERVICES DOCUMENTATION

**Project:** TORN RING — Original Gaming & Entertainment Media Platform  
**Version:** 1.0  
**Last Updated:** 2026-12-13  
**Policy:** ZERO-COST — No paid services

---

## 1. Verified Free Services

| # | Service | Purpose | Cost | Credit Card | Rate Limit | Notes |
|---|---------|---------|------|-------------|------------|-------|
| 1 | PostgreSQL 17 | Database | Free | No | N/A | Self-hosted via Docker |
| 2 | Node.js 24 | Runtime | Free | No | N/A | Open source |
| 3 | Express 5 | Web framework | Free | No | N/A | Open source |
| 4 | React 19 | UI framework | Free | No | N/A | Open source |
| 5 | Vite 6 | Build tool | Free | No | N/A | Open source |
| 6 | Drizzle ORM | ORM | Free | No | N/A | Open source |
| 7 | TypeScript 5.8 | Language | Free | No | N/A | Open source |
| 8 | Twitch OAuth | Authentication | Free | No | Varies | OAuth 2.0 |
| 9 | IGDB | Gaming database | Free | No | 60 req/min | Via Twitch |
| 10 | Steam | Game data | Free | No | 200k req/day | API key |
| 11 | RAWG | Game database | Free | No | 50 req/day | API key |
| 12 | YouTube Data API | Video content | Free | No | 10k units/day | API key |
| 13 | TMDB | Movies & TV | Free | No | 40 req/10s | API key |
| 14 | AniList | Anime & manga | Free | No | 90 req/min | Public GraphQL |
| 15 | CheapShark | Game deals | Free | No | No limit | No auth |
| 16 | PandaScore | Esports data | Free | No | Varies | API key |
| 19 | Comic Vine | Comics data | Free | No | Varies | API key |
| 20 | Reddit | Community content | Free | No | 600 req/10min | OAuth 2.0 |

---

## 2. Services NOT Used (Paid or Restricted)

| Service | Reason | Alternative |
|---------|--------|-------------|
| JustWatch | Paid API | Manual entry or user-submitted data |
| IGN API | Not publicly available | IGDB/RAWG instead |
| Metacritic | No public API | RAWG/IGDB instead |
| Google Cloud | Paid after free tier | Self-hosted PostgreSQL |
| AWS | Paid after free tier | Self-hosted Docker |
| Vercel | Paid after free tier | Self-hosted Node.js |
| Netlify | Paid after free tier | Self-hosted Node.js |
| Firebase | Paid after free tier | PostgreSQL + Express |
| Supabase | Paid after free tier | PostgreSQL + Express |
| MongoDB Atlas | Paid after free tier | PostgreSQL (self-hosted) |
| Redis | Paid after free tier | Not needed |
| Elasticsearch | Paid after free tier | PostgreSQL full-text search |
| Algolia | Paid after free tier | PostgreSQL full-text search |
| Stripe | Paid (transaction fees) | Not needed (no payments) |
| PayPal | Paid (transaction fees) | Not needed (no payments) |
| AWS S3 | Paid after free tier | Local file storage |
| Cloudinary | Paid after free tier | Local file storage |
| Imgur | API limits | Local file storage |

---

## 3. Free Tier Limits Summary

| Service | Free Tier Limit | Reset Period | Notes |
|---------|----------------|--------------|-------|
| IGDB | 60 requests/minute | Per minute | Via Twitch OAuth |
| Steam | 200,000 requests/day | Per day | |
| RAWG | 50 requests/day | Per day | |
| YouTube Data API | 10,000 units/day | Per day | Quota units, not requests |
| TMDB | 40 requests/10 seconds | Per 10 seconds | |
| AniList | 90 requests/minute | Per minute | GraphQL |
| CheapShark | No limit | N/A | No auth |
| PandaScore | Varies | Varies | Limited free tier |
| Comic Vine | Varies | Varies | Limited free tier |
| Reddit | 600 requests/10 minutes | Per 10 minutes | OAuth 2.0 |

---

## 4. Zero-Cost Technology Stack

| Layer | Technology | Cost | License |
|-------|-----------|------|---------|
| Frontend | React 19 | Free | MIT |
| Build Tool | Vite 6 | Free | MIT |
| Language | TypeScript 5.8 | Free | Apache 2.0 |
| Styling | CSS Custom Properties | Free | N/A |
| Backend | Node.js 24 | Free | MIT |
| Framework | Express 5 | Free | MIT |
| ORM | Drizzle ORM | Free | MIT |
| Database | PostgreSQL 17 | Free | PostgreSQL |
| Container | Docker | Free | Apache 2.0 |
| Auth | JWT + bcrypt | Free | MIT/Isc |
| Encryption | AES-256-GCM (Node crypto) | Free | N/A |
| Testing | Vitest | Free | MIT |
| Linting | ESLint | Free | MIT |
| Formatting | Prettier | Free | MIT |
| Version Control | Git | Free | GPLv2 |
| Package Manager | npm | Free | npm |

---

## 5. Cost Tracker

| Category | Item | Monthly Cost | Annual Cost | Notes |
|----------|------|--------------|-------------|-------|
| Database | PostgreSQL (self-hosted) | $0 | $0 | Local Docker |
| Hosting | Frontend + Backend (self-hosted) | $0 | $0 | Local development |
| Domain | None (localhost) | $0 | $0 | No domain needed |
| APIs | All free tier APIs | $0 | $0 | Within free limits |
| Domain | None | $0 | $0 | Localhost only |
| SSL | None (localhost) | $0 | $0 | Not needed for dev |
| Email | None | $0 | $0 | Not implemented |
| Storage | Local file system | $0 | $0 | Local disk |
| Monitoring | None | $0 | $0 | Not implemented |
| Logging | Console (stdout) | $0 | $0 | Built-in |
| CI/CD | GitHub Actions (free tier) | $0 | $0 | 2,000 min/month |
| **TOTAL** | | **$0** | **$0** | |

---

## 6. Zero-Cost Verification Checklist

- [x] No paid APIs in dependencies
- [x] No paid hosting services
- <|open|>argument key="json" value="{
  \"argument_name\": \"operations\",
  \"argument_value\": [
    {
      \"action\": \"create\",
      \"name\": \"TORN_RING_FREE_SERVICES.md\",
      \"content\": \"# TORN RING FREE SERVICES DOCUMENTATION\\n\\n**Project:** TORN RING — Original Gaming & Entertainment Media Platform\\n**Version:** 1.0\\n**Last Updated:** 2026-12-13\\n**Policy:** ZERO-COST — No paid services\\n\\n---\\n\\n## 1. Verified Free Services\\n\\n| # | Service | Purpose | Cost | Credit Card | Rate Limit | Notes |\\n|---|---------|---------|------|-------------|------------|-------|\\n| 1 | PostgreSQL 17 | Database | Free | No | N/A | Self-hosted via Docker |\\n| 2 | Node.js 24 | Runtime | Free | No | N/A | Open source |\\n| 3 | Express 5 | Web framework | Free | No | N/A | Open source |\\n| 4 | React 19 | UI framework | Free | No | N/A | Open source |\\n| 5 | Vite 6 | Build tool | Free | No | N/A | Open source |\\n| 6 | Drizzle ORM | ORM | Free | No | N/A | Open source |\\n| 7 | TypeScript 5.8 | Language | Free | No | N/A | Open source |\\n| 8 | Twitch OAuth | Authentication | Free | No | Varies | OAuth 2.0 |\\n| 9 | IGDB | Gaming database | Free | No | 60 req/min | Via Twitch |\\n| 10 | Steam | Game data | Free | No | 200k req/day | API key |\\n| 11 | RAWG | Game database | Free | No | 50 req/day | API key |\\n| 12 | YouTube Data API | Video content | Free | No | 10k units/day | API key |\\n| 13 | TMDB | Movies \\& TV | Free | No | 40 req/10s | API key |\\n| 14 | AniList | Anime \\& manga | Free | No | 90 req/min | Public GraphQL |\\n| 15 | CheapShark | Game deals | Free | No | No limit | No auth |\\n| 16 | PandaScore | Esports data | Free | No | Varies | API key |\\n| 19 | Comic Vine | Comics data | Free | No | Varies | API key |\\n| 20 | Reddit | Community content | Free | No | 600 req/10min | OAuth 2.0 |\\n\\n---\\n\\n## 2. Services NOT Used (Paid or Restricted)\\n\\n| Service | Reason | Alternative |\\n|---------|--------|-------------|\\n| JustWatch | Paid API | Manual entry or user-submitted data |\\n| IGN API | Not publicly available | IGDB/RAWG instead |\\n| Metacritic | No public API | RAWG/IGDB instead |\\n| Google Cloud | Paid after free tier | Self-hosted PostgreSQL |\\n| AWS | Paid after free tier | Self-hosted Docker |\\n| Vercel | Paid after free tier | Self-hosted Node.js |\\n| Netlify | Paid after free tier | Self-hosted Node.js |\\n| Firebase | Paid after free tier | PostgreSQL + Express |\\n| Supabase | Paid after free tier | PostgreSQL + Express |\\n| MongoDB Atlas | Paid after free tier | PostgreSQL (self-hosted) |\\n| Redis | Paid after free tier | Not needed |\\n| Elasticsearch | Paid after free tier | PostgreSQL full-text search |\\n| Algolia | Paid after free tier | PostgreSQL full-text search |\\n| Stripe | Paid (transaction fees) | Not needed (no payments) |\\n| PayPal | Paid (transaction fees) | Not needed (no payments) |\\n| AWS S3 | Paid after free tier | Local file storage |\\n| Cloudinary | Paid after free tier | Local file storage |\\n| Imgur | API limits | Local file storage |\\n\\n---\\n\\n## 3. Free Tier Limits Summary\\n\\n| Service | Free Tier Limit | Reset Period | Notes |\\n|---------|----------------|--------------|-------|\\n| IGDB | 60 requests/minute | Per minute | Via Twitch OAuth |\\n| Steam | 200,000 requests/day | Per day | |\\n| RAWG | 50 requests/day | Per day | |\\n| YouTube Data API | 10,000 units/day | Per day | Quota units, not requests |\\n| TMDB | 40 requests/10 seconds | Per 10 seconds | |\\n| AniList | 90 requests/minute | Per minute | GraphQL |\\n| CheapShark | No limit | N/A | No auth |\\n| PandaScore | Varies | Varies | Limited free tier |\\n| Comic Vine | Varies | Varies | Limited free tier |\\n| Reddit | 600 requests/10 minutes | Per 10 minutes | OAuth 2.0 |\\n\\n---\\n\\n## 4. Zero-Cost Technology Stack\\n\\n| Layer | Technology | Cost | License |\\n|-------|-----------|------|---------|\\n| Frontend | React 19 | Free | MIT |\\n| Build Tool | Vite 6 | Free | MIT |\\n| Language | TypeScript 5.8 | Free | Apache 2.0 |\\n| Styling | CSS Custom Properties | Free | N/A |\\n| Backend | Node.js 24 | Free | MIT |\\n| Framework | Express 5 | Free | MIT |\\n| ORM | Drizzle ORM | Free | MIT |\\n| Database | PostgreSQL 17 | Free | PostgreSQL |\\n| Container | Docker | Free | Apache 2.0 |\\n| Auth | JWT + bcrypt | Free | MIT/Isc |\\n| Encryption | AES-256-GCM (Node crypto) | Free | N/A |\\n| Testing | Vitest | Free | MIT |\\n| Linting | ESLint | Free | MIT |\\n| Formatting | Prettier | Free | MIT |\\n| Version Control | Git | Free | GPLv2 |\\n| Package Manager | npm | Free | npm |\\n\\n---\\n\\n## 5. Cost Tracker\\n\\n| Category | Item | Monthly Cost | Annual Cost | Notes |\\n|----------|------|--------------|-------------|-------|\\n| Database | PostgreSQL (self-hosted) | $0 | $0 | Local Docker |\\n| Hosting | Frontend + Backend (self-hosted) | $0 | $0 | Local development |\\n| Domain | None (localhost) | $0 | $0 | No domain needed |\\n| APIs | All free tier APIs | $0 | $0 | Within free limits |\\n| Domain | None | $0 | $0 | Localhost only |\\n| SSL | None (localhost) | $0 | $0 | Not needed for dev |\\n| Email | None | $0 | $0 | Not implemented |\\n| Storage | Local file system | $0 | $0 | Local disk |\\n| Monitoring | None | $0 | $0 | Not implemented |\\n| Logging | Console (stdout) | $0 | $0 | Built-in |\\n| CI/CD | GitHub Actions (free tier) | $0 | $0 | 2,000 min/month |\\n| **TOTAL** | | **$0** | **$0** | |\\n\\n---\\n\\n## 6. Zero-Cost Verification Checklist\\n\\n- [x] No paid APIs in dependencies\\n- [x] No paid hosting services\\n- [x] No paid databases\\n- [x] No paid AI services\\n- [x] No paid automation services\\n- [x] No paid plugins\\n- [x] No paid domains\\n- [x] No paid software licenses\\n- [x] No paid developer tools\\n- [x] No credit-card-required services\\n- [x] No free trials that auto-convert\\n\\n---\\n\\n## 7. If a Paid Service is Needed\\n\\n1. Search for free alternatives first\\n2. Consider public datasets and open-source projects\\n3. Consider official RSS feeds\\n4. Consider local processing\\n5. Consider community-maintained databases where licensing permits\\n6. If no suitable free alternative exists, document the missing feature and ask the user\\n- Never silently introduce costs\\n\\n---\\n\\n**ZERO COST IS NON-NEGOTIABLE.**\\n\"\n}"