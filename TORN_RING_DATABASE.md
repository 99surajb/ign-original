# TORN RING DATABASE DOCUMENTATION

**Project:** TORN RING — Original Gaming & Entertainment Media Platform  
**Version:** 1.0  
**Last Updated:** 2026-12-13  
**Database:** PostgreSQL 17 + Drizzle ORM

---

## 1. Connection Details

| Setting | Value |
|---------|-------|
| Host | localhost |
| Port | 5432 |
| Database | ign_original_dev |
| User | ign_dev_user |
| Password | change_me |
| SSL | disabled |
| Container | ign-original-postgres |

### Connection String
```
postgresql://ign_dev_user:change_me@localhost:5432/ign_original_dev
```

### Docker Configuration
```yaml
services:
  postgres:
    image: postgres:17-alpine
    container_name: ign-original-postgres
    environment:
      POSTGRES_USER: ign_dev_user
      POSTGRES_PASSWORD: change_me
      POSTGRES_DB: ign_original_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
```

---

## 2. Database Schema

### Tables Overview
| Table | Description | Row Count |
|-------|-------------|-----------|
| users | User accounts | 2 (seed) |
| categories | Content categories | 7 (seed) |
| content_items | Articles, reviews, guides | 4 (seed) |
| videos | Video content | 1 (seed) |
| comments | User comments | 0 |
| twitchAccounts | Twitch account links | 0 |

---

### Table: users
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default random | Primary key |
| email | TEXT | NOT NULL, UNIQUE | User email |
| passwordHash | TEXT | NOT NULL | bcrypt hash |
| displayName | TEXT | NOT NULL | Display name |
| avatarUrl | TEXT | Nullable | Profile image URL |
| role | TEXT | NOT NULL, DEFAULT 'reader' | reader, author, editor, admin |
| isActive | BOOLEAN | NOT NULL, DEFAULT true | Account active |
| emailVerified | BOOLEAN | NOT NULL, DEFAULT false | Email verified |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation time |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last update |

### Table: categories
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default random | Primary key |
| slug | TEXT | NOT NULL, UNIQUE | URL-friendly name |
| name | TEXT | NOT NULL | Display name |
| description | TEXT | Nullable | Category description |
| color | TEXT | Nullable | Hex color for badges |
| sortOrder | INTEGER | NOT NULL, DEFAULT 0 | Display order |
| parentId | UUID | FK → categories.id | Parent category (self-ref) |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation time |

### Table: contentItems
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default random | Primary key |
| slug | TEXT | NOT NULL, UNIQUE | URL-friendly slug |
| type | TEXT | NOT NULL | article, review, guide |
| title | TEXT | NOT NULL | Content title |
| excerpt | TEXT | Nullable | Short summary |
| body | TEXT | NOT NULL | Full content |
| authorId | UUID | FK → users.id | Author |
| categoryId | UUID | FK → categories.id | Category |
| status | TEXT | NOT NULL, DEFAULT 'draft' | draft, published, scheduled |
| publishedAt | TIMESTAMP | Nullable | Publication time |
| scheduledAt | TIMESTAMP | Nullable | Scheduled time |
| featured | BOOLEAN | NOT NULL, DEFAULT false | Featured content |
| readingTimeMin | INTEGER | Nullable | Estimated read time |
| metaTitle | TEXT | Nullable | SEO title |
| metaDescription | TEXT | Nullable | SEO description |
| canonicalUrl | TEXT | Nullable | Canonical URL |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation time |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last update |

### Table: videos
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default random | Primary key |
| slug | TEXT | NOT NULL, UNIQUE | URL-friendly slug |
| title | TEXT | NOT NULL | Video title |
| description | TEXT | Nullable | Video description |
| durationSec | INTEGER | Nullable | Duration in seconds |
| hlsManifestUrl | TEXT | Nullable | HLS stream URL |
| mp4FallbackUrl | TEXT | Nullable | MP4 fallback URL |
| posterImageUrl | TEXT | Nullable | Thumbnail URL |
| authorId | UUID | FK → users.id | Author |
| categoryId | UUID | FK → categories.id | Category |
| status | TEXT | NOT NULL, DEFAULT 'draft' | draft, published, scheduled |
| publishedAt | TIMESTAMP | Nullable | Publication time |
| featured | BOOLEAN | NOT NULL, DEFAULT false | Featured content |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation time |

### Table: comments
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default random | Primary key |
| contentId | UUID | FK → contentItems.id | Content item |
| parentId | UUID | FK → comments.id | Parent comment (reply) |
| authorId | UUID | FK → users.id | Author |
| body | TEXT | NOT NULL | Comment text |
| status | TEXT | NOT NULL, DEFAULT 'published' | published, hidden |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation time |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last update |

### Table: twitchAccounts
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, default random | Primary key |
| userId | UUID | NOT NULL, FK → users.id | Linked TORN RING user |
| twitchId | TEXT | NOT NULL, UNIQUE | Twitch user ID |
| twitchLogin | TEXT | NOT NULL | Twitch username |
| accessToken | TEXT | NOT NULL | Encrypted Twitch access token |
| refreshToken | TEXT | NOT NULL | Encrypted Twitch refresh token |
| expiresAt | TIMESTAMP | NOT NULL | Token expiration |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation time |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last update |

---

## 3. Seed Data

### Users
| id | email | role | isActive |
|----|-------|------|----------|
| 11111111-... | admin@tornring.com | admin | true |
| 22222222-... | reader@tornring.com | reader | true |

### Categories
| slug | name | color | sortOrder |
|------|------|-------|-----------|
| gaming | Gaming | #ef4444 | 1 |
| anime | Anime | #f97316 | 2 |
| esports | Esports | #10b981 | 3 |
| tech | Tech | #3b82f6 | 4 |
| reviews | Reviews | #8b5cf6 | 5 |
| videos | Videos | #06b6d4 | 6 |

### Content Items
| slug | type | title | status | featured |
|------|------|-------|----------|----------|
| future-of-open-world-gaming | article | Exploring the Future of Open-World Gaming | published | false |
| anime-adaptations-2026 | article | Anime Adaptations Worth Watching in 2026 | published | false |
| esports-tournament-recap | article | Major Tournament Recap: Finals Highlights | published | false |
| review-zelda-tears-of-the-kingdom | review | The Legend of Zelda: Tears of the Kingdom — Review | published | true |

### Videos
| slug | title | status | featured |
|------|-------|--------|----------|
| getting-started-game-dev | Getting Started with Game Development | published | true |

---

## 4. Migrations

### Migration Strategy
- **Current:** Schema defined in `backend/src/db/schema.ts`, pushed directly via `drizzle-kit push`
- **Future:** Use `drizzle-kit generate` to create migration files in `backend/src/db/migrations/`

### Available Commands
```bash
cd backend

# Generate migration from schema changes
npm run db:generate

# Push schema to database
npm run db:push

# Open Drizzle Studio (GUI)
npm run db:studio
```

### Migration Files
- Location: `backend/src/db/migrations/`
- Status: None generated yet (schema pushed directly)

---

## 5. Seed Data Script

**File:** `backend/seed.ts`

Creates:
- 2 users (admin@tornring.com, reader@tornring.com)
- 6 categories (gaming, anime, esports, tech, reviews, videos)
- 4 content items (3 articles, 1 review)
- 1 video

### Running the Seed
```bash
cd backend
npx tsx seed.ts
```

---

## 6. Encryption at Rest

### twitchAccounts Table
- `accessToken`: Encrypted with AES-256-GCM
- `refreshToken`: Encrypted with AES-256-GCM
- Encryption key: `TWITCH_TOKEN_ENCRYPTION_KEY` env var (256-bit, base64)
- Migration script: `backend/scripts/migrate-twitch-tokens.ts`

### Migration Command
```bash
cd backend
npx tsx scripts/migrate-twitch-tokens.ts
```

---

## 7. Database Operations

### Query Pattern (Drizzle ORM)
```typescript
import { db } from './lib/db';
import { eq, desc, ilike, or, sql, and } from 'drizzle-orm';
import { contentItems, categories, users } from './db/schema';

// Select with joins
const items = await db.select()
  .from(contentItems)
  .where(eq(contentItems.status, 'published'))
  .orderBy(desc(contentItems.publishedAt))
  .limit(20)
  .offset(0);

// Insert
const [newItem] = await db.insert(contentItems)
  .values({ title, slug, type, body, ... })
  .returning();

// Update
const [updated] = await db.update(contentItems)
  .set({ ...data, updatedAt: new Date() })
  .where(eq(contentItems.id, id))
  .returning();

// Delete
const [deleted] = await db.delete(contentItems)
  .where(eq(contentItems.id, id))
  .returning();
```

---

## 8. Future Schema Changes (Planned)

### Module 2: Gaming Database
- `games` table — game metadata from IGDB/RAWG/Steam
- `gamePlatforms` table — platforms (PC, PS5, Xbox, etc.)
- `gameGenres` table — genres (RPG, FPS, etc.)
- `gameMedia` table — screenshots, videos, artwork

### Module 3: CMS Enhancement
- `contentRevisions` table — content version history
- `contentTags` table — tagging system
- `contentTagMap` table — many-to-many tagging

### Module 13: Community
- `userProfiles` table — extended user profiles
- `userFollows` table — user following relationships
- `userBookmarks` table — user bookmarked content
- `userWatchlists` table — user watchlists

### Module 14: Events
- `events` table — gaming events, conventions, awards
- `eventRegistrations` table — user event registrations

### Module 15: Search
- `searchHistory` table — user search history
- `searchAnalytics` table — search analytics

### Module 16: AI Intelligence
- `contentAnalysis` table — AI content analysis results
- `contentRecommendations` table — AI recommendations

---

## 9. Backup Strategy

- Docker volume: `postgres_data`
- Backup command: `docker exec ign-original-postgres pg_dumpall -U ign_dev_user > backup.sql`
- Restore command: `cat backup.sql | docker exec -i ign-original-postgres psql -U ign_dev_user`
