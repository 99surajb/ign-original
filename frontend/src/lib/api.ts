import type {
  Category,
  ContentItem,
  Game,
  NormalizedGame,
  PaginatedResponse,
  SearchResponse,
  TrendingTopic,
  Video,
} from './types';

interface ImportMetaEnv {
  VITE_API_URL?: string;
}

declare global {
  interface ImportMeta {
    env: ImportMetaEnv;
  }
}

const API_BASE = import.meta.env.VITE_API_URL || '';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token =
    typeof localStorage !== 'undefined' ? localStorage.getItem('torn_ring_token') : null;
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
    ...options,
  });

  if (response.status === 401) {
    localStorage.removeItem('torn_ring_token');
    localStorage.removeItem('torn_ring_user');
    window.location.href = '/login';
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `Request failed: ${response.status}`);
  }

  return response.json();
}

function buildIGDBImageUrl(image_id: string, kind: 'cover' | 'screenshot' = 'cover'): string {
  const size = kind === 'cover' ? 't_cover_big' : 't_screenshot_big';
  return `https://images.igdb.com/igdb/image/upload/${size}/${image_id}.jpg`;
}

export function normalizeGame(game: Game): NormalizedGame {
  return {
    id: game.id,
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

export const api = {
  getContent: (
    params?: { category?: string; page?: number; limit?: number; search?: string; dateRange?: string; sort?: string },
    opts?: { signal?: AbortSignal },
  ) => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.search) searchParams.set('search', params.search);
    if (params?.dateRange) searchParams.set('dateRange', params.dateRange);
    if (params?.sort) searchParams.set('sort', params.sort);
    return request<PaginatedResponse<ContentItem>>(
      `/api/v1/content?${searchParams}`,
      { signal: opts?.signal },
    );
  },
  getContentItem: (slug: string) =>
    request<{ data: ContentItem }>(`/api/v1/content/${slug}`),
  getCategories: (opts?: { signal?: AbortSignal }) =>
    request<{ data: Category[] }>('/api/v1/categories', { signal: opts?.signal }),
  getVideos: (params?: { page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    return request<PaginatedResponse<Video>>(`/api/v1/videos?${searchParams}`);
  },
  search: (q: string) =>
    request<SearchResponse>(`/api/v1/search?q=${encodeURIComponent(q)}`),

  /* --- IGN-style games endpoints --- */
  getGames: (params?: { search?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    return request<PaginatedResponse<NormalizedGame>>(
      `/api/v1/games?${searchParams}`,
    );
  },
  getGameBySlug: (slug: string) =>
    request<{ data: NormalizedGame }>(`/api/v1/games/${slug}`),
  searchGames: (q: string) =>
    request<PaginatedResponse<NormalizedGame>>(
      `/api/v1/games/search?q=${encodeURIComponent(q)}`,
    ),

  /* --- IGDB section endpoints for homepage --- */
  getPopularGames: () =>
    request<{ data: NormalizedGame[] }>('/api/v1/games/popular'),
  getUpcomingGames: () =>
    request<{ data: NormalizedGame[] }>('/api/v1/games/upcoming'),
  getTopRatedGames: () =>
    request<{ data: NormalizedGame[] }>('/api/v1/games/top-rated'),

  /* --- Trending topics (static + from IGDB search) --- */
  getTrendingTopics: () =>
    Promise.resolve<TrendingTopic[]>([
      { id: 'gta-6', label: 'GTA 6', active: true },
      { id: 'marvel', label: 'Marvel', count: 12 },
      { id: 'switch-2', label: 'Switch 2', count: 8 },
      { id: 'game-awards', label: 'Game Awards', count: 5 },
      { id: 'mcu', label: 'MCU', count: 7 },
    ]),

  /* --- Popular stories (sticky sidebar 01-05) --- */
  getPopularStories: () =>
    request<PaginatedResponse<ContentItem>>('/api/v1/content?limit=5'),

  /* --- Multi-provider endpoints --- */
  getMovies: (params?: { page?: number; limit?: string; with_original_language?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', params.limit);
    if (params?.with_original_language) searchParams.set('with_original_language', params.with_original_language);
    return request<PaginatedResponse<any>>(`/api/v1/movies?${searchParams}`);
  },
  getTV: (params?: { page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    return request<PaginatedResponse<any>>(`/api/v1/tv?${searchParams}`);
  },
  getAnime: (params?: { search?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    return request<PaginatedResponse<any>>(`/api/v1/anime?${searchParams}`);
  },
  getManga: (params?: { page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    return request<PaginatedResponse<any>>(`/api/v1/manga?${searchParams}`);
  },
  getEsports: () => request<PaginatedResponse<any>>('/api/v1/esports'),
  getDeals: (params?: { page?: number; pageSize?: number; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.pageSize) searchParams.set('pageSize', String(params.pageSize));
    if (params?.search) searchParams.set('search', params.search);
    return request<PaginatedResponse<any>>(`/api/v1/deals?${searchParams}`);
  },
  getTrendingTicker: () => request<PaginatedResponse<any>>('/api/v1/trending-ticker'),

  /* --- Discovery Engine endpoints --- */
  getDiscover: (params?: { region?: string; category?: string; page?: number; limit?: number; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.region) searchParams.set('region', params.region);
    if (params?.category) searchParams.set('category', params.category);
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.search) searchParams.set('search', params.search);
    return request<any>(`/api/v1/discover?${searchParams}`);
  },
  getTrends: (params?: { region?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.region) searchParams.set('region', params.region);
    return request<any>(`/api/v1/trends?${searchParams}`);
  },

  /* --- Homepage aggregation with graceful fallbacks --- */
  getHomepage: async () => {
    // Try dedicated homepage endpoint first
    try {
      return await request<{
        featured: ContentItem | null;
        latestNews: ContentItem[];
        reviews: ContentItem[];
        trailers: Video[];
        popularStories: ContentItem[];
        upcomingGames: NormalizedGame[];
      }>('/api/v1/homepage');
    } catch {
      // Fallback: aggregate from content, videos, and games endpoints
      const [contentRes, videosRes, gamesRes] = await Promise.allSettled([
        api.getContent({ limit: 20 }),
        api.getVideos(),
        api.getGames({ limit: 8 }),
      ]);
      const featured =
        contentRes.status === 'fulfilled' && contentRes.value.data.length > 0
          ? contentRes.value.data[0]
          : null;
      const content =
        contentRes.status === 'fulfilled' ? contentRes.value.data : [];
      const videos =
        videosRes.status === 'fulfilled' ? videosRes.value.data : [];
      const games =
        gamesRes.status === 'fulfilled' ? gamesRes.value.data : [];
      return {
        featured,
        latestNews: content,
        reviews: [],
        trailers: videos,
        popularStories: content.slice(0, 5),
        upcomingGames: games,
      };
    }
  },
};
