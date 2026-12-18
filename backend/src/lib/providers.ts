// ============================================================================
// backend/src/lib/providers.ts — Unified multi-provider real-time data engine
// TTL caching (15–30 min) + HTTP 429 Retry-After backoff
// ============================================================================

import dotenv from 'dotenv';
dotenv.config();

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

export interface ProviderGame {
  id: string;
  slug: string;
  title: string;
  description?: string;
  coverImageUrl?: string;
  screenshotImageUrls?: string[];
  releaseDate?: string | null;
  rating?: number | null;
  aggregatedRating?: number | null;
  genres?: string[];
  platforms?: string[];
  videoId?: string | null;
  source: 'igdb' | 'rawg' | 'giantbomb' | 'opencritic' | 'cheapshark';
  externalId?: string;
  storeUrl?: string;
  price?: number | null;
  discount?: number | null;
}

export interface ProviderMovie {
  id: string;
  slug: string;
  title: string;
  overview?: string;
  posterUrl?: string;
  backdropUrl?: string;
  releaseDate?: string | null;
  voteAverage?: number | null;
  voteCount?: number | null;
  genres?: string[];
  runtime?: number | null;
  source: 'tmdb' | 'omdb' | 'tvmaze';
  externalId?: string;
}

export interface ProviderTVShow {
  id: string;
  slug: string;
  name: string;
  overview?: string;
  posterUrl?: string;
  firstAirDate?: string | null;
  voteAverage?: number | null;
  genres?: string[];
  source: 'tmdb' | 'tvmaze';
  externalId?: string;
}

export interface ProviderAnime {
  id: string;
  slug: string;
  title: string;
  description?: string;
  posterUrl?: string;
  coverUrl?: string;
  releaseDate?: string | null;
  score?: number | null;
  popularity?: number | null;
  genres?: string[];
  source: 'anilist' | 'jikan' | 'mangadex';
  externalId?: string;
}

export interface ProviderEsportsMatch {
  id: string;
  slug: string;
  league: string;
  team1: string;
  team2: string;
  score1?: number | null;
  score2?: number | null;
  status: 'running' | 'upcoming' | 'completed';
  startTime?: string | null;
  game: string;
  source: 'pandascore';
  externalId?: string;
}

export interface ProviderDeal {
  id: string;
  title: string;
  description?: string;
  thumbnail?: string;
  price: number;
  originalPrice: number;
  discount: number;
  store: string;
  url: string;
  source: 'cheapshark';
  externalId?: string;
}

/* ------------------------------------------------------------------ */
/*  TTL Cache                                                         */
/* ------------------------------------------------------------------ */

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

const cache = new Map<string, CacheEntry<any>>();

const TTL_MS = {
  SHORT: 15 * 60 * 1000,   // 15 minutes
  MEDIUM: 30 * 60 * 1000,  // 30 minutes
};

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (entry && Date.now() < entry.expiry) return entry.data;
  cache.delete(key);
  return null;
}

function setCached<T>(key: string, data: T, ttlMs: number) {
  cache.set(key, { data, expiry: Date.now() + ttlMs });
}

/* ------------------------------------------------------------------ */
/*  Fetch with 429 backoff                                            */
/* ------------------------------------------------------------------ */

async function fetchWithBackoff(
  url: string,
  opts: RequestInit = {},
  maxRetries = 3,
): Promise<Response> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const res = await fetch(url, opts);
    if (res.status !== 429) return res;
    const retryAfter = res.headers.get('Retry-After');
    const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : Math.pow(2, attempt) * 1000;
    await new Promise((r) => setTimeout(r, delay));
  }
  const res = await fetch(url, opts);
  return res;
}

/* ------------------------------------------------------------------ */
/*  IGDB v4                                                           */
/* ------------------------------------------------------------------ */

const IGDB_CLIENT_ID = process.env.IGDB_CLIENT_ID || '';
const IGDB_CLIENT_SECRET = process.env.IGDB_CLIENT_SECRET || '';
let igdbToken: string | null = null;
let igdbTokenExpiry = 0;

async function getIGDBToken(): Promise<string> {
  if (igdbToken && Date.now() < igdbTokenExpiry) return igdbToken;
  const res = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: IGDB_CLIENT_ID,
      client_secret: IGDB_CLIENT_SECRET,
      grant_type: 'client_credentials',
    }),
  });
  const data = await res.json();
  igdbToken = data.access_token;
  igdbTokenExpiry = Date.now() + (data.expires_in || 3600) * 1000 - 60000;
  return igdbToken;
}

async function igdbQuery(apicalypse: string): Promise<any[]> {
  const token = await getIGDBToken();
  const res = await fetchWithBackoff('https://api.igdb.com/v4/games', {
    method: 'POST',
    headers: {
      'Client-ID': IGDB_CLIENT_ID,
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: apicalypse,
  });
  if (!res.ok) return [];
  return res.json();
}

export async function fetchIGDBGames({
  search = '',
  limit = 20,
  offset = 0,
}: { search?: string; limit?: number; offset?: number } = []): Promise<ProviderGame[]> {
  const cacheKey = `igdb:games:${search}:${limit}:${offset}`;
  const cached = getCached<ProviderGame[]>(cacheKey);
  if (cached) return cached;

  let query = `fields name,slug,summary,cover.image_id,first_release_date,total_rating,aggregated_rating,genres.name,platforms.name,videos.video_id; limit ${limit}; offset ${offset};`;
  if (search) {
    query = `search "${search}"; fields name,slug,summary,cover.image_id,first_release_date,total_rating,aggregated_rating,genres.name,platforms.name,videos.video_id; limit ${limit}; offset ${offset};`;
  }

  const results = await igdbQuery(query);
  const games: ProviderGame[] = results.map((g: any) => ({
    id: `igdb-${g.id}`,
    slug: g.slug || slugify(g.name || ''),
    title: g.name || 'Untitled Game',
    description: g.summary || '',
    coverImageUrl: g.cover?.image_id
      ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg`
      : undefined,
    screenshotImageUrls: g.screenshots?.map((s: any) =>
      `https://images.igdb.com/igdb/image/upload/t_screenshot_big/${s.image_id}.jpg`,
    ) || [],
    releaseDate: g.first_release_date
      ? new Date(g.first_release_date * 1000).toISOString()
      : null,
    rating: g.total_rating ?? null,
    aggregatedRating: g.aggregated_rating ?? null,
    genres: g.genres?.map((gen: any) => gen.name) || [],
    platforms: g.platforms?.map((p: any) => p.name) || [],
    videoId: g.videos?.[0]?.video_id ?? null,
    source: 'igdb',
    externalId: String(g.id),
  }));

  setCached(cacheKey, games, TTL_MS.MEDIUM);
  return games;
}

/* ------------------------------------------------------------------ */
/*  RAWG                                                              */
/* ------------------------------------------------------------------ */

const RAWG_API_KEY = process.env.RAWG_API_KEY || '';
const RAWG_BASE_URL = process.env.RAWG_BASE_URL || 'https://api.rawg.io/api';

export async function fetchRAWGGames({
  search = '',
  page = 1,
  pageSize = 20,
}: { search?: string; page?: number; pageSize?: number } = []): Promise<ProviderGame[]> {
  const cacheKey = `rawg:games:${search}:${page}:${pageSize}`;
  const cached = getCached<ProviderGame[]>(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    key: RAWG_API_KEY,
    page: String(page),
    page_size: String(pageSize),
  });
  if (search) {
    params.set('search', search);
  } else {
    params.set('dates', '2025-01-01,2026-12-31');
    params.set('ordering', '-added');
  }

  const res = await fetchWithBackoff(`${RAWG_BASE_URL}/games?${params}`);
  if (!res.ok) return [];
  const data = await res.json();

  const games: ProviderGame[] = (data.results || []).map((g: any) => ({
    id: `rawg-${g.id}`,
    slug: g.slug || slugify(g.name || ''),
    title: g.name || 'Untitled Game',
    description: g.description_raw || '',
    coverImageUrl: g.background_image || undefined,
    releaseDate: g.released || null,
    rating: g.rating ?? null,
    genres: g.genres?.map((gen: any) => gen.name) || [],
    platforms: g.platforms?.map((p: any) => p.platform.name) || [],
    source: 'rawg',
    externalId: String(g.id),
    storeUrl: `https://rawg.io/games/${g.slug}`,
  }));

  setCached(cacheKey, games, TTL_MS.MEDIUM);
  return games;
}

/* ------------------------------------------------------------------ */
/*  Giant Bomb                                                        */
/* ------------------------------------------------------------------ */

const GIANTBOMB_API_KEY = process.env.GIANTBOMB_API_KEY || '';
const GIANTBOMB_BASE_URL = process.env.GIANTBOMB_BASE_URL || 'https://www.giantbomb.com/api';
const GIANTBOMB_USER_AGENT = process.env.GIANTBOMB_USER_AGENT || 'TornRingBackend/1.0';

export async function fetchGiantBombGames({
  search = '',
  limit = 20,
  offset = 0,
}: { search?: string; limit?: number; offset?: number } = []): Promise<ProviderGame[]> {
  const cacheKey = `giantbomb:games:${search}:${limit}:${offset}`;
  const cached = getCached<ProviderGame[]>(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    api_key: GIANTBOMB_API_KEY,
    format: 'json',
    limit: String(limit),
    offset: String(offset),
  });
  if (search) params.set('query', search);

  const res = await fetchWithBackoff(`${GIANTBOMB_BASE_URL}/games/?${params}`, {
    headers: { 'User-Agent': GIANTBOMB_USER_AGENT },
  });
  if (!res.ok) return [];
  const data = await res.json();

  const games: ProviderGame[] = (data.results || []).map((g: any) => ({
    id: `gb-${g.id}`,
    slug: g.slug || slugify(g.name || ''),
    title: g.name || 'Untitled Game',
    description: g.deck || '',
    coverImageUrl: g.image?.super_url || g.image?.thumb_url || undefined,
    releaseDate: g.original_release_date || null,
    source: 'giantbomb',
    externalId: String(g.id),
    storeUrl: g.site_detail_url || undefined,
  }));

  setCached(cacheKey, games, TTL_MS.MEDIUM);
  return games;
}

/* ------------------------------------------------------------------ */
/*  OpenCritic                                                        */
/* ------------------------------------------------------------------ */

const OPENCRITIC_API_KEY = process.env.OPENCRITIC_API_KEY || '';
const OPENCRITIC_HOST = process.env.OPENCRITIC_HOST || 'opencritic-api.p.rapidapi.com';

export async function fetchOpenCriticScores(gameTitle: string): Promise<{ rating: number | null; reviewCount: number } | null> {
  const cacheKey = `opencritic:${gameTitle}`;
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetchWithBackoff(
      `https://${OPENCRITIC_HOST}/game/search?criteria=${encodeURIComponent(gameTitle)}`,
      {
        headers: {
          'x-rapidapi-key': OPENCRITIC_API_KEY,
          'x-rapidapi-host': OPENCRITIC_HOST,
        },
      },
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.length === 0) return null;
    const game = data[0];
    const result = {
      rating: game.rating ?? null,
      reviewCount: game.reviewCount ?? 0,
    };
    setCached(cacheKey, result, TTL_MS.MEDIUM);
    return result;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  CheapShark                                                        */
/* ------------------------------------------------------------------ */

const CHEAPSHARK_BASE_URL = process.env.CHEAPSHARK_BASE_URL || 'https://www.cheapshark.com/api/1.0';

export async function fetchCheapSharkDeals({
  search = '',
  pageSize = 20,
  pageNumber = 0,
}: { search?: string; pageSize?: number; pageNumber?: number } = []): Promise<ProviderDeal[]> {
  const cacheKey = `cheapshark:deals:${search}:${pageSize}:${pageNumber}`;
  const cached = getCached<ProviderDeal[]>(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    pageSize: String(pageSize),
    pageNumber: String(pageNumber),
    sortBy: 'Savings',
    sortOrder: 'DESC',
  });
  if (search) params.set('title', search);

  const res = await fetchWithBackoff(`${CHEAPSHARK_BASE_URL}/deals?${params}`);
  if (!res.ok) return [];
  const data = await res.json();

  const deals: ProviderDeal[] = data.map((d: any) => ({
    id: `cs-${d.dealID}`,
    title: d.title || 'Untitled',
    description: '',
    thumbnail: d.thumb,
    price: d.salePrice,
    originalPrice: d.normalPrice,
    discount: Math.round(((d.normalPrice - d.salePrice) / d.normalPrice) * 100) || 0,
    store: d.storeName || 'Unknown Store',
    url: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
    source: 'cheapshark',
    externalId: d.dealID,
  }));

  setCached(cacheKey, deals, TTL_MS.SHORT);
  return deals;
}

/* ------------------------------------------------------------------ */
/*  TMDB                                                              */
/* ------------------------------------------------------------------ */

const TMDB_READ_ACCESS_TOKEN = process.env.TMDB_READ_ACCESS_TOKEN || '';
const TMDB_API_KEY = process.env.TMDB_API_KEY || '';
const TMDB_BASE_URL = process.env.TMDB_BASE_URL || 'https://api.tmdb.org/3';

async function tmdbRequest(path: string, params: Record<string, string> = {}): Promise<any> {
  const cacheKey = `tmdb:${path}:${JSON.stringify(params)}`;
  const cached = getCached<any>(cacheKey);
  if (cached) return cached;

  const searchParams = new URLSearchParams(params);
  const res = await fetchWithBackoff(`${TMDB_BASE_URL}${path}?api_key=${TMDB_API_KEY}&${searchParams}`, {
    headers: {
      Authorization: `Bearer ${TMDB_READ_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) return null;
  const data = await res.json();
  setCached(cacheKey, data, TTL_MS.MEDIUM);
  return data;
}

export async function fetchTMMoviesTrending(): Promise<ProviderMovie[]> {
  const data = await tmdbRequest('/trending/movie/week');
  if (!data?.results) return [];
  return data.results.map((m: any) => ({
    id: `tmdb-${m.id}`,
    slug: slugify(m.title || ''),
    title: m.title || '',
    overview: m.overview || '',
    posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : undefined,
    backdropUrl: m.backdrop_path ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}` : undefined,
    releaseDate: m.release_date || null,
    voteAverage: m.vote_average ?? null,
    voteCount: m.vote_count ?? null,
    genres: [], // would need /genre/movie/list
    source: 'tmdb',
    externalId: String(m.id),
  }));
}

export async function fetchTMMoviesDiscover(params: Record<string, string> = {}): Promise<ProviderMovie[]> {
  const data = await tmdbRequest('/discover/movie', params);
  if (!data?.results) return [];
  return data.results.map((m: any) => ({
    id: `tmdb-${m.id}`,
    slug: slugify(m.title || ''),
    title: m.title || '',
    overview: m.overview || '',
    posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : undefined,
    backdropUrl: m.backdrop_path ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}` : undefined,
    releaseDate: m.release_date || null,
    voteAverage: m.vote_average ?? null,
    voteCount: m.vote_count ?? null,
    genres: [],
    source: 'tmdb',
    externalId: String(m.id),
  }));
}

export async function fetchTMTVTrending(): Promise<ProviderTVShow[]> {
  const data = await tmdbRequest('/trending/tv/week');
  if (!data?.results) return [];
  return data.results.map((s: any) => ({
    id: `tmdb-${s.id}`,
    slug: slugify(s.name || ''),
    name: s.name || '',
    overview: s.overview || '',
    posterUrl: s.poster_path ? `https://image.tmdb.org/t/p/w500${s.poster_path}` : undefined,
    firstAirDate: s.first_air_date || null,
    voteAverage: s.vote_average ?? null,
    genres: [],
    source: 'tmdb',
    externalId: String(s.id),
  }));
}

/* ------------------------------------------------------------------ */
/*  TVmaze                                                            */
/* ------------------------------------------------------------------ */

const TVMAZE_BASE_URL = process.env.TVMAZE_BASE_URL || 'https://api.tvmaze.com';
const TVMAZE_API_KEY = process.env.TVMAZE_API_KEY || '';

export async function fetchTVMazeSchedule(): Promise<ProviderTVShow[]> {
  const cacheKey = 'tvmaze:schedule';
  const cached = getCached<ProviderTVShow[]>(cacheKey);
  if (cached) return cached;

  const res = await fetchWithBackoff(`${TVMAZE_BASE_URL}/schedule`);
  if (!res.ok) return [];
  const data = await res.json();

  const shows: ProviderTVShow[] = data.map((s: any) => ({
    id: `tvmaze-${s.show.id}`,
    slug: slugify(s.show.name || ''),
    name: s.show.name || '',
    overview: s.show.summary ? s.show.summary.replace(/<[^>]*>/g, '') : '',
    posterUrl: s.show.image?.medium || undefined,
    firstAirDate: s.show.premiered || null,
    voteAverage: null,
    genres: s.show.genres || [],
    source: 'tvmaze',
    externalId: String(s.show.id),
  }));

  setCached(cacheKey, shows, TTL_MS.SHORT);
  return shows;
}

/* ------------------------------------------------------------------ */
/*  OMDb                                                              */
/* ------------------------------------------------------------------ */

const OMDB_API_KEY = process.env.OMDB_API_KEY || '';
const OMDB_BASE_URL = process.env.OMDB_BASE_URL || 'https://www.omdbapi.com/';

export async function fetchOMDbDetails(title: string): Promise<ProviderMovie | null> {
  const cacheKey = `omdb:${title}`;
  const cached = getCached<ProviderMovie>(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({ apikey: OMDB_API_KEY, t: title });
  const res = await fetchWithBackoff(`${OMDB_BASE_URL}?${params}`);
  if (!res.ok) return null;
  const data = await res.json();
  if (data.Response === 'False') return null;

  const result: ProviderMovie = {
    id: `omdb-${data.imdbID}`,
    slug: slugify(data.Title || ''),
    title: data.Title || '',
    overview: data.Plot || '',
    posterUrl: data.Poster && data.Poster !== 'N/A' ? data.Poster : undefined,
    releaseDate: data.Released || null,
    voteAverage: data.imdbRating ? parseFloat(data.imdbRating) : null,
    genres: data.Genre ? data.Genre.split(', ').map((g: string) => g.trim()) : [],
    runtime: data.Runtime ? parseInt(data.Runtime, 10) : null,
    source: 'omdb',
    externalId: data.imdbID,
  };

  setCached(cacheKey, result, TTL_MS.MEDIUM);
  return result;
}

/* ------------------------------------------------------------------ */
/*  AniList GraphQL                                                   */
/* ------------------------------------------------------------------ */

const ANILIST_API_URL = process.env.ANILIST_API_URL || 'https://graphql.anilist.co';

const ANILIST_QUERY = `
  query ($perPage: Int, $page: Int, $search: String) {
    Page(perPage: $perPage, page: $page) {
      media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
        id
        title { romaji english native }
        description
        coverImage { large }
        bannerImage
        startDate { year month day }
        endDate { year month day }
        averageScore
        popularity
        genres
        studios { nodes { name } }
        externalLinks { site url }
      }
    }
  }
`;

export async function fetchAniListAnime({
  search = '',
  perPage = 20,
  page = 1,
}: { search?: string; perPage?: number; page?: number } = []): Promise<ProviderAnime[]> {
  const cacheKey = `anilist:anime:${search}:${perPage}:${page}`;
  const cached = getCached<ProviderAnime[]>(cacheKey);
  if (cached) return cached;

  const res = await fetchWithBackoff(ANILIST_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      query: ANILIST_QUERY,
      variables: { perPage, page, search: search || undefined },
    }),
  });
  if (!res.ok) return [];
  const data = await res.json();

  const anime: ProviderAnime[] = (data.data?.Page?.media || []).map((a: any) => {
    const title = a.title?.english || a.title?.romaji || a.title?.native || 'Untitled';
    return {
      id: `anilist-${a.id}`,
      slug: slugify(title),
      title,
      description: a.description ? a.description.replace(/<[^>]*>/g, '') : '',
      posterUrl: a.coverImage?.large || undefined,
      coverUrl: a.coverImage?.large || undefined,
      releaseDate: a.startDate
        ? `${a.startDate.year}-${String(a.startDate.month || 1).padStart(2, '0')}-${String(a.startDate.day || 1).padStart(2, '0')}`
        : null,
      score: a.averageScore ?? null,
      popularity: a.popularity ?? null,
      genres: a.genres || [],
      source: 'anilist',
      externalId: String(a.id),
    };
  });

  setCached(cacheKey, anime, TTL_MS.MEDIUM);
  return anime;
}

/* ------------------------------------------------------------------ */
/*  Jikan-Edge                                                        */
/* ------------------------------------------------------------------ */

const JIKAN_EDGE_BASE_URL = process.env.JIKAN_EDGE_BASE_URL || 'https://jikan.lucashdo.com/v1';

export async function fetchJikanTopAnime({
  limit = 20,
  page = 1,
}: { limit?: number; page?: number } = []): Promise<ProviderAnime[]> {
  const cacheKey = `jikan:top:${limit}:${page}`;
  const cached = getCached<ProviderAnime[]>(cacheKey);
  if (cached) return cached;

  // No ?limit= on general routes per spec
  const res = await fetchWithBackoff(`${JIKAN_EDGE_BASE_URL}/top/anime/${page}`);
  if (!res.ok) return [];
  const data = await res.json();

  const anime: ProviderAnime[] = (data.data || []).map((a: any) => {
    return {
      id: `jikan-${a.mal_id}`,
      slug: slugify(a.title || ''),
      title: a.title || '',
      description: a.synopsis ? a.synopsis.replace(/<[^>]*>/g, '') : '',
      posterUrl: a.images?.jpg?.image_url || undefined,
      coverUrl: a.images?.jpg?.image_url || undefined,
      releaseDate: a.aired?.from || null,
      score: a.score ?? null,
      popularity: a.popularity ?? null,
      genres: a.genres?.map((g: any) => g.name) || [],
      source: 'jikan',
      externalId: String(a.mal_id),
    };
  });

  setCached(cacheKey, anime, TTL_MS.MEDIUM);
  return anime;
}

/* ------------------------------------------------------------------ */
/*  MangaDex                                                          */
/* ------------------------------------------------------------------ */

const MANGADEX_API_URL = process.env.MANGADEX_API_URL || 'https://api.mangadex.org';

export async function fetchMangaDexManga({
  limit = 20,
  offset = 0,
  search = '',
}: { limit?: number; offset?: number; search?: string } = {}): Promise<ProviderAnime[]> {
  const cacheKey = `mangadex:manga:${limit}:${offset}:${search || 'browse'}`;
  const cached = getCached<ProviderAnime[]>(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
    'includes[]': 'cover_art',
  });
  params.set('order[followedCount]', 'desc');
  if (search) params.set('title', search);

  const res = await fetchWithBackoff(`${MANGADEX_API_URL}/manga?${params}`);
  if (!res.ok) return [];
  const data = await res.json();

  const manga: ProviderAnime[] = (data.data || []).map((m: any) => {
    const attrs = m.attributes || {};
    // Title may not have .en — use first available language
    const titleObj = attrs.title || {};
    const title = titleObj.en || Object.values(titleObj).find((v: any) => typeof v === 'string') || 'Untitled';
    // Cover data comes from relationships when using includes[]=cover_art
    const coverRel = m.relationships?.find((r: any) => r.type === 'cover_art');
    const cover = coverRel?.attributes?.fileName || undefined;
    const description = attrs.description?.en
      ? attrs.description.en.replace(/<[^>]*>/g, '')
      : Object.values(attrs.description || {}).find((v: any) => typeof v === 'string')?.replace(/<[^>]*>/g, '') || '';
    return {
      id: `mangadex-${m.id}`,
      slug: slugify(title),
      title,
      description,
      body: description,
      posterUrl: cover ? `https://uploads.mangadex.org/covers/${m.id}/${cover}` : undefined,
      coverUrl: cover ? `https://uploads.mangadex.org/covers/${m.id}/${cover}` : undefined,
      releaseDate: attrs.createdAt || null,
      score: null,
      popularity: null,
      genres: attrs.tags?.map((t: any) => t.name?.en || t.name) || [],
      source: 'mangadex',
      externalId: m.id,
    };
  });

  setCached(cacheKey, manga, TTL_MS.MEDIUM);
  return manga;
}

/* ------------------------------------------------------------------ */
/*  PandaScore (Esports)                                              */
/* ------------------------------------------------------------------ */

const PANDASCORE_API_TOKEN = process.env.PANDASCORE_API_TOKEN || '';
const PANDASCORE_BASE_URL = process.env.PANDASCORE_BASE_URL || 'https://api.pandascore.co';

export async function fetchPandaScoreMatches({
  type = 'running',
}: { type?: 'running' | 'upcoming' } = []): Promise<ProviderEsportsMatch[]> {
  const cacheKey = `pandascore:matches:${type}`;
  const cached = getCached<ProviderEsportsMatch[]>(cacheKey);
  if (cached) return cached;

  const endpoint = type === 'upcoming' ? '/matches/upcoming' : '/matches/running';
  const res = await fetchWithBackoff(`${PANDASCORE_BASE_URL}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${PANDASCORE_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) return [];
  const data = await res.json();

  const matches: ProviderEsportsMatch[] = data.map((m: any) => ({
    id: `ps-${m.id}`,
    slug: slugify(`${m.league?.name || 'match'}-${m.id}`),
    league: m.league?.name || '',
    leagueLogo: m.league?.image_url || null,
    team1: m.opponents?.[0]?.opponent?.name || 'TBD',
    team2: m.opponents?.[1]?.opponent?.name || 'TBD',
    team1Logo: m.opponents?.[0]?.opponent?.image_url || null,
    team2Logo: m.opponents?.[1]?.opponent?.image_url || null,
    score1: m.scores?.[0]?.score ?? null,
    score2: m.scores?.[1]?.score ?? null,
    status: m.status === 'running' ? 'running' : m.status === 'upcoming' ? 'upcoming' : 'completed',
    startTime: m.begin_at || null,
    game: m.videogame?.name || '',
    streamUrl: m.streams_list?.[0]?.raw_url || m.official_stream_url || null,
    source: 'pandascore',
    externalId: String(m.id),
  }));

  setCached(cacheKey, matches, TTL_MS.SHORT);
  return matches;
}

/* ------------------------------------------------------------------ */
/*  Helper                                                            */
/* ------------------------------------------------------------------ */

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
