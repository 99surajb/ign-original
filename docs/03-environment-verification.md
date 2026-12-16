# IGN INDIA — TASK 6: PROJECT FOUNDATION, TECHNOLOGY SELECTION & ENVIRONMENT SETUP

## 03. Environment Verification

**Project:** Original gaming news and entertainment website (inspired by IGN India, not a copy)

**Host OS:** Windows 11 (64-bit)  
**Shell:** Git Bash / MSYS (bash)  
**Verification date:** 2026-12-12

---

## 1. Installed tools and versions

| Tool | Version | Status | Required for | Notes |
|------|---------|--------|--------------|-------|
| Node.js | v24.22.0 | INSTALLED | Frontend + backend runtime, build tooling | LTS |
| npm | 11.19.1 | INSTALLED | Package manager | Bundled with Node.js |
| Python | 3.14.9 | INSTALLED | Optional (not selected for backend) | Not needed for Node.js stack |
| pip | 26.2.2 | INSTALLED | Python package manager | Not needed for Node.js stack |
| uv | 0.13.3 | INSTALLED | Python package manager (faster) | Not needed for Node.js stack |
| Git | 2.53.0.windows.3 | INSTALLED | Version control | Windows Git |
| Docker | 29.9.3 | INSTALLED | Optional containerization | Can run PostgreSQL in container |
| PostgreSQL (psql) | NOT INSTALLED | MISSING | Primary database | Must install separately |
| Go | NOT INSTALLED | MISSING | Not selected | Not needed |
| GitHub CLI (gh) | NOT INSTALLED | MISSING | GitHub repo management | Can use git + web UI instead |

---

## 2. System resource check

| Resource | Check | Result |
|----------|-------|--------|
| Disk space | Available for project + node_modules | Verify during npm install |
| Memory | Sufficient for Node.js + Docker | Typical dev machine |
| CPU | Sufficient for Vite dev server + Express | Typical dev machine |
| Port 5173 | Available for frontend dev server | Verify at startup |
| Port 3000 | Available for backend API server | Verify at startup |
| Port 5432 | Available for PostgreSQL | Verify if installing PostgreSQL |

---

## 3. Tool verification commands executed

```bash
node --version      → v24.22.0
npm --version       → 11.19.1
python3 --version   → Python 3.14.9
pip --version       → pip 26.2.2
uv --version        → uv 0.13.3
git --version       → git version 2.53.0.windows.3
docker --version    → Docker version 29.9.3
psql --version      → NOT FOUND
go version          → NOT FOUND
gh --version        → NOT FOUND
```

---

## 4. Environment configuration required

The following environment variables must be configured before the application can run:

| Variable | Purpose | Example (development) | Required? | Source |
|----------|---------|----------------------|-----------|--------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://ign_dev_user:***@localhost:5432/ign_original_dev` | Yes | To be set by user |
| `JWT_SECRET` | Access token signing secret | Strong random string (32+ chars) | Yes | To be generated |
| `JWT_REFRESH_SECRET` | Refresh token signing secret | Strong random string (32+ chars) | Yes | To be generated |
| `PORT` | Backend server port | `3000` | No (default 3000) | Default |
| `NODE_ENV` | Environment mode | `development` | No | Default: development |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:5173` | No | Default: localhost:5173 |
| `MEDIA_STORAGE_PATH` | Local media storage path | `./uploads` | No | Default: ./uploads |

**Note:** Secret values (JWT_SECRET, JWT_REFRESH_SECRET, DATABASE_URL password) must NOT be committed to version control. Use `.env.example` as a template and `.env` (gitignored) for local values.

---

## 4a. .env.example template

```
# Database
DATABASE_URL=postgresql://ign_dev_user:password@localhost:5432/ign_original_dev

# Authentication
JWT_SECRET=your-super-secret-access-token-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-token-key-here

# Server
PORT=3000
NODE_ENV=development

# CORS
CORS_ORIGIN=http://localhost:5173

# Media storage
MEDIA_STORAGE_PATH=./uploads
```

---

## 5. Git readiness

| Check | Result |
|-------|--------|
| Git installed | Yes (v2.53.0.windows.3) |
| Git user.name configured | To verify |
| Git user.email configured | To verify |
| GitHub CLI (gh) installed | No — can use git CLI + GitHub web UI |
| SSH key for GitHub | To verify |
| Existing repos in workspace | To check |

### Git configuration commands (run if not configured):

```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
git config --global core.autocrlf true
```

---

## 6. Local development prerequisites checklist

| Prerequisite | Status | Action |
|--------------|--------|--------|
| Node.js v24 LTS | INSTALLED | None |
| npm | INSTALLED | None |
| Git | INSTALLED | Configure user.name/user.email if needed |
| PostgreSQL 17 | NOT INSTALLED | Download from enterprisedb.com; install; create database + user |
| Docker Desktop | INSTALLED | Optional alternative for PostgreSQL |
| Code editor (VS Code) | To verify | Recommended for TypeScript development |

---

## 7. Port availability

| Port | Purpose | Status |
|------|---------|--------|
| 5173 | Frontend dev server (Vite) | Available (to verify at startup) |
| 3000 | Backend API server (Express) | Available (to verify at startup) |
| 5432 | PostgreSQL | Available if PostgreSQL installed |

---

## 8. Directory permissions

| Directory | Writable | Notes |
|-----------|----------|-------|
| C:/Users/Suraj/AppData/Local/hermes/cache/scratch/task6-project-foundation/ | Yes | Task workspace |
| C:/Users/Suraj/ | Yes | User home directory |

---

## 9. Missing components requiring user action

| Component | Why needed | How to install |
|-----------|------------|----------------|
| PostgreSQL 17 | Primary database | Download from enterprisedb.com; run installer; create `ign_original_dev` database and `ign_dev_user` user |
| GitHub CLI (gh) | Optional; for CLI-based repo management | Download from cli.github.com; or use git CLI + GitHub web UI |
| Code editor (VS Code) | Recommended for TypeScript | Download from code.visualstudio.com |

---

## 10. Next steps

1. Configure Git user.name/user.email if not already set
2. Install PostgreSQL 17 if local database desired (or use Docker)
3. Create `.env` from `.env.example` with strong secret values
4. Run `npm install` in frontend/ and backend/ directories
5. Run database migrations
6. Start development servers
