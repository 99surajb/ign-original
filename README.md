# IGN India-Inspired Gaming News & Entertainment Website

An original gaming news and entertainment website inspired by IGN India's publicly observable functionality, layout, and user experience. Not a copy — all design tokens, code, and branding are original.

## Tech Stack

- **Frontend:** React 19 + TypeScript 5 + Vite + CSS custom properties
- **Backend:** Node.js 24 + Express 5 + Drizzle ORM + PostgreSQL 17
- **Authentication:** JWT (access + refresh tokens) + bcrypt
- **Testing:** Vitest + Testing Library + Playwright
- **Linting/Formatting:** ESLint + Prettier

## Project Structure

```
ign-original/
├── frontend/          # React SPA (Vite)
├── backend/           # Express API (Node.js)
├── docs/              # Architecture decision records, API specs
├── .github/workflows/ # CI/CD (GitHub Actions)
├── .env.example       # Environment variable template
├── .gitignore         # Git ignore rules
├── package.json       # Root workspace config
└── README.md          # This file
```

## Getting Started

### Prerequisites

- Node.js v20+
- npm
- PostgreSQL 17 (or Docker for containerized DB)
- Git

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd ign-original

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database credentials and secrets

# Set up the database
npm run db:push

# Start development servers
npm run dev
```

The frontend will be available at http://localhost:5173 and the backend API at http://localhost:3000.

### Database Setup with Docker (Optional)

```bash
docker compose up -d
```

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start frontend and backend dev servers concurrently |
| `npm run build` | Build frontend and backend for production |
| `npm run lint` | Run ESLint across all workspaces |
| `npm run test` | Run all tests across all workspaces |
| `npm run typecheck` | Run TypeScript type checking across all workspaces |
| `npm run db:generate` | Generate Drizzle migrations |
| `npm run db:push` | Push schema to database |
| `npm run db:studio` | Open Drizzle Studio |

## Architecture

- **Server-rendered HTML** with progressive enhancement
- **REST + JSON API** at `/api/v1/`
- **SSR-friendly** for SEO
- **Accessibility-first** (WCAG AA target)
- **No third-party ad/tracking scripts** (per project rules)

## License

MIT License
