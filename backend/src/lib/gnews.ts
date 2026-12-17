export interface GNewsArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  imageUrl: string | null;
  category: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  isTrending: boolean;
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

const REGION_TO_COUNTRY: Record<string, string> = {
  IN: 'in',
  US: 'us',
  UK: 'gb',
  GLOBAL: 'us',
};

const CATEGORY_MAP: Record<string, { category: string; q?: string }> = {
  all: { category: 'general' },
  news: { category: 'general' },
  tech: { category: 'technology' },
  business: { category: 'business' },
  science: { category: 'science' },
  sports: { category: 'sports' },
  movies: { category: 'entertainment', q: 'movies' },
  tv: { category: 'entertainment', q: 'tv' },
  gaming: { category: 'entertainment', q: 'gaming' },
  esports: { category: 'sports', q: 'esports' },
  anime: { category: 'entertainment', q: 'anime' },
  comics: { category: 'entertainment', q: 'comics' },
  lifestyle: { category: 'health' },
};

const gnewsCache = new Map<string, { items: GNewsArticle[]; expiresAt: number }>();
const GNEWS_CACHE_TTL_MS = 25 * 60 * 1000;

export async function fetchGNewsDiscover(options: {
  region?: string;
  category?: string;
  limit?: number;
  search?: string;
  refresh?: boolean;
}): Promise<GNewsArticle[]> {
  const apiKey = process.env.GNEWS_API_KEY;
  if (!apiKey) return [];

  const region = (options.region || 'IN').toUpperCase();
  const country = REGION_TO_COUNTRY[region] || 'in';
  const catKey = (options.category || 'all').toLowerCase();
  const cacheKey = `${region}:${catKey}:${options.search || ''}`;
  const cached = gnewsCache.get(cacheKey);
  if (!options.refresh && cached && Date.now() < cached.expiresAt) {
    return cached.items;
  }
  const mapped = CATEGORY_MAP[catKey] || { category: 'general' };
  const max = Math.min(10, Math.max(1, options.limit || 10));

  const params = new URLSearchParams({
    apikey: apiKey,
    lang: 'en',
    country,
    max: String(max),
  });

  let endpoint = 'https://gnews.io/api/v4/top-headlines';
  if (options.search) {
    endpoint = 'https://gnews.io/api/v4/search';
    params.set('q', options.search);
  } else if (mapped.q) {
    endpoint = 'https://gnews.io/api/v4/search';
    params.set('q', mapped.q);
  } else {
    params.set('category', mapped.category);
  }

  try {
    const res = await fetch(`${endpoint}?${params.toString()}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data: any = await res.json();
    const articles: any[] = Array.isArray(data?.articles) ? data.articles : [];

    const mappedItems = articles.map((a, idx) => {
      const slug = slugify(a.title || `gnews-${idx}`);
      return {
        id: `gnews-${slug}`,
        slug,
        title: a.title || 'Untitled',
        excerpt: a.description || a.title || '',
        body: a.content || a.description || a.title || '',
        imageUrl: a.image || null,
        category: catKey === 'all' ? mapped.category : catKey,
        sourceName: a.source?.name || 'GNews',
        sourceUrl: a.url || '',
        publishedAt: a.publishedAt || new Date().toISOString(),
        isTrending: idx < 5,
      };
    });
    if (mappedItems.length > 0) {
      gnewsCache.set(cacheKey, { items: mappedItems, expiresAt: Date.now() + GNEWS_CACHE_TTL_MS });
    }
    return mappedItems;
  } catch {
    return [];
  }
}
