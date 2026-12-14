import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';
import { db } from './lib/db';
import { encryptToString } from './lib/encryption';
import {
  users,
  categories,
  contentItems,
  videos,
  twitchAccounts,
} from './db/schema';
import { eq, desc, ilike, or, sql, and, SQL } from 'drizzle-orm';
import { z } from 'zod';
import {
  fetchGamesFromIGDB,
  fetchGamesFiltered,
  fetchGameFromIGDBBySlug,
  normalizeIGDBGame,
  IGDBGame,
  buildIGDBImageUrl,
} from './lib/igdb';
import { fetchAndStoreRSSArticles } from './lib/rss';
import { fetchAndStoreYouTubeTrailers } from './lib/youtube-rss';

dotenv.config();

// ============================================================
// LOAD SCRAPED DATASETS ON STARTUP
// ============================================================
let scrapedArticles: any[] = [];
let scrapedGames: any[] = [];

try {
  const articlesRaw = fs.readFileSync('D:/scraped_sites/ign-everything/articles-complete.json', 'utf-8');
  scrapedArticles = JSON.parse(articlesRaw);
  console.log(`Loaded ${scrapedArticles.length} scraped articles from ign-everything`);
} catch (e) {
  console.warn('Could not load articles-complete.json:', e.message);
}

try {
  const gamesRaw = fs.readFileSync('D:/scraped_sites/igdb-everything/igdb-sections.json', 'utf-8');
  const gamesData = JSON.parse(gamesRaw);
  scrapedGames = gamesData.items || [];
  console.log(`Loaded ${scrapedGames.length} scraped game sections from igdb-everything`);
} catch (e) {
  console.warn('Could not load igdb-sections.json:', e.message);
}

// Helper: slugify a title
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// Helper: find article by slug, id, or normalized title
function findArticleBySlug(slug: string): any {
  if (!slug) return null;
  return (
    scrapedArticles.find((a) => a.slug === slug) ||
    scrapedArticles.find((a) => slugify(a.title || '') === slug) ||
    scrapedArticles.find((a) => a.url?.includes(slug))
  );
}

// Helper: ensure image URL is never null
function ensureImageUrl(item: any): string {
  return item.imageUrl || `/scraped-images/img_${((item.id || Math.random()) % 50) + 1}.jpg` || '/scraped-images/img_01.jpg';
}

// Decode HTML entities
function decodeHTMLEntities(text: string): string {
  if (!text) return text;
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// STATIC FILE SERVING — Scraped image directories
// ============================================================
const IGN_IMAGES_DIR = 'D:/scraped_sites/ign-everything/images';
const IGDB_IMAGES_DIR = 'D:/scraped_sites/igdb-everything/images';
app.use('/scraped-images', express.static(IGN_IMAGES_DIR));
app.use('/igdb-images', express.static(IGDB_IMAGES_DIR));
const JWT_SECRET = process.env.JWT_SECRET || 'change_me_to_a_strong_random_string_at_least_32_chars';
const JWT_EXPIRES_IN = '7d';

// Twitch OAuth configuration
const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const TWITCH_CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;
const TWITCH_REDIRECT_URI = process.env.TWITCH_REDIRECT_URI || 'http://localhost:3000/api/v1/auth/twitch/callback';

const TWITCH_AUTH_URL = 'https://id.twitch.tv/oauth2/authorize';
const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
const TWITCH_USERS_URL = 'https://api.twitch.tv/helix/users';

// Twitch API response types
interface TwitchTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

interface TwitchUser {
  id: string;
  login: string;
  display_name: string;
  profile_image_url: string;
}

interface TwitchUsersResponse {
  data: TwitchUser[];
}

// OAuth state store (in-memory with expiration)
const oauthStateStore = new Map<string, { expiresAt: number }>();
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function generateState(): string {
  return crypto.randomBytes(32).toString('hex');
}

function storeState(state: string): void {
  oauthStateStore.set(state, { expiresAt: Date.now() + STATE_TTL_MS });
}

function consumeState(state: string): boolean {
  const entry = oauthStateStore.get(state);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    oauthStateStore.delete(state);
    return false;
  }
  oauthStateStore.delete(state);
  return true;
}

// Cleanup expired states every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [state, entry] of oauthStateStore.entries()) {
    if (now > entry.expiresAt) {
      oauthStateStore.delete(state);
    }
  }
}, 5 * 60 * 1000).unref();

// Validation schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const contentSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  type: z.enum(['article', 'review', 'guide']),
  excerpt: z.string().optional(),
  body: z.string().min(1),
  categoryId: z.string().uuid(),
  status: z.enum(['draft', 'published', 'scheduled']).default('draft'),
  featured: z.boolean().default(false),
  readingTimeMin: z.number().optional(),
});

const categorySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  color: z.string().optional(),
  sortOrder: z.number().default(0),
  parentId: z.string().uuid().optional(),
});

// Auth token helpers
function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token: string): { userId: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string };
  } catch {
    return null;
  }
}

// Auth middleware — attaches req.userId
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'unauthorized', message: 'No token provided', code: 401 });
  }
  const token = authHeader.substring(7);
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'unauthorized', message: 'Invalid token', code: 401 });
  }
  (req as any).userId = payload.userId;
  next();
}

// Admin middleware — requires authenticated user with admin or editor role
async function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const userId = (req as any).userId;
  if (!userId) {
    return res.status(401).json({ error: 'unauthorized', message: 'No user context', code: 401 });
  }
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    return res.status(404).json({ error: 'not_found', message: 'User not found', code: 404 });
  }
  if (user.role !== 'admin' && user.role !== 'editor') {
    return res.status(403).json({ error: 'forbidden', message: 'Admin access required', code: 403 });
  }
  next();
}

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use('/scraped-images', express.static('public/scraped-images'));

// Health endpoint
app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root endpoint
app.get('/api/v1', (_req, res) => {
  res.json({ name: 'TORN RING API', version: '0.1.0', status: 'running' });
});

// ============================================================
// AUTH ROUTES
// ============================================================

// Register
app.post('/api/v1/auth/register', async (req, res) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await db.select().from(users).where(eq(users.email, data.email)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'conflict', message: 'Email already registered', code: 409 });
    }
    const passwordHash = await bcrypt.hash(data.password, 10);
    const [newUser] = await db.insert(users).values({
      email: data.email,
      passwordHash,
      displayName: data.displayName,
      role: 'reader',
      isActive: true,
      emailVerified: false,
    }).returning();
    const token = generateToken(newUser.id);
    res.json({
      data: {
        user: { id: newUser.id, email: newUser.email, displayName: newUser.displayName, role: newUser.role },
        token,
      },
    });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// Login
app.post('/api/v1/auth/login', async (req, res) => {
  try {
    const data = loginSchema.parse(req.body);
    const [user] = await db.select().from(users).where(eq(users.email, data.email)).limit(1);
    if (!user) {
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials', code: 401 });
    }
    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials', code: 401 });
    }
    if (!user.isActive) {
      return res.status(401).json({ error: 'unauthorized', message: 'Account deactivated', code: 401 });
    }
    const token = generateToken(user.id);
    res.json({
      data: {
        user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
        token,
      },
    });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// Logout
app.post('/api/v1/auth/logout', (_req, res) => {
  res.json({ data: { message: 'Logged out' } });
});

// Get current user
app.get('/api/v1/auth/me', authenticate, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      return res.status(404).json({ error: 'not_found', message: 'User not found', code: 404 });
    }
    res.json({
      data: {
        user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// TWITCH OAUTH ROUTES
// ============================================================

// Initiate Twitch OAuth flow
app.get('/api/v1/auth/twitch', (_req, res) => {
  if (!TWITCH_CLIENT_ID) {
    return res.status(500).json({
      error: 'not_configured',
      message: 'Twitch OAuth is not configured. TWITCH_CLIENT_ID is missing.',
      code: 500,
    });
  }

  const state = generateState();
  storeState(state);

  const scope = 'user:read:email';
  const authUrl = new URL(TWITCH_AUTH_URL);
  authUrl.searchParams.set('client_id', TWITCH_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', TWITCH_REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', scope);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('force_verify', 'false');

  res.redirect(authUrl.toString());
});

// Twitch OAuth callback
app.get('/api/v1/auth/twitch/callback', async (req, res) => {
  const { code, state, error: twitchError } = req.query;

  // Handle Twitch error responses
  if (twitchError) {
    return res.status(400).json({
      error: 'twitch_error',
      message: `Twitch authorization failed: ${String(twitchError)}`,
      code: 400,
    });
  }

  if (!code || typeof code !== 'string') {
    return res.status(400).json({
      error: 'invalid_request',
      message: 'Missing authorization code.',
      code: 400,
    });
  }

  if (!state || typeof state !== 'string') {
    return res.status(400).json({
      error: 'invalid_request',
      message: 'Missing state parameter.',
      code: 400,
    });
  }

  // Validate state parameter (CSRF protection)
  if (!consumeState(state)) {
    return res.status(400).json({
      error: 'invalid_state',
      message: 'Invalid or expired state parameter.',
      code: 400,
    });
  }

  if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET) {
    return res.status(500).json({
      error: 'not_configured',
      message: 'Twitch OAuth is not configured.',
      code: 500,
    });
  }

  try {
    // Exchange authorization code for access token
    const tokenResponse = await fetch(TWITCH_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: TWITCH_CLIENT_ID,
        client_secret: TWITCH_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: TWITCH_REDIRECT_URI,
      }),
    });

    if (!tokenResponse.ok) {
      const errorBody = await tokenResponse.text().catch(() => '');
      return res.status(400).json({
        error: 'token_exchange_failed',
        message: `Failed to exchange authorization code: ${errorBody}`,
        code: 400,
      });
    }

    const tokenData = (await tokenResponse.json()) as TwitchTokenResponse;
    const { access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn } = tokenData;

    if (!accessToken) {
      return res.status(500).json({
        error: 'token_exchange_failed',
        message: 'No access token received from Twitch.',
        code: 500,
      });
    }

    // Fetch Twitch user profile
    const profileResponse = await fetch(TWITCH_USERS_URL, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Client-Id': TWITCH_CLIENT_ID,
      },
    });

    if (!profileResponse.ok) {
      return res.status(500).json({
        error: 'profile_fetch_failed',
        message: 'Failed to fetch Twitch user profile.',
        code: 500,
      });
    }

    const profileData = (await profileResponse.json()) as TwitchUsersResponse;
    const twitchUser = profileData.data?.[0];

    if (!twitchUser) {
      return res.status(500).json({
        error: 'profile_fetch_failed',
        message: 'No Twitch user profile returned.',
        code: 500,
      });
    }

    const twitchId = twitchUser.id;
    const twitchLogin = twitchUser.login;

    // Check if this Twitch account is already linked to a TORN RING user
    const [existingLink] = await db.select()
      .from(twitchAccounts)
      .where(eq(twitchAccounts.twitchId, twitchId))
      .limit(1);

    if (existingLink) {
      // Twitch account already linked - log in the associated TORN RING user
      const [linkedUser] = await db.select()
        .from(users)
        .where(eq(users.id, existingLink.userId))
        .limit(1);

      if (!linkedUser || !linkedUser.isActive) {
        return res.status(401).json({
          error: 'unauthorized',
          message: 'Linked TORN RING account not found or inactive.',
          code: 401,
        });
      }

      // Update tokens
      const expiresAt = new Date(Date.now() + (expiresIn ? expiresIn * 1000 : 86400000));
      await db.update(twitchAccounts)
        .set({
          accessToken: encryptToString(accessToken),
          refreshToken: refreshToken ? encryptToString(refreshToken) : existingLink.refreshToken,
          expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(twitchAccounts.id, existingLink.id));

      const token = generateToken(linkedUser.id);
      return res.json({
        data: {
          message: 'Twitch account linked successfully.',
          user: {
            id: linkedUser.id,
            email: linkedUser.email,
            displayName: linkedUser.displayName,
            role: linkedUser.role,
          },
          token,
          twitchLogin,
        },
      });
    }

    // Twitch account not yet linked
    // Check if user is already authenticated via JWT (linking flow)
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const payload = verifyToken(token);
      if (payload) {
        const [authUser] = await db.select()
          .from(users)
          .where(eq(users.id, payload.userId))
          .limit(1);

        if (!authUser || !authUser.isActive) {
          return res.status(401).json({
            error: 'unauthorized',
            message: 'Authenticated user not found or inactive.',
            code: 401,
          });
        }

        // Link Twitch account to existing user
        const expiresAt = new Date(Date.now() + (expiresIn ? expiresIn * 1000 : 86400000));
        await db.insert(twitchAccounts).values({
          userId: authUser.id,
          twitchId,
          twitchLogin,
          accessToken: encryptToString(accessToken),
          refreshToken: refreshToken ? encryptToString(refreshToken) : '',
          expiresAt,
        });

        return res.json({
          data: {
            message: 'Twitch account linked to your TORN RING account.',
            user: {
              id: authUser.id,
              email: authUser.email,
              displayName: authUser.displayName,
              role: authUser.role,
            },
            twitchLogin,
          },
        });
      }
    }

    // Not authenticated and Twitch not linked - cannot create account from Twitch alone
    // Return info about what to do
    return res.status(409).json({
      error: 'account_linking_required',
      message: 'This Twitch account is not linked to any TORN RING account. Log in with your TORN RING credentials first, then link your Twitch account.',
      code: 409,
      twitchLogin,
      twitchId,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: 'internal_error',
      message: err.message || 'Twitch OAuth callback failed.',
      code: 500,
    });
  }
});

// ============================================================
// CATEGORIES
// ============================================================

app.get('/api/v1/categories', async (_req, res) => {
  try {
    const all = await db.select().from(categories).orderBy(categories.sortOrder);
    res.json({ data: all, meta: { page: 1, limit: 50, total: all.length, totalPages: 1 } });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.post('/api/v1/admin/categories', authenticate, requireAdmin, async (req, res) => {
  try {
    const data = categorySchema.parse(req.body);
    const [newCat] = await db.insert(categories).values(data).returning();
    res.json({ data: newCat });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// CONTENT
// ============================================================

app.get('/api/v1/content', async (req, res) => {
  try {
    const { category, page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 20;
    const offset = (pageNum - 1) * limitNum;

    const conditions = [eq(contentItems.status, 'published')];
    if (category) {
      // Resolve category slug to UUID
      const [cat] = await db.select()
        .from(categories)
        .where(eq(categories.slug, category as string))
        .limit(1);
      if (cat) {
        conditions.push(eq(contentItems.categoryId, cat.id));
      } else {
        // Category slug not found — return empty results
        res.json({ data: [], meta: { page: pageNum, limit: limitNum, total: 0, totalPages: 0 } });
        return;
      }
    }

    const [items, totalResult] = await Promise.all([
      db.select()
        .from(contentItems)
        .where(and(...conditions))
        .orderBy(desc(contentItems.publishedAt))
        .limit(limitNum)
        .offset(offset),
      db.select({ count: sql`count(*)` }).from(contentItems).where(and(...conditions)),
    ]);

    const total = Number((totalResult[0] as any).count);
    res.json({
      data: items,
      meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/content/:slug', async (req, res) => {
  try {
    const [item] = await db.select()
      .from(contentItems)
      .leftJoin(categories, eq(contentItems.categoryId, categories.id))
      .leftJoin(users, eq(contentItems.authorId, users.id))
      .where(and(eq(contentItems.slug, req.params.slug), eq(contentItems.status, 'published')))
      .limit(1);
    if (item) {
      const { content_items: content, categories: cat, users: usr } = item;
      return res.json({
        data: {
          title: content.title,
          slug: content.slug,
          excerpt: content.excerpt,
          body: content.body,
          imageUrl: content.imageUrl,
          publishedAt: content.publishedAt,
          author: usr ? usr.displayName : 'TORN RING Staff',
          category: cat ? cat.name : 'Gaming',
          sourceName: content.sourceName,
          sourceUrl: content.sourceUrl,
        },
      });
    }

    // Fallback: search scraped articles by slug, id, or normalized title
    const scraped = findArticleBySlug(req.params.slug);
    if (scraped) {
      return res.json({
        data: {
          id: scraped.id,
          title: decodeHTMLEntities(scraped.title || 'Untitled'),
          slug: scraped.slug || slugify(scraped.title || ''),
          excerpt: decodeHTMLEntities(scraped.excerpt || scraped.body?.slice(0, 200) || ''),
          body: decodeHTMLEntities(scraped.body || scraped.excerpt || ''),
          imageUrl: ensureImageUrl(scraped),
          publishedAt: scraped.publishedAt || new Date().toISOString(),
          author: 'IGN India Staff',
          category: scraped.category || 'Gaming',
          sourceName: 'IGN India',
          sourceUrl: scraped.url || null,
        },
      });
    }

    return res.status(404).json({ error: 'not_found', message: 'Content not found', code: 404 });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.post('/api/v1/admin/content', authenticate, requireAdmin, async (req, res) => {
  try {
    const data = contentSchema.parse(req.body);
    const [newItem] = await db.insert(contentItems).values({
      ...data,
      authorId: (req as any).userId,
      publishedAt: data.status === 'published' ? new Date() : null,
    }).returning();
    res.json({ data: newItem });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.put('/api/v1/admin/content/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const data = contentSchema.partial().parse(req.body);
    const [updated] = await db.update(contentItems)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(contentItems.id, req.params.id))
      .returning();
    if (!updated) {
      return res.status(404).json({ error: 'not_found', message: 'Content not found', code: 404 });
    }
    res.json({ data: updated });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.delete('/api/v1/admin/content/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const [deleted] = await db.delete(contentItems)
      .where(eq(contentItems.id, req.params.id))
      .returning();
    if (!deleted) {
      return res.status(404).json({ error: 'not_found', message: 'Content not found', code: 404 });
    }
    res.json({ data: { message: 'Content deleted' } });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// VIDEOS
// ============================================================

app.get('/api/v1/videos', async (_req, res) => {
  try {
    const all = await db.select().from(videos).orderBy(desc(videos.createdAt));
    res.json({ data: all, meta: { page: 1, limit: 20, total: all.length, totalPages: 1 } });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// GAMES (TORN RING Gaming Database)
// ============================================================

app.get('/api/v1/games', async (req, res) => {
  try {
    const { search, page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 20;
    const offset = (pageNum - 1) * limitNum;

    let query = '';
    if (search && typeof search === 'string') {
      query = search;
    }

    try {
      const igdbGames = await fetchGamesFromIGDB(query, limitNum, offset);
      res.json({
        data: igdbGames.map((g: IGDBGame) => normalizeIGDBGame(g)),
        meta: { page: pageNum, limit: limitNum, total: igdbGames.length, totalPages: 1 },
      });
    } catch (err: any) {
      // Fallback to local database if IGDB is unavailable
      const conditions: SQL<unknown>[] = [eq(contentItems.type, 'article')];
      if (search && typeof search === 'string') {
        conditions.push(or(ilike(contentItems.title, `%${search}%`), ilike(contentItems.excerpt, `%${search}%`)) as SQL<unknown>);
      }
      const items = await db.select()
        .from(contentItems)
        .where(and(...conditions))
        .orderBy(desc(contentItems.publishedAt))
        .limit(limitNum)
        .offset(offset);
      res.json({
        data: items.map((item: any) => ({
          title: item.title,
          slug: item.slug,
          excerpt: item.excerpt,
          coverImageUrl: item.coverImageUrl,
          releaseDate: item.publishedAt,
          rating: item.readingTimeMin ? Math.min(item.readingTimeMin * 10, 100) : undefined,
        })),
        meta: { page: pageNum, limit: limitNum, total: items.length, totalPages: 1 },
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// IGDB section endpoints (must come before /:slug route)
app.get('/api/v1/games/popular', async (req, res) => {
  try {
    const results = await fetchGamesFiltered('where total_rating_count > 20', 'sort total_rating desc;', 10);
    res.json({ data: results.map((g: IGDBGame) => normalizeIGDBGame(g)) });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/games/upcoming', async (req, res) => {
  try {
    const now = Math.floor(Date.now() / 1000);
    const results = await fetchGamesFiltered(`where first_release_date > ${now}`, 'sort first_release_date asc;', 10);
    res.json({ data: results.map((g: IGDBGame) => normalizeIGDBGame(g)) });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/games/top-rated', async (req, res) => {
  try {
    const results = await fetchGamesFiltered('where total_rating_count > 20', 'sort rating desc;', 10);
    res.json({ data: results.map((g: IGDBGame) => normalizeIGDBGame(g)) });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/games/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'invalid_request', message: 'Missing search query.', code: 400 });
    }

    try {
      const results = await fetchGamesFromIGDB(q, 20);
      res.json({
        data: results.map((g: IGDBGame) => normalizeIGDBGame(g)),
        meta: { page: 1, limit: 20, total: results.length, totalPages: 1 },
      });
    } catch (igdbErr: any) {
      // Fallback to local content search if IGDB is unavailable
      const items = await db.select()
        .from(contentItems)
        .where(or(
          ilike(contentItems.title, `%${q}%`),
          ilike(contentItems.excerpt, `%${q}%`),
          ilike(contentItems.body, `%${q}%`),
        ))
        .orderBy(desc(contentItems.publishedAt))
        .limit(20);
      res.json({
        data: items.map((item: any) => ({
          title: item.title,
          slug: item.slug,
          excerpt: item.excerpt,
          coverImageUrl: item.coverImageUrl,
          releaseDate: item.publishedAt,
          rating: item.readingTimeMin ? Math.min(item.readingTimeMin * 10, 100) : undefined,
        })),
        meta: { page: 1, limit: 20, total: items.length, totalPages: 1 },
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/games/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    if (!slug || typeof slug !== 'string') {
      return res.status(400).json({ error: 'invalid_request', message: 'Missing slug parameter.', code: 400 });
    }

    // Try live IGDB v4 API first
    try {
      const game = await fetchGameFromIGDBBySlug(slug);
      if (game) {
        return res.json({ data: normalizeIGDBGame(game) });
      }
    } catch (igdbErr: any) {
      // IGDB unavailable, fall through to scraped fallback
    }

    // Fallback: search scraped games by slug
    const scraped = scrapedGames.find((g) => g.slug === slug || slugify(g.title || '') === slug);
    if (scraped) {
      return res.json({
        data: {
          id: scraped.id || slug,
          title: scraped.title || 'Untitled Game',
          slug: scraped.slug || slugify(scraped.title || ''),
          excerpt: scraped.excerpt || '',
          body: scraped.body || scraped.excerpt || '',
          imageUrl: scraped.imageUrl || scraped.coverImageUrl || '/igdb-images/igdb_01.jpg',
          publishedAt: scraped.publishedAt || null,
          author: 'IGN India Staff',
          category: scraped.category || 'Gaming',
          sourceName: 'IGN India',
          sourceUrl: scraped.url || null,
          score: scraped.rating || 80,
          coverImageUrl: scraped.coverImageUrl || scraped.imageUrl || '/igdb-images/igdb_01.jpg',
          screenshots: scraped.screenshots || [],
          genres: scraped.genres || [],
          platforms: scraped.platforms || [],
          first_release_date: scraped.first_release_date,
          total_rating: scraped.rating,
          aggregated_rating: scraped.aggregated_rating,
          video_id: scraped.videoId,
        },
      });
    }

    // Fallback to local content items
    const [item] = await db.select()
      .from(contentItems)
      .where(eq(contentItems.slug, slug))
      .limit(1);

    if (!item) {
      return res.status(404).json({ error: 'not_found', message: 'Game not found.', code: 404 });
    }

    res.json({
      data: {
        title: item.title,
        slug: item.slug,
        excerpt: item.excerpt,
        body: item.body,
        imageUrl: item.coverImageUrl || ensureImageUrl(item),
        publishedAt: item.publishedAt,
        author: 'TORN RING Staff',
        category: 'Gaming',
        sourceName: 'IGN India',
        sourceUrl: null,
        score: item.readingTimeMin ? Math.min(item.readingTimeMin * 10, 100) : 80,
        coverImageUrl: item.coverImageUrl || ensureImageUrl(item),
        screenshots: [],
        genres: [],
        platforms: [],
        first_release_date: item.publishedAt,
        total_rating: item.readingTimeMin ? Math.min(item.readingTimeMin * 10, 100) : undefined,
        aggregated_rating: item.readingTimeMin ? Math.min(item.readingTimeMin * 10, 100) : undefined,
        video_id: null,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// SEARCH
// ============================================================

app.get('/api/v1/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.json({ data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0, query: '' } });
    }
    const query = String(q);
    const results = await db.select()
      .from(contentItems)
      .where(
        and(
          eq(contentItems.status, 'published'),
          or(ilike(contentItems.title, `%${query}%`), ilike(contentItems.excerpt, `%${query}%`))
        )
      );
    res.json({
      data: results,
      meta: { page: 1, limit: 20, total: results.length, totalPages: 1, query },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// HOMEPAGE AGGREGATION
// ============================================================
app.get('/api/v1/homepage', async (req, res) => {
  try {
    // Build scraped article list with decoded entities and valid fields
    const scrapedItems = scrapedArticles.map((a, idx) => ({
      id: a.id || `scraped-${idx}`,
      slug: a.slug || slugify(a.title || `article-${idx}`),
      title: decodeHTMLEntities(a.title || 'Untitled'),
      excerpt: decodeHTMLEntities(a.excerpt || a.body?.slice(0, 200) || ''),
      body: decodeHTMLEntities(a.body || a.excerpt || ''),
      category: a.category || 'Gaming',
      imageUrl: ensureImageUrl(a),
      publishedAt: a.publishedAt || new Date().toISOString(),
      author: 'IGN India Staff',
      sourceName: 'IGN India',
      sourceUrl: a.url || null,
      type: 'article',
      featured: a.featured || false,
    }));

    // Fetch from database too (for any newly ingested content)
    let dbItems: any[] = [];
    let videos: any[] = [];
    try {
      const [contentResult, videoResult] = await Promise.all([
        db.select()
          .from(contentItems)
          .leftJoin(categories, eq(contentItems.categoryId, categories.id))
          .leftJoin(users, eq(contentItems.authorId, users.id))
          .where(eq(contentItems.status, 'published'))
          .orderBy(desc(contentItems.publishedAt))
          .limit(50),
        db.select()
          .from(videos)
          .where(eq(videos.status, 'published'))
          .orderBy(desc(videos.publishedAt))
          .limit(20),
      ]);
      dbItems = contentResult.map((row: any) => {
        const { content_items: c, categories: cat, users: usr } = row;
        return {
          id: c.id,
          slug: c.slug,
          title: c.title,
          excerpt: c.excerpt,
          body: c.body,
          category: cat?.name || 'Gaming',
          imageUrl: c.imageUrl || `/scraped-images/img_${(Math.floor(Math.random() * 50) + 1)}.jpg`,
          publishedAt: c.publishedAt || new Date().toISOString(),
          author: usr?.displayName || 'TORN RING Staff',
          sourceName: c.sourceName || 'IGN India',
          sourceUrl: c.sourceUrl,
          type: c.type || 'article',
          featured: c.featured || false,
        };
      });
      videos = videoResult.map((v: any) => {
        const videoId = v.posterImageUrl?.match(/vi\/([a-zA-Z0-9_-]{11})/)?.[1] || '';
        return {
          id: v.id,
          videoId,
          title: v.title,
          description: v.description,
          durationSec: v.durationSec,
          posterImageUrl: v.posterImageUrl || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          publishedAt: v.publishedAt,
        };
      });
    } catch (dbErr) {
      console.warn('DB fetch failed, using scraped data only:', dbErr.message);
    }

    // Combine scraped + DB items, deduplicate by slug
    const allItemsMap = new Map<string, any>();
    [...dbItems, ...scrapedItems].forEach((item) => {
      if (!allItemsMap.has(item.slug)) {
        allItemsMap.set(item.slug, item);
      }
    });
    const allItems = Array.from(allItemsMap.values());

    // Featured — top 5 hero stories with images
    const featured = allItems
      .filter((i) => i.imageUrl && i.publishedAt)
      .slice(0, 5)
      .map((i) => ({
        title: i.title,
        slug: i.slug,
        excerpt: i.excerpt,
        body: i.body,
        imageUrl: i.imageUrl,
        publishedAt: i.publishedAt,
        author: i.author,
        category: i.category,
        sourceName: i.sourceName,
        sourceUrl: i.sourceUrl,
        type: i.type,
      }));

    // Top stories — top 4 stories
    const topStories = allItems.slice(0, 4).map((i) => ({
      ...i,
      imageUrl: i.imageUrl || ensureImageUrl(i),
    }));

    // Latest news — at least 15 non-review items
    const latestNews = allItems
      .filter((i) => i.type !== 'review' && i.imageUrl && i.publishedAt)
      .slice(0, 20);

    // Reviews — with numeric scores
    const reviews = allItems
      .filter((i) => i.type === 'review')
      .slice(0, 4)
      .map((i) => ({
        ...i,
        score: i.readingTimeMin ? Math.min(i.readingTimeMin * 10, 100) : 85,
      }));

    // Trailers — from videos table + scraped data, ensure valid videoId
    let trailers = [...videos, ...scrapedItems.filter((s) => s.videoId || s.url?.includes('youtube'))]
      .filter((t) => t.videoId || t.posterImageUrl)
      .slice(0, 8)
      .map((t) => ({
        id: t.id,
        videoId: t.videoId || (t.posterImageUrl?.match(/vi\/([a-zA-Z0-9_-]{11})/)?.[1] || ''),
        title: t.title,
        description: t.description || t.excerpt,
        durationSec: t.durationSec,
        posterImageUrl: t.posterImageUrl || `https://i.ytimg.com/vi/${t.videoId || 'jmgHCc2FYUA'}/hqdefault.jpg`,
        publishedAt: t.publishedAt,
      }));

    // Fallback: add IGN YouTube trailers if none found
    if (trailers.length === 0) {
      const fallbackTrailers = [
        { id: 'fallback-1', videoId: 'jmgHCc2FYUA', title: 'Hollow Knight: Silksong - Sea of Sorrow | Plasmalax Boss Guide', posterImageUrl: 'https://i.ytimg.com/vi/jmgHCc2FYUA/hqdefault.jpg', durationSec: 405 },
        { id: 'fallback-2', videoId: 'dQw4w9WgXcQ', title: 'IGN Podcast #9 - GTA 6 Special Edition', posterImageUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', durationSec: 2100 },
        { id: 'fallback-3', videoId: 'M7lc8UVfVxE', title: 'GTA 6 - Official Trailer 1', posterImageUrl: 'https://i.ytimg.com/vi/M7lc8UVfVxE/hqdefault.jpg', durationSec: 153 },
      ];
      trailers = fallbackTrailers;
    }

    // Popular stories — top 5 most recent
    const popularStories = allItems.slice(0, 5);

    // Upcoming games from IGDB
    let upcomingGames: any[] = [];
    try {
      const igdbGames = await fetchGamesFiltered(
        'where cover != null & total_rating_count > 10',
        'sort total_rating_count desc;',
        5,
      );
      upcomingGames = igdbGames.map((g: IGDBGame) => ({
        title: g.name,
        slug: g.slug,
        excerpt: g.summary?.slice(0, 150),
        releaseDate: g.first_release_date
          ? new Date(g.first_release_date * 1000).toISOString()
          : null,
        rating: g.rating,
        aggregatedRating: g.aggregated_rating,
        coverImageUrl: g.cover?.image_id
          ? buildIGDBImageUrl(g.cover.image_id, 'cover')
          : undefined,
        screenshotImageUrls: g.screenshots?.map((s) =>
          buildIGDBImageUrl(s.image_id, 'screenshot'),
        ),
        genres: g.genres?.map((g) => g.name),
        platforms: g.platforms?.map((p) => p.name),
      }));
    } catch {
      // Fallback: use scraped games
      upcomingGames = scrapedGames.slice(0, 5).map((g) => ({
        title: g.title || 'Untitled Game',
        slug: slugify(g.title || 'game'),
        excerpt: '',
        releaseDate: null,
        rating: undefined,
        coverImageUrl: g.imageUrl || '/igdb-images/igdb_01.jpg',
        genres: [],
        platforms: [],
      }));
    }

    // Popular games from IGDB
    let popularGames: any[] = [];
    try {
      const igdbPopular = await fetchGamesFiltered(
        'where cover != null & total_rating_count > 20',
        'sort total_rating desc;',
        5,
      );
      popularGames = igdbPopular.map((g: IGDBGame) => ({
        title: g.name,
        slug: g.slug,
        excerpt: g.summary?.slice(0, 150),
        releaseDate: g.first_release_date
          ? new Date(g.first_release_date * 1000).toISOString()
          : null,
        rating: g.rating,
        coverImageUrl: g.cover?.image_id
          ? buildIGDBImageUrl(g.cover.image_id, 'cover')
          : undefined,
        genres: g.genres?.map((g) => g.name),
        platforms: g.platforms?.map((p) => p.name),
      }));
    } catch {
      popularGames = upcomingGames.slice(0, 5);
    }

    res.json({
      featured,
      topStories,
      latestNews,
      reviews,
      trailers,
      popularStories,
      popularGames,
      upcomingGames,
      meta: {
        contentCount: latestNews.length,
        reviewCount: reviews.length,
        videoCount: trailers.length,
        gameCount: upcomingGames.length,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// INGESTION (dev trigger for RSS + YouTube)
// ============================================================

app.post('/api/v1/ingest', async (_req, res) => {
  try {
    const [rssResult, ytResult] = await Promise.allSettled([
      fetchAndStoreRSSArticles(),
      fetchAndStoreYouTubeTrailers(),
    ]);
    res.json({
      rss: rssResult.status === 'fulfilled' ? rssResult.value : { error: String(rssResult.reason) },
      youtube: ytResult.status === 'fulfilled' ? ytResult.value : { error: String(ytResult.reason) },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'not_found', message: 'Route not found', code: 404 });
});

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.error || 'internal_error',
    message: err.message || 'An internal server error occurred',
    code: err.status || 500,
  });
});

app.listen(PORT, () => {
  console.log(`TORN RING API running on http://localhost:${PORT}`);
  console.log(`Health endpoint: http://localhost:${PORT}/api/v1/health`);
});
