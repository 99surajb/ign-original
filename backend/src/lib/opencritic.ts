/**
 * OpenCritic API client via RapidAPI.
 * Reads process.env.RAPIDAPI_KEY and process.env.OPENCRITIC_HOST.
 * Caches GET /game in memory for 6 hours.
 * Gracefully returns [] if key is missing or rate-limited.
 */

const OPENCRITIC_BASE = 'https://opencritic-api.p.rapidapi.com/game';

interface OpenCriticGame {
  id: number;
  name: string;
  slug?: string;
  score?: number;
  scoreScale?: number;
  tier?: string;
  firstReleaseDate?: string;
  genres?: string[];
  platforms?: string[];
  cover?: string;
}

const memoryCache = new Map<string, { data: OpenCriticGame[]; expiresAt: number }>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

async function fetchOpenCritic(path: string, params: Record<string, string> = {}): Promise<any> {
  const apiKey = process.env.RAPIDAPI_KEY;
  const host = process.env.OPENCRITIC_HOST || 'opencritic-api.p.rapidapi.com';
  if (!apiKey) return null;

  const url = new URL(path);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  try {
    const res = await fetch(url.toString(), {
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': host,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function searchOpenCriticGames(query: string, limit = 8): Promise<OpenCriticGame[]> {
  const cacheKey = `search:${query.toLowerCase()}:${limit}`;
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const data = await fetchOpenCritic(OPENCRITIC_BASE, { search: query, limit: String(limit) });
  if (!data) return [];

  const results: OpenCriticGame[] = (Array.isArray(data) ? data : data.results || [])
    .slice(0, limit)
    .map((g: any) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      score: g.score,
      scoreScale: g.scoreScale ?? 100,
      tier: g.tier,
      firstReleaseDate: g.firstReleaseDate,
      genres: g.genres || [],
      platforms: g.platforms || [],
      cover: g.cover,
    }));

  memoryCache.set(cacheKey, { data: results, expiresAt: Date.now() + CACHE_TTL_MS });
  return results;
}

export async function getOpenCriticGame(gameId: string | number): Promise<OpenCriticGame | null> {
  const cacheKey = `game:${gameId}`;
  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data[0] || null;
  }

  const data = await fetchOpenCritic(`${OPENCRITIC_BASE}/${gameId}`);
  if (!data) return null;

  const result: OpenCriticGame = {
    id: data.id,
    name: data.name,
    slug: data.slug,
    score: data.score,
    scoreScale: data.scoreScale ?? 100,
    tier: data.tier,
    firstReleaseDate: data.firstReleaseDate,
    genres: data.genres || [],
    platforms: data.platforms || [],
    cover: data.cover,
  };

  memoryCache.set(cacheKey, { data: [result], expiresAt: Date.now() + CACHE_TTL_MS });
  return result;
}
