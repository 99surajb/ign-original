const IGDB_BASE_URL = 'https://api.igdb.com/v4';
const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';

// Max 4 requests per second => 250 ms minimum interval between IGDB calls.
const RATE_LIMIT_INTERVAL_MS = 250;
let lastRequestTime = 0;
let rateLock = Promise.resolve();

export interface IGDBGame {
  id: number;
  name: string;
  slug: string;
  summary?: string;
  storyline?: string;
  first_release_date?: number;
  rating?: number;
  aggregated_rating?: number;
  cover?: { image_id: string };
  screenshots?: Array<{ image_id: string }>;
  videos?: Array<{ video_id: string }>;
  genres?: Array<{ name: string }>;
  platforms?: Array<{ name: string }>;
}

interface IGDBAccessToken {
  access_token: string;
  expires_in: number;
  token_type: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

// 30-minute in-memory cache alongside Postgres cache
const igdbMemoryCache = new Map<string, { data: any[]; expiresAt: number }>();
const IGDB_MEMORY_TTL_MS = 30 * 60 * 1000;

async function getTwitchAccessToken(): Promise<string | null> {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return null;
  }

  // Return cached token if still valid
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  try {
    const response = await fetch(TWITCH_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as IGDBAccessToken;
    cachedToken = {
      token: data.access_token,
      expiresAt: Date.now() + (data.expires_in * 1000) - 60000, // 1 minute buffer
    };

    return cachedToken.token;
  } catch {
    return null;
  }
}

// Serve IGDB calls through a throttle so we never exceed 4 req/sec.
async function rateLimited<T>(fn: () => Promise<T>): Promise<T> {
  const wait = () =>
    new Promise<void>((resolve) => setTimeout(resolve, RATE_LIMIT_INTERVAL_MS));

  rateLock = rateLock.then(async () => {
    const now = Date.now();
    const waitMs = Math.max(0, RATE_LIMIT_INTERVAL_MS - (now - lastRequestTime));
    if (waitMs > 0) {
      await wait();
    }
    lastRequestTime = Date.now();
  });

  await rateLock;
  return fn();
}

export function buildIGDBImageUrl(image_id: string, kind: 'cover' | 'screenshot' = 'cover'): string {
  const size = kind === 'cover' ? 't_cover_big' : 't_screenshot_big';
  return `https://images.igdb.com/igdb/image/upload/${size}/${image_id}.jpg`;
}

export function apicalypseEscape(query: string): string {
  return query.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

const IGDB_FIELDS =
  'fields name,slug,summary,storyline,first_release_date,rating,aggregated_rating,cover.image_id,screenshots.image_id,videos.video_id,genres.name,platforms.name;';

async function callIGDB(endpoint: string, body: string, ttlMinutes = 60): Promise<any[]> {
  const cacheKey = `${endpoint}:${body}`;

  // 0. Serve from in-memory cache if fresh
  const memCached = igdbMemoryCache.get(cacheKey);
  if (memCached && Date.now() < memCached.expiresAt) {
    return memCached.data;
  }

  const { pool } = await import('./db');

  // 1. Serve from PostgreSQL cache if a fresh row exists.
  try {
    const { rows } = await pool.query(
      `SELECT data FROM igdb_cache
       WHERE endpoint = $1 AND key = $2 AND expires_at > NOW()`,
      [endpoint, cacheKey]
    );
    if (rows.length > 0) {
      return rows[0].data;
    }
  } catch {
    // Cache miss on any DB error — fall through to live IGDB.
  }

  // 2. Live IGDB request (rate limited, with auto-refreshed Twitch token).
  const token = await getTwitchAccessToken();
  if (!token) {
    throw new Error('IGDB credentials not configured');
  }

  let data: any[] = [];
  await rateLimited(async () => {
    const response = await fetch(`${IGDB_BASE_URL}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Client-ID': process.env.TWITCH_CLIENT_ID || '',
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      body,
    });

    if (!response.ok) {
      return;
    }

    data = (await response.json()) as any[];
  });

  // 3. Write back to PostgreSQL cache
  try {
    await pool.query(
      `INSERT INTO igdb_cache (endpoint, key, data, expires_at)
       VALUES ($1, $2, $4, NOW() + ($3 * interval '1 minute'))
       ON CONFLICT (endpoint, key) DO UPDATE
         SET data = EXCLUDED.data,
             expires_at = EXCLUDED.expires_at`,
      [endpoint, cacheKey, ttlMinutes, JSON.stringify(data)]
    );
  } catch {
    // Cache write failure must not fail the request.
  }

  // 4. Write to in-memory cache
  igdbMemoryCache.set(cacheKey, { data, expiresAt: Date.now() + IGDB_MEMORY_TTL_MS });

  return data;
}

export async function fetchIGDBVideos(limit = 8): Promise<any[]> {
  const body = `fields video_id,name,game.name,game.slug; where video_id != null; limit ${limit};`;
  try {
    const results = await callIGDB('game_videos', body);
    return results.map((v: any) => ({
      id: `igdb-video-${v.video_id}`,
      videoId: v.video_id,
      title: v.name || v.game?.name || 'IGDB Game Trailer',
      posterImageUrl: `https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg`,
      publishedAt: new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function fetchPopularityPrimitives(limit = 10): Promise<any[]> {
  const body = `fields name,slug,summary,first_release_date,total_rating,aggregated_rating,cover.image_id,genres.name,platforms.name,parent_game; limit ${limit};`;
  try {
    const results = await callIGDB('popularity_primitives', body);
    return results.map((g: any) => ({
      id: `igdb-${g.id}`,
      title: g.name,
      slug: g.slug,
      excerpt: g.summary ? g.summary.slice(0, 150) : '',
      releaseDate: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : null,
      rating: g.total_rating,
      aggregatedRating: g.aggregated_rating,
      coverImageUrl: g.cover?.image_id ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg` : undefined,
      genres: g.genres?.map((gen: any) => gen.name),
      platforms: g.platforms?.map((p: any) => p.name),
      parentGame: g.parent_game,
    }));
  } catch {
    return [];
  }
}

export async function fetchGamesFromIGDB(
  query: string = '',
  limit: number = 20,
  offset: number = 0,
): Promise<IGDBGame[]> {
  const hasSearch = query.trim().length > 0;
  const clauses: string[] = [IGDB_FIELDS, `limit ${limit};`, `offset ${offset};`];
  if (hasSearch) {
    // IGDB v4 rejects `sort` together with `search`.
    clauses.unshift(`search "${apicalypseEscape(query)}";`);
  } else {
    clauses.push('sort first_release_date desc;');
  }

  return callIGDB('games', clauses.join(' '));
}

export async function fetchGameFromIGDBBySlug(slug: string): Promise<IGDBGame | null> {
  const body = `${IGDB_FIELDS} where slug = "${slug}"; limit 1;`;
  const results = await callIGDB('games', body);
  return results[0] || null;
}

export async function fetchGamesFiltered(
  filter: string = '',
  sort: string = 'sort first_release_date desc;',
  limit: number = 20,
  offset: number = 0,
): Promise<IGDBGame[]> {
  const clauses: string[] = [IGDB_FIELDS, `limit ${limit};`, `offset ${offset};`];
  if (filter.trim().length > 0) {
    clauses.unshift(`${filter};`);
  }
  clauses.push(sort);
  return callIGDB('games', clauses.join(' '));
}

export async function searchGamesFromIGDB(
  query: string,
  limit: number = 20,
): Promise<IGDBGame[]> {
  return fetchGamesFromIGDB(query, limit);
}

export function normalizeIGDBGame(game: IGDBGame): {
  title: string;
  slug: string;
  excerpt?: string;
  releaseDate?: Date;
  rating?: number;
  aggregatedRating?: number;
  coverImageUrl?: string;
  screenshotImageUrls?: string[];
  genres?: string[];
  platforms?: string[];
} {
  return {
    title: game.name,
    slug: game.slug,
    excerpt: game.summary?.slice(0, 200),
    releaseDate: game.first_release_date
      ? new Date(game.first_release_date * 1000)
      : undefined,
    rating: game.rating,
    aggregatedRating: game.aggregated_rating,
    coverImageUrl: game.cover?.image_id
      ? buildIGDBImageUrl(game.cover.image_id, 'cover')
      : undefined,
    screenshotImageUrls: game.screenshots?.map((s) =>
      buildIGDBImageUrl(s.image_id, 'screenshot'),
    ),
    genres: game.genres?.map((g) => g.name),
    platforms: game.platforms?.map((p) => p.name),
  };
}
