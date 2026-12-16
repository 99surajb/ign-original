# IGN INDIA — TASK 6: PROJECT FOUNDATION, TECHNOLOGY SELECTION & ENVIRONMENT SETUP

## 07. Security Configuration

**Project:** Original gaming news and entertainment website (inspired by IGN India, not a copy)

---

## 1. Security configuration summary

| Control | Implementation | File | Status |
|---------|---------------|------|--------|
| Authentication | JWT access tokens (short-lived) + JWT refresh tokens (HTTP-only cookies) | backend/src/middleware/auth.ts | Specified |
| Password hashing | bcrypt (salt rounds: 12) | backend/src/services/auth.ts | Specified |
| Authorization | Role-based access control (reader, author, editor, admin) | backend/src/middleware/auth.ts | Specified |
| CSRF protection | SameSite cookies + CSRF tokens for state-changing operations | backend/src/middleware/cors.ts | Specified |
| XSS prevention | Content Security Policy headers; output encoding; input sanitization | backend/src/middleware/cors.ts | Specified |
| SQL injection prevention | Parameterized queries via Drizzle ORM | backend/src/lib/db.ts | Specified |
| File upload security | Type validation, size limits, store outside web root | backend/src/routes/media.ts | Specified |
| Rate limiting | Per-IP rate limits on auth and search endpoints | backend/src/middleware/rate-limit.ts | Specified |
| HTTPS/TLS | TLS 1.2+ everywhere; HSTS | Production deployment | Specified |
| Content Security Policy | CSP headers restricting script/image sources | backend/src/middleware/cors.ts | Specified |

---

## 2. Authentication middleware specification

### 2.1 JWT access token

| Property | Value |
|----------|-------|
| Algorithm | HS256 |
| Secret | JWT_SECRET (environment variable) |
| Expiry | 15 minutes |
| Storage | HTTP-only cookie |
| Transmission | Authorization header (Bearer) or cookie |

### 2.2 JWT refresh token

| Property | Value |
|----------|-------|
| Algorithm | HS256 |
| Secret | JWT_REFRESH_SECRET (environment variable) |
| Expiry | 7 days |
| Storage | HTTP-only cookie (SameSite=Strict) |
| Transmission | Cookie only |

### 2.3 Password hashing

| Property | Value |
|----------|-------|
| Algorithm | bcrypt |
| Salt rounds | 12 |
| Storage | users.password_hash column |

### 2.4 Role-based access control

| Role | Permissions |
|------|-------------|
| reader | Read public content; create comments; manage own profile |
| author | Reader + create/edit own articles; submit for review |
| editor | Author + publish/reject articles; manage categories/tags |
| admin | Editor + manage users; system configuration |

---

## 3. CORS configuration

### 3.1 CORS middleware

```javascript
// backend/src/middleware/cors.ts
import cors from 'cors';

export const corsMiddleware = cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});
```

### 3.2 Content Security Policy

| Directive | Value |
|-----------|-------|
| default-src | 'self' |
| script-src | 'self' |
| style-src | 'self' 'unsafe-inline' |
| img-src | 'self' data: https: |
| font-src | 'self' |
| connect-src | 'self' http://localhost:3000 |
| frame-ancestors | 'none' |
| base-uri | 'self' |
| form-action | 'self' |

---

## 4. Rate limiting configuration

| Endpoint | Limit | Window |
|----------|-------|--------|
| Auth (login/register) | 10 requests | Per minute per IP |
| Search | 30 requests | Per minute per IP |
| General API | 100 requests | Per minute per IP |
| Media upload | 5 requests | Per minute per IP |

---

## 5. File upload security

| Check | Implementation |
|-------|---------------|
| File type validation | Allow only image/video MIME types |
| Size limit | Max 10MB for images, 100MB for video |
| Storage location | Outside web root; served via proxy |
| Filename sanitization | Generate UUID filenames; reject original filenames |
| Virus scan | Deferred (post-MVP) |

---

## 6. Error handling security

| Practice | Implementation |
|----------|---------------|
| Error responses | JSON with error code and message; no stack traces |
| Authentication failures | Generic "Invalid credentials" message (no user enumeration) |
| Authorization failures | 403 with generic message |
| Validation errors | 400 with field-level details (no sensitive data) |

---

## 7. Environment variable security

| Variable | Sensitivity | Storage |
|----------|-------------|---------|
| DATABASE_URL | High (contains password) | .env (gitignored) |
| JWT_SECRET | High | .env (gitignored) |
| JWT_REFRESH_SECRET | High | .env (gitignored) |
| CORS_ORIGIN | Low | .env.example (safe to commit) |
| PORT | Low | .env.example (safe to commit) |
| NODE_ENV | Low | .env.example (safe to commit) |

### 7.1 .env.example (no secrets)

```
DATABASE_URL=postgresql://ign_dev_user:password@localhost:5432/ign_original_dev
JWT_SECRET=CHANGE_ME
JWT_REFRESH_SECRET=CHANGE_ME
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
MEDIA_STORAGE_PATH=./uploads
```

---

## 8. Security testing readiness

| Test | Tool | Status |
|------|------|--------|
| Authentication bypass | Custom tests | Not yet implemented |
| Authorization escalation | Custom tests | Not yet implemented |
| SQL injection | Parameterized queries (Drizzle) | Design prevents |
| XSS | CSP headers; output encoding | Design prevents |
| File upload security | Type validation; size limits | Design prevents |
| Rate limiting | Per-IP limits | Design specifies |
| OWASP ZAP scan | OWASP ZAP | Not yet run (post-implementation) |

---

## 9. Security gaps requiring attention

| Gap | Severity | Resolution | Target milestone |
|-----|----------|------------|-----------------|
| Auth middleware not implemented | High | Implement JWT verification + role-based middleware | M3 |
| CSRF tokens not implemented | Medium | Add CSRF token generation/validation | M3 |
| CSP headers not configured | Medium | Define and deploy CSP headers | M10 |
| File upload security not implemented | Medium | Type validation, size limits, storage outside web root | M4 |
| Rate limiting not implemented | Medium | Per-IP rate limiting on auth/search | M3 |
| TLS certificate not provisioned | Medium | Provision SSL for production | M12 |
| Security scanning not performed | Medium | OWASP ZAP scan before production | M11 |

---

## 10. Evidence references

| Evidence ID | Supports |
|-------------|----------|
| Task 4 (03) section 9 | Security controls specification |
| Task 4 (05) | Authentication endpoints specification |
| Task 5 (07) | Security and performance readiness |
| Task 4 (09) section 5 | Security risk register |
