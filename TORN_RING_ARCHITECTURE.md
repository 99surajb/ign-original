# TORN RING ARCHITECTURE DOCUMENTATION

**Project:** TORN RING — Original Gaming & Entertainment Media Platform  
**Version:** 1.0  
**Last Updated:** 2026-12-13  
**Project Root:** C:/Users/Suraj/AppData/Local/hermes/cache/scratch/task6-project-foundation/ign-original/

---

## 1. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER (Frontend)                      │
│  React 19 + TypeScript 5 + Vite + CSS Custom Properties         │
│  Port: 5173                                                     │
└─────────────────────────────────────────────────────────────────┘
                              │ HTTPS/HTTP
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   API LAYER (Backend)                           │
│  Node.js 24 + Express 5 + TypeScript                            │
│  Port: 3000                                                     │
│  • REST API (RESTful)                                           │
│  • JWT Authentication                                           │
│  • OAuth 2.0 (Twitch)                                           │
│  • AES-256-GCM Token Encryption                                 │
└─────────────────────────────────────────────────────────────────┘
                              │ SQL (pg)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                 DATA LAYER (Database)                           │
│  PostgreSQL 17 + Drizzle ORM                                    │
│  Port: 5432 (Docker container)                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Backend Architecture

### Technology Stack
- **Runtime:** Node.js 24 LTS
- **Framework:** Express 5
- **Language:** TypeScript 5.8
- **Database:** PostgreSQL 17 (Docker)
- **ORM:** Drizzle ORM
- **Authentication:** JWT (jsonwebtoken) + bcrypt
- **Validation:** Zod
- **TLS/SSL:** Not configured (development only)

### Directory Structure
```
backend/
├── src/
│   ├── index.ts              # Application entry point, all routes
│   ├── lib/
│   │   ├── db.ts             # Drizzle ORM client + pg Pool
│   │   └── encryption.ts     # AES-256-GCM encryption utilities
│   ├── db/
│   │   └── schema.ts         # Drizzle schema definitions
│   └── ...
├── scripts/
│   └── migrate-twitch-tokens.ts
├── package.json
├── tsconfig.json
├── drizzle.config.ts
└── .env
```

### API Route Structure
```
GET  /api/v1/health                                    # Health check
GET  /api/v1                                           # API info

# Authentication
POST /api/v1/auth/register                             # User registration
POST /api/v1/auth/login                                # User login
POST /api/v1/auth/logout                               # User logout
GET  /api/v1/auth/me                                   # Get current user

# Twitch OAuth
GET  /api/v1/auth/twitch                               # Initiate OAuth flow
GET  /api/v1/auth/twitch/callback                      # OAuth callback

# Categories
GET  /api/v1/categories                                # List all categories
POST /api/v1/admin/categories                          # Create category (admin)

# Content
GET  /api/v1/content                                   # List content (paginated, filtered)
GET  /api/v1/content/:slug                             # Get single content item
POST /api/v1/admin/content                             # Create content (admin)
PUT  /api/v1/admin/content/:id                         # Update content (admin)
DELETE /api/v1/admin/content/:id                       # Delete content (admin)

# Videos
GET  /api/v1/videos                                    # List all videos

# Search
GET  /api/v1/search                                    # Search content
```

### Middleware Stack
1. `cors()` — Cross-origin resource sharing (origin: localhost:5173)
2. `express.json()` — JSON body parsing
3. Route handlers with async/await error handling
4. Global error handler — JSON error responses

### Authentication Flow
1. User registers/login via POST /api/v1/auth/register or /login
2. Server validates credentials, generates JWT
3. JWT returned to client, stored in localStorage
4. Client sends JWT in `Authorization: Bearer <token>` header
5. `authenticate` middleware verifies JWT on protected routes
6. `requireAdmin` middleware checks user role (admin/editor)

### Token Encryption (Twitch OAuth)
- Algorithm: AES-256-GCM (authenticated encryption)
- Key: 256-bit, stored in `TWITCH_TOKEN_ENCRYPTION_KEY` env var (base64)
- IV: 96-bit random, generated per encryption
- AAD: Fixed string "torntwitch"
- Storage: Encrypted JSON (iv + ciphertext + tag) in PostgreSQL text columns

---

## 3. Frontend Architecture

### Technology Stack
- **Runtime:** Browser (ES2022 + DOM)
- **Framework:** React 19
- **Build Tool:** Vite 6
- **Language:** TypeScript 5.8
- **Routing:** React Router DOM 7
- **Styling:** CSS custom properties (design tokens)
- **HTTP Client:** Fetch API
- **State:** React Context (AuthContext)

### Directory Structure
```
frontend/
├── src/
│   ├── main.tsx              # Entry point
│   ├── App.tsx               # Router configuration
│   ├── lib/
│   │   ├── api.ts            # API client (fetch wrapper)
│   │   ├── auth.ts           # Authentication service
│   │   └── cn.ts             # ClassName utility (clsx + tailwind-merge)
│   ├── context/
│   │   └── AuthContext.tsx   # Authentication context provider
│   ├── components/
│   │   ├── ui/               # Atomic UI components (Button, Input, etc.)
│   │   ├── navigation/       # Header, Footer, Nav, ProtectedRoute, etc.
│   │   ├── editorial/        # ArticleCard, ReviewCard, GameCard, etc.
│   │   └── media/            # VideoPlayer, ImageGallery, etc.
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── ArticlePage.tsx
│   │   ├── CategoryPage.tsx
│   │   ├── SearchPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── AdminDashboardPage.tsx
│   │   ├── AdminContentPage.tsx
│   │   └── NotFoundPage.tsx
│   ├── styles/
│   │   ├── tokens.css        # Design tokens (colors, typography, spacing)
│   │   └── globals.css       # Base styles + utility classes
│   └── types/
│       └── index.ts          # TypeScript interfaces
├── index.html
├── vite.config.ts
└── package.json
```

### Design System (TORN RING)
- **Background:** Dark charcoal (#0a0a0f primary, #111118 secondary)
- **Accent:** Strong red (#ef4444 primary, #dc2626 hover)
- **Secondary:** Metallic silver (#cbd5e1)
- **Typography:** White primary (#ffffff), muted grey (#a1a1aa)
- **Border:** Dark charcoal (#27272a)
- **Breakpoints:** Mobile (0px), Tablet (768px), Desktop (1024px), Wide (1440px), Ultrawide (1920px)

### Component Architecture
- **UI Components:** Atomic, reusable, styled with CSS custom properties
- **Navigation Components:** Header, Footer, Navigation, SearchPanel, UserMenu, etc.
- **Editorial Components:** ArticleCard, FeaturedArticle, ReviewCard, GameCard, etc.
- **Media Components:** VideoPlayer, ImageGallery, ImageLightbox, MediaControls, Thumbnail
- **Pages:** Page-level components composing UI and editorial components

### Authentication Flow (Frontend)
1. User submits login/register form
2. `auth.login()` / `auth.register()` sends credentials to API
3. JWT token and user data stored in localStorage
4. `AuthContext` provides auth state to all components
5. `ProtectedRoute` component guards admin routes
6. `api.request()` automatically attaches Bearer token to requests

---

## 4. Database Architecture

### Technology
- **Engine:** PostgreSQL 17
- **ORM:** Drizzle ORM
- **Connection:** pg Pool via node-postgres
- **Hosting:** Docker container (localhost:5432)

### Entity Relationship Diagram

```
┌─────────────┐      ┌──────────────────┐      ┌─────────────────┐
│   users     │      │   categories     │      │  content_items  │
│─────────────│      │──────────────────│      │─────────────────│
│ id (PK)     │────┬<│ id (PK)          │      │ id (PK)         │
│ email (UQ)  │    ││ slug (UQ)        │┬────►│ slug (UQ)       │
│ passwordHash│    ││ name             │ │    │ type            │
│ displayName │    ││ description      │ │    │ title           │
│ avatarUrl   │    ││ color            │ │    │ excerpt         │
│ role        │    ││ sortOrder        │ │    │ body            │
│ isActive    │    ││ parentId (FK)    │ │    │ authorId (FK)   │
│ emailVerified│   ││ createdAt        │ │    │ categoryId (FK) │
│ createdAt   │    │                  │ │    │ status            │
│ updatedAt   │    │                  │ │    │ publishedAt     │
└─────────────┘    │                  │ │    │ featured          │
                   │                  │ │    │ readingTimeMin    │
                   │                  │ │    │ createdAt         │
                   │                  │ │    │ updatedAt         │
                   │                  │ │    └─────────────────┘
                   │                  │ │
                   │                  │ │    ┌─────────────────┐
                   │                  │ │    │    videos       │
                   │                  │ │    │─────────────────│
                   └──────────────────┴┴────►│ id (PK)         │
                                              │ slug (UQ)       │
                                              │ title           │
                                              │ description     │
                                              │ durationSec     │
                                              │ hlsManifestUrl  │
                                              │ mp4FallbackUrl  │
                                              │ posterImageUrl  │
                                              │ authorId (FK)   │
                                              │ categoryId (FK) │
                                              │ status          │
                                              │ publishedAt     │
                                              │ featured        │
                                              │ createdAt       │
                                              └─────────────────┘

┌─────────────┐      ┌─────────────────┐
│  comments   │      │ twitch_accounts │
│─────────────│      │─────────────────│
│ id (PK)     │      │ id (PK)         │
│ contentId   │──────┤ userId (FK)     │
│ parentId    │      │ twitchId (UQ)   │
│ authorId    │      │ twitchLogin     │
│ body        │      │ accessToken     │
│ status      │      │ refreshToken    │
│ createdAt   │      │ expiresAt       │
│ updatedAt   │      │ createdAt       │
└─────────────┘      │ updatedAt       │
                     └─────────────────┘
```

### Relationships
- **users → contentItems:** One user can author many content items (1:N)
- **users → videos:** One user can author many videos (1:N)
- **users → comments:** One user can author many comments (1:N)
- **users → twitchAccounts:** One user can link one Twitch account (1:1)
- **categories → contentItems:** One category can have many content items (1:N)
- **categories → videos:** One category can have many videos (1:N)
- **categories → categories:** Self-referential parent/child (1:N)
- **contentItems → comments:** One content item can have many comments (1:N)
- **comments → comments:** Self-referential parent/child replies (1:N)

---

## 5. Security Architecture

### Authentication
- Password hashing: bcrypt (10 salt rounds)
- Session: JWT access tokens (7-day expiry)
- Token storage: client-side localStorage
- Token transmission: HTTP Authorization header (Bearer)

### Authorization
- Role-based access control: reader, author, editor, admin
- Admin routes require `editor` or `admin` role
- Content modification requires ownership or admin role

### Data Protection
- Twitch OAuth tokens: AES-256-GCM encrypted at rest
- Encryption key: 256-bit, base64-encoded, stored in env var
- Additional authenticated data: "torntwitch" fixed string
- IV: 96-bit random per encryption
- No plaintext token storage in database

### Input Validation
- Zod schemas for all request bodies
- Type-safe API responses
- SQL injection prevention via Drizzle ORM parameterized queries

---

## 6. Deployment Architecture

### Development
```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│  Frontend   │      │  Backend    │      │  PostgreSQL │
│  Port 5173  │      │  Port 3000  │      │  Port 5432  │
│  (Vite)     │      │  (tsx)      │      │  (Docker)   │
└─────────────┘      └─────────────┘      └─────────────┘
```

### Production (Planned)
- Frontend: Static site (Vite build output)
- Backend: Node.js server
- Database: PostgreSQL (managed or self-hosted)
- Reverse proxy: Nginx
- All zero-cost tiers
