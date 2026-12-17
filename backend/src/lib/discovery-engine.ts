/**
 * Universal Discovery Engine
 * Aggregates content from Google News RSS + Google Trends across regions & verticals
 * Reuses the RSS/Atom parser from rss.ts, with source health tracking
 */

import { fetchFeed, RSSFeedSource } from './rss';
import { fetchGNewsDiscover } from './gnews';
import { enrichItemsWithImages } from './image-enrichment';

// ============================================================================
// Types
// ============================================================================

export interface DiscoveredItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  imageUrl?: string;
  sourceName: string;
  sourceUrl: string;
  category: string;
  subcategory?: string;
  region: string;
  publishedAt: string;
  isTrending: boolean;
  fetchedAt: string;
}

export interface TrendItem {
  query: string;
  approxTraffic?: string;
  pubDate?: string;
  picture?: string;
  newsItems?: { title: string; url: string }[];
  region: string;
  fetchedAt: string;
}

export interface SourceHealthEntry {
  sourceName: string;
  category: string;
  region: string;
  status: 'LIVE' | 'DEGRADED' | 'FAILED';
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  itemCount: number;
  lastError: string | null;
  consecutiveFailures: number;
}

export interface SourceHealthSummary {
  total: number;
  live: number;
  degraded: number;
  failed: number;
  sources: SourceHealthEntry[];
}

// ============================================================================
// Google News RSS configuration
// ============================================================================

const REGION_CONFIG: Record<string, { hl: string; gl: string; ceid: string }> = {
  IN: { hl: 'en-IN', gl: 'IN', ceid: 'IN:en' },
  US: { hl: 'en-US', gl: 'US', ceid: 'US:en' },
  GB: { hl: 'en-GB', gl: 'GB', ceid: 'GB:en' },
  GLOBAL: { hl: 'en-US', gl: 'US', ceid: 'US:en' },
};

const CATEGORY_TOPICS: Record<string, string> = {
  gaming: 'gaming',
  tech: 'technology',
  anime: 'anime manga',
  comics: 'comics manga',
  movies: 'movies film',
  tv: 'TV',
  esports: 'esports',
  news: 'news',
  business: 'business',
  science: 'science',
  sports: 'sports',
  lifestyle: 'lifestyle',
  reviews: 'reviews',
  guides: 'guide',
};

function buildGoogleNewsUrl(region: string, topic?: string, query?: string): string {
  const cfg = REGION_CONFIG[region] || REGION_CONFIG.IN;
  const base = 'https://news.google.com/rss';
  const params = new URLSearchParams({
    hl: cfg.hl,
    gl: cfg.gl,
    ceid: cfg.ceid,
  });
  if (query) {
    params.set('q', query);
  } else if (topic) {
    params.set('q', topic);
  }
  return `${base}?${params.toString()}`;
}

function buildGoogleNewsSearchUrl(region: string, query: string): string {
  return buildGoogleNewsUrl(region, undefined, query);
}

function buildTrendsUrl(region: string): string {
  const geoMap: Record<string, string> = {
    IN: 'IN',
    US: 'US',
    GB: 'GB',
    GLOBAL: 'US',
  };
  const geo = geoMap[region] || 'IN';
  return `https://trends.google.com/trending/rss?geo=${geo}`;
}

// ============================================================================
// Source Health Tracker (in-memory)
// ============================================================================

const sourceHealthStore = new Map<string, SourceHealthEntry>();

function getSourceHealthKey(sourceName: string, category: string, region: string): string {
  return `${region}|${category}|${sourceName}`;
}

export function updateSourceHealth(
  sourceName: string,
  category: string,
  region: string,
  status: 'LIVE' | 'DEGRADED' | 'FAILED',
  itemCount: number,
  error: string | null,
): void {
  const key = getSourceHealthKey(sourceName, category, region);
  const existing = sourceHealthStore.get(key);
  const now = new Date().toISOString();

  let entry: SourceHealthEntry;
  if (existing) {
    entry = {
      ...existing,
      status,
      itemCount,
      lastError: error,
      lastSuccessAt: status === 'LIVE' ? now : existing.lastSuccessAt,
      lastFailureAt: status === 'FAILED' ? now : existing.lastFailureAt,
      consecutiveFailures:
        status === 'FAILED' ? (existing.consecutiveFailures || 0) + 1 : 0,
    };
  } else {
    entry = {
      sourceName,
      category,
      region,
      status,
      lastSuccessAt: status === 'LIVE' ? now : null,
      lastFailureAt: status === 'FAILED' ? now : null,
      itemCount,
      lastError: error,
      consecutiveFailures: status === 'FAILED' ? 1 : 0,
    };
  }
  sourceHealthStore.set(key, entry);
}

export function getSourceHealth(): SourceHealthSummary {
  const sources = Array.from(sourceHealthStore.values());
  const live = sources.filter((s) => s.status === 'LIVE').length;
  const degraded = sources.filter((s) => s.status === 'DEGRADED').length;
  const failed = sources.filter((s) => s.status === 'FAILED').length;
  return {
    total: sources.length,
    live,
    degraded,
    failed,
    sources,
  };
}

// ============================================================================
// Google News RSS Fetcher
// ============================================================================

const googleNewsCache = new Map<string, { items: DiscoveredItem[]; fetchedAt: number }>();
const GOOGLE_NEWS_CACHE_TTL = 15 * 60 * 1000; // 15 minutes

async function fetchGoogleNewsFeed(
  region: string,
  category?: string,
  searchQuery?: string,
): Promise<DiscoveredItem[]> {
  const url = searchQuery
    ? buildGoogleNewsSearchUrl(region, searchQuery)
    : buildGoogleNewsUrl(region, category);
  const sourceName = `Google News (${region})`;
  const cat = category || 'news';

  try {
    const source: RSSFeedSource = { name: sourceName, url, category: cat };
    const items = await fetchFeed(source);

    const results: DiscoveredItem[] = items.map((item) => {
      // Use clean slug based on title only (not Google News redirect URL)
      // so it can match SQLite articles and be used in /articles/:slug routes
      const cleanSlug = slugify(item.title);
      // Unwrap image-proxy wrapper to get direct URL
      let directImageUrl: string | undefined = item.imageUrl;
      if (directImageUrl && directImageUrl.startsWith('/api/v1/image-proxy?url=')) {
        try {
          directImageUrl = decodeURIComponent(directImageUrl.split('url=')[1]);
        } catch {
          directImageUrl = undefined;
        }
      }
      // Use the original source URL from Google News <source url="..."> tag
      // instead of the Google News redirect link, so clicking opens the real article
      const realSourceUrl = item.sourceUrl || item.link;
      return {
        id: `google-news-${cleanSlug}`,
        slug: cleanSlug,
        title: item.title,
        summary: item.description || '',
        imageUrl: directImageUrl,
        sourceName: 'Google News',
        sourceUrl: realSourceUrl,
        category: cat,
        subcategory: searchQuery || undefined,
        region,
        publishedAt: item.pubDate || new Date().toISOString(),
        isTrending: false,
        fetchedAt: new Date().toISOString(),
      };
    });

    updateSourceHealth(sourceName, cat, region, 'LIVE', results.length, null);
    return results;
  } catch (err: any) {
    updateSourceHealth(sourceName, cat, region, 'FAILED', 0, err.message);
    console.warn(`Google News fetch failed for ${region}/${category || 'all'}:`, err.message);
    return [];
  }
}

export async function fetchGoogleNews(
  region: string,
  category?: string,
  searchQuery?: string,
  refresh?: boolean,
): Promise<DiscoveredItem[]> {
  const cacheKey = `${region}|${category || 'all'}|${searchQuery || 'none'}`;
  const cached = googleNewsCache.get(cacheKey);
  const now = Date.now();

  if (!refresh && cached && now - cached.fetchedAt < GOOGLE_NEWS_CACHE_TTL) {
    return cached.items;
  }

  const items = await fetchGoogleNewsFeed(region, category, searchQuery);
  googleNewsCache.set(cacheKey, { items, fetchedAt: now });
  return items;
}

// ============================================================================
// Google Trends Fetcher
// ============================================================================

const trendsCache = new Map<string, { items: TrendItem[]; fetchedAt: number }>();
const TRENDS_CACHE_TTL = 15 * 60 * 1000; // 15 minutes

async function fetchGoogleTrendsRaw(region: string): Promise<TrendItem[]> {
  const url = buildTrendsUrl(region);
  const sourceName = `Google Trends (${region})`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TORN RING Discovery/1.0)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      updateSourceHealth(sourceName, 'trends', region, 'FAILED', 0, `HTTP ${res.status}`);
      return [];
    }
    const xml = await res.text();

    const items: TrendItem[] = [];
    const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null) {
      const itemXml = match[1];
      const title = extractTag(itemXml, 'title') || '';
      const approxTraffic = extractTag(itemXml, 'approxTraffic') || undefined;
      const pubDate = extractTag(itemXml, 'pubDate') || undefined;
      const picture = extractTag(itemXml, 'picture') || undefined;

      const newsItems: { title: string; url: string }[] = [];
      const newsItemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
      let newsMatch: RegExpExecArray | null;
      while ((newsMatch = newsItemRegex.exec(itemXml)) !== null) {
        const nestedItem = newsMatch[1];
        const nestedTitle = extractTag(nestedItem, 'ht:news_item_title') || extractTag(nestedItem, 'title') || '';
        const nestedUrl = extractTag(nestedItem, 'ht:news_item_url') || extractTag(nestedItem, 'link') || '';
        if (nestedTitle && nestedUrl) {
          newsItems.push({ title: nestedTitle, url: nestedUrl });
        }
      }

      if (title) {
        items.push({
          query: title,
          approxTraffic,
          pubDate,
          picture,
          newsItems,
          region,
          fetchedAt: new Date().toISOString(),
        });
      }
    }

    updateSourceHealth(sourceName, 'trends', region, 'LIVE', items.length, null);
    return items;
  } catch (err: any) {
    updateSourceHealth(sourceName, 'trends', region, 'FAILED', 0, err.message);
    console.warn(`Google Trends fetch failed for ${region}:`, err.message);
    return [];
  }
}

export async function fetchGoogleTrends(region: string): Promise<TrendItem[]> {
  const cacheKey = `trends|${region}`;
  const cached = trendsCache.get(cacheKey);
  const now = Date.now();

  if (cached && now - cached.fetchedAt < TRENDS_CACHE_TTL) {
    return cached.items;
  }

  const items = await fetchGoogleTrendsRaw(region);
  trendsCache.set(cacheKey, { items, fetchedAt: now });
  return items;
}

// ============================================================================
// Helpers
// ============================================================================

function extractTag(itemXml: string, tag: string): string | undefined {
  let regex = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  let match = regex.exec(itemXml);
  if (match) return match[1].trim();

  const nsTag = `ht:${tag}`;
  regex = new RegExp(`<${nsTag}\\b[^>]*>([\\s\\S]*?)<\\/${nsTag}>`, 'i');
  match = regex.exec(itemXml);
  if (match) return match[1].trim();

  return undefined;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

// ============================================================================
// Unified Discovery
// ============================================================================

export interface DiscoverResult {
  items: DiscoveredItem[];
  trends: TrendItem[];
  region: string;
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
  sourceHealth: SourceHealthSummary;
}

export async function discoverContent({
  region = 'IN',
  category = 'all',
  page = 1,
  limit = 20,
  search,
  refresh = false,
}: {
  region?: string;
  category?: string;
  page?: number;
  limit?: number;
  search?: string;
  refresh?: boolean;
}): Promise<DiscoverResult> {
  const pageNum = Math.max(1, page);
  const limitNum = Math.max(1, Math.min(100, limit));
  const offset = (pageNum - 1) * limitNum;

  // Fetch GNews first when GNEWS_API_KEY is configured (provides real article images) for page 1
  let newsItems: DiscoveredItem[] = [];
  if (process.env.GNEWS_API_KEY && pageNum === 1) {
    const gnewsItems = await fetchGNewsDiscover({ region, category, limit: limitNum, search, refresh });
    if (gnewsItems.length > 0) {
      const trends = await fetchGoogleTrends(region);
      const items: DiscoveredItem[] = gnewsItems.map((g) => ({
        id: g.id,
        slug: g.slug,
        title: g.title,
        excerpt: g.excerpt,
        imageUrl: g.imageUrl,
        category: g.category,
        sourceName: g.sourceName,
        sourceUrl: g.sourceUrl,
        publishedAt: g.publishedAt,
        region,
        isTrending: g.isTrending,
      }));
      const pagedItems = items.slice(0, limitNum);
      await enrichItemsWithImages(pagedItems, 12);
      return {
        items: pagedItems,
        trends,
        region,
        page: pageNum,
        limit: limitNum,
        total: items.length,
        hasMore: true,
        sourceHealth: getSourceHealth(),
      };
    }
  }

  // Fetch Google News for all relevant categories in parallel
  const categoriesToFetch =
    category && category !== 'all' ? [category] : Object.keys(CATEGORY_TOPICS);

  const fetchResults = await Promise.allSettled(
    categoriesToFetch.map((cat) => fetchGoogleNews(region, cat, search, refresh))
  );

  fetchResults.forEach((result, idx) => {
    if (result.status === 'fulfilled') {
      newsItems.push(...result.value);
    } else {
      console.warn(`Discovery: failed to fetch ${categoriesToFetch[idx]} for ${region}:`, result.reason);
    }
  });

  // Fetch trends in parallel with news
  let trends: TrendItem[] = [];
  try {
    trends = await fetchGoogleTrends(region);
  } catch (err) {
    console.warn('Discovery: failed to fetch trends:', err);
  }

  // Flag trending items (cross-match trend queries against news titles)
  const trendKeywords = trends.map((t) => t.query.toLowerCase()).filter(Boolean);
  newsItems = newsItems.map((item) => {
    const titleLower = item.title.toLowerCase();
    const summaryLower = item.summary.toLowerCase();
    const isTrending = trendKeywords.some((kw) => titleLower.includes(kw) || summaryLower.includes(kw));
    return { ...item, isTrending };
  });

  // Sort: trending first, then by publishedAt desc
  newsItems.sort((a, b) => {
    if (a.isTrending && !b.isTrending) return -1;
    if (!a.isTrending && b.isTrending) return 1;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  // Deduplicate by slug
  const seen = new Set<string>();
  const deduped = newsItems.filter((item) => {
    if (seen.has(item.slug)) return false;
    seen.add(item.slug);
    return true;
  });

  const total = deduped.length;
  const paginated = deduped.slice(offset, offset + limitNum);
  await enrichItemsWithImages(paginated, 12);
  const hasMore = offset + limitNum < total;

  const sourceHealth = getSourceHealth();

  return {
    items: paginated,
    trends,
    region,
    page: pageNum,
    limit: limitNum,
    total,
    hasMore,
    sourceHealth,
  };
}

// ============================================================================
// Module-level health check
// ============================================================================
export async function runHealthCheck(): Promise<void> {
  await fetchGoogleNews('IN', 'news');
  await fetchGoogleTrends('IN');
}

// ============================================================================
// Slug lookup across all discovery caches (for article detail resolution)
// ============================================================================
/**
 * Find a discovered item by slug across all cached Google News results.
 * Searches all region/category caches to resolve slugs that aren't in SQLite.
 */
export function findDiscoveredItemBySlug(slug: string): DiscoveredItem | null {
  // Search Google News cache
  for (const [key, cached] of googleNewsCache.entries()) {
    const item = cached.items.find((i) => i.slug === slug);
    if (item) return item;
  }
  return null;
}

/**
 * Get all discovered items (for admin/debugging).
 */
export function getAllDiscoveredItems(): DiscoveredItem[] {
  const all: DiscoveredItem[] = [];
  for (const [, cached] of googleNewsCache.entries()) {
    all.push(...cached.items);
  }
  return all;
}
