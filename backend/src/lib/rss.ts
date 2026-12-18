import { db, pool } from './db';
import { contentItems, categories } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import {
  fetchGamesFiltered,
  buildIGDBImageUrl,
} from './igdb';

const ADMIN_USER_ID = '11111111-1111-1111-1111-111111111111';

export interface RSSFeedItem {
  title: string;
  link: string;
  description?: string;
  pubDate?: string;
  guid?: string;
  imageUrl?: string;
  coverImageUrl?: string;
  thumbnail?: string;
  category?: string;
  sourceUrl?: string;
}

export interface RSSFeedSource {
  name: string;
  url: string;
  category: string;
}

export const RSS_FEEDS: RSSFeedSource[] = [
  { name: 'Polygon Gaming', url: 'https://www.polygon.com/rss/index.xml', category: 'gaming' },
  { name: 'PC Gamer', url: 'https://www.pcgamer.com/rss/', category: 'gaming' },
  { name: 'Spaceflight News', url: 'https://www.nasaspaceflight.com/feed/', category: 'tech' },
  { name: 'Anime News Network', url: 'https://www.animenewsnetwork.com/all/rss.xml', category: 'anime' },
];

function decodeHTMLEntities(text: string): string {
  if (!text) return '';
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&copy;/g, '©')
    .replace(/&reg;/g, '®')
    .replace(/&trade;/g, '™')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&hellip;/g, '…')
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&rdquo;/g, '"')
    .replace(/&ldquo;/g, '"')
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_m, dec) =>
      String.fromCodePoint(parseInt(dec, 10))
    );
}

function stripHtml(html?: string): string {
  if (!html) return '';
  return decodeHTMLEntities(html)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .trim();
}

function extractItems(xml: string): string[] {
  const items: string[] = [];
  // RSS 2.0 <item> tags
  let itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(xml)) !== null) {
    items.push(match[1]);
  }
  // Atom 1.0 <entry> tags (The Verge, etc.)
  itemRegex = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
  while ((match = itemRegex.exec(xml)) !== null) {
    items.push(match[1]);
  }
  return items;
}

function extractTag(item: string, tag: string): string | undefined {
  // Try standard tag first
  let regex = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  let match = regex.exec(item);
  if (match) return stripHtml(match[1]);
  // Atom-specific fallbacks
  const atomMap: Record<string, string[]> = {
    title: ['title'],
    description: ['summary'],
    pubDate: ['published', 'updated'],
    guid: ['id'],
    link: ['link'],
  };
  const alternatives = atomMap[tag] || [];
  for (const alt of alternatives) {
    if (alt === tag) continue;
    regex = new RegExp(`<${alt}\\b[^>]*>([\\s\\S]*?)<\\/${alt}>`, 'i');
    match = regex.exec(item);
    if (match) return stripHtml(match[1]);
    // Atom self-closing link with href attribute
    if (alt === 'link') {
      const linkRegex = /<link\b[^>]*href=["']([^"']*)["'][^>]*\/?>/i;
      const linkMatch = linkRegex.exec(item);
      if (linkMatch) return linkMatch[1];
    }
  }
  return undefined;
}

function extractRawTag(item: string, tag: string): string | undefined {
  const regex = new RegExp(`<${tag}\\b[^>]*>([\s\S]*?)<\/${tag}>`, 'i');
  const match = regex.exec(item);
  if (!match) return undefined;
  return match[1];
}

function extractAttr(item: string, tag: string, attr: string): string | undefined {
  const regex = new RegExp(`<${tag}\\b[^>]*\\s${attr}=[\"']([^\"']*)[\"']`, 'i');
  const match = regex.exec(item);
  return match ? match[1] : undefined;
}

function extractMetaImage(html: string): string | undefined {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
  ];
  for (const re of patterns) {
    const m = re.exec(html);
    if (m && m[1].startsWith('http') && !m[1].includes('lh3.googleusercontent.com')) {
      return m[1];
    }
  }
  return undefined;
}

import googleNewsDecoder from 'google-news-decoder';

async function decodeGoogleNewsUrl(googleUrl: string): Promise<string | undefined> {
  if (!googleUrl.includes('news.google.com')) return undefined;
  try {
    const res = await googleNewsDecoder(googleUrl);
    if (res?.status && res.decodedUrl && !res.decodedUrl.includes('news.google.com')) {
      return res.decodedUrl;
    }
  } catch {
    // Fall back to base64 decode if RPC fails
  }
  try {
    const m = /\/articles\/([^?]+)/.exec(googleUrl);
    if (!m) return undefined;
    const raw = Buffer.from(m[1], 'base64').toString('latin1');
    const urlMatch = /https?:\/\/[^\s"'<>\\]+/.exec(raw);
    if (urlMatch && !urlMatch[0].includes('news.google.com')) {
      return urlMatch[0];
    }
  } catch {
    // Ignore decode errors
  }
  return undefined;
}

async function extractImageUrl(
  item: string,
  itemLink: string,
  sourceUrl?: string,
): Promise<string | undefined> {
  // Try media:content first
  let img = extractAttr(item, 'media:content', 'url');
  if (img && img.startsWith('http')) return img;

  img = extractAttr(item, 'enclosure', 'url');
  if (img && img.startsWith('http') && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(img))
    return img;

  const encoded = extractRawTag(item, 'content:encoded');
  if (encoded) {
    const imgMatch = /<img[^>]+src=[\"']([^\"']+)[\"']/i.exec(encoded);
    if (imgMatch && imgMatch[1].startsWith('http')) return imgMatch[1];
  }

  const descImgMatch = /<img[^>]+src=[\"']([^\"']+)[\"']/i.exec(item);
  if (descImgMatch && descImgMatch[1].startsWith('http'))
    return descImgMatch[1];

  // Try decoded Google News article URL first (gives the exact article's og:image)
  const decodedUrl = await decodeGoogleNewsUrl(itemLink);
  const targetUrl = decodedUrl || sourceUrl;

  if (targetUrl && targetUrl.startsWith('http')) {
    try {
      const res = await fetch(targetUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(12000),
        redirect: 'follow',
      });
      if (res.ok) {
        const html = await res.text();
        const ogImg = extractMetaImage(html);
        if (ogImg) return ogImg;
      }
    } catch {
      // Source fetch failed — fall through to Google News redirect
    }
  }

  // Fallback: follow Google News redirect (news.google.com/rss/articles/...)
  try {
    const res = await fetch(itemLink, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(12000),
      redirect: 'follow',
    });
    if (res.ok) {
      const html = await res.text();
      const ogImg = extractMetaImage(html);
      if (ogImg) return ogImg;
    }
  } catch {
    // og:image fetch failed — fall through to deterministic fallback
  }

  return undefined;
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

function deterministicIgnImage(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = ((hash << 5) - hash + slug.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % 50 + 1;
  return `/scraped-images/img_${String(idx).padStart(2, '0')}.jpg`;
}

function parseDate(dateStr?: string): Date {
  if (!dateStr) return new Date();
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date() : d;
}

async function ensureColumns(): Promise<void> {
  await pool.query(`
    ALTER TABLE content_items
      ADD COLUMN IF NOT EXISTS image_url TEXT,
      ADD COLUMN IF NOT EXISTS source_name TEXT,
      ADD COLUMN IF NOT EXISTS source_url TEXT;
  `);
}

async function getIGDBCoverFallback(): Promise<string | null> {
  try {
    const results = await fetchGamesFiltered(
      'where cover != null & total_rating_count > 10',
      'sort total_rating_count desc;',
      1,
    );
    if (results.length > 0 && results[0].cover?.image_id) {
      return buildIGDBImageUrl(results[0].cover.image_id, 'cover');
    }
  } catch {
    // IGDB unavailable — no fallback
  }
  return null;
}

function inferCategory(link: string, title: string): string {
  const linkLower = link.toLowerCase();
  const titleLower = title.toLowerCase();

  if (linkLower.includes('/movies/')) return 'movies';
  if (linkLower.includes('/tv/')) return 'tv';
  if (linkLower.includes('/anime/')) return 'anime';
  if (linkLower.includes('/tech/')) return 'tech';
  if (linkLower.includes('/comics/')) return 'comics';
  if (linkLower.includes('/reviews/')) return 'reviews';
  if (linkLower.includes('/gaming/')) return 'gaming';

  const movieKeywords = ['avengers', 'hunger games', 'movie', 'trailer', 'netflix', 'film', 'cinema', 'premiere', 'box office'];
  const animeKeywords = ['anime', 'manga', 'one piece', 'naruto', 'dragon ball', 'attack on titan', 'jojo', 'demon slayer'];
  const tvKeywords = ['series', 'episode', 'season', 'show', 'hbo', 'showtime', 'amazon prime', 'disney+'];
  const techKeywords = ['iphone', 'android', 'gadget', 'console', 'playstation', 'xbox', 'nintendo', 'gpu', 'cpu', 'rtx', 'amd', 'nvidia'];
  const comicsKeywords = ['marvel', 'dc ', 'comic', 'superhero', 'spider-man', 'batman', 'superman', 'x-men', 'justice league'];

  if (movieKeywords.some((kw) => titleLower.includes(kw))) return 'movies';
  if (animeKeywords.some((kw) => titleLower.includes(kw))) return 'anime';
  if (tvKeywords.some((kw) => titleLower.includes(kw))) return 'tv';
  if (techKeywords.some((kw) => titleLower.includes(kw))) return 'tech';
  if (comicsKeywords.some((kw) => titleLower.includes(kw))) return 'comics';

  return 'gaming';
}

export async function fetchFeed(source: RSSFeedSource): Promise<RSSFeedItem[]> {
  try {
    const res = await fetch(source.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TORN RING RSS fetcher/1.0)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      console.warn(`RSS ${source.name}: HTTP ${res.status}`);
      return [];
    }
    const xml = await res.text();
    const items = extractItems(xml);

    // Process items in parallel for fast response — each item may fetch
    // og:image from the original source URL (Google News <source url="...">)
    const itemResults = await Promise.allSettled(
      items.map(async (item) => {
        const title = stripHtml(extractTag(item, 'title') || '');
        const link = stripHtml(extractTag(item, 'link') || '');
        const description = stripHtml(extractTag(item, 'description'));
        const pubDate = extractTag(item, 'pubDate');
        const guid = extractTag(item, 'guid') || link;

        if (!title || !link) return null;

        // Extract original source URL from Google News <source url="..."> tag
        const sourceUrl = extractAttr(item, 'source', 'url');

        let imageUrl = await extractImageUrl(item, link, sourceUrl);

        if (imageUrl && imageUrl.startsWith('http')) {
          imageUrl = `/api/v1/image-proxy?url=${encodeURIComponent(imageUrl)}`;
        }

        const category = inferCategory(link, title);
        const itemImageUrl = imageUrl || undefined;

        return {
          title,
          link,
          description,
          pubDate,
          guid,
          imageUrl: itemImageUrl,
          coverImageUrl: itemImageUrl,
          thumbnail: itemImageUrl,
          category,
          sourceUrl,
        };
      })
    );

    const results: RSSFeedItem[] = [];
    for (const result of itemResults) {
      if (result.status === 'fulfilled' && result.value) {
        results.push(result.value);
      }
    }

    return results;
  } catch (err: any) {
    console.warn(`RSS ${source.name} failed: ${err.message}`);
    return [];
  }
}

export async function fetchAndStoreRSSArticles(): Promise<{
  fetched: number;
  inserted: number;
  skipped: number;
  errors: string[];
}> {
  await ensureColumns();

  let fetched = 0;
  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];

  let [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, 'gaming'))
    .limit(1);
  if (!category) {
    const [newCat] = await db
      .insert(categories)
      .values({ slug: 'gaming', name: 'Gaming', sortOrder: 1 })
      .returning();
    category = newCat;
  }

  const gamingCatId = category.id;

  for (const source of RSS_FEEDS) {
    const items = await fetchFeed(source);
    fetched += items.length;

    for (const item of items) {
      const existing = await db
        .select()
        .from(contentItems)
        .where(eq(contentItems.canonicalUrl, item.link))
        .limit(1);

      if (existing.length > 0) {
        skipped++;
        continue;
      }

      const slug = slugify(`${item.title}-${Date.now().toString(36).slice(-4)}`);
      const publishedAt = parseDate(item.pubDate);
      const excerpt = item.description ? item.description.slice(0, 300) : undefined;
      const body = item.description || `Read more: ${item.link}`;

      try {
        await db.insert(contentItems).values({
          slug,
          type: 'article',
          title: item.title,
          excerpt,
          body,
          imageUrl: item.imageUrl,
          authorId: ADMIN_USER_ID,
          categoryId: gamingCatId,
          status: 'published',
          publishedAt,
          featured: false,
          readingTimeMin: Math.ceil((item.description?.length || 200) / 200),
          canonicalUrl: item.link,
          sourceName: source.name,
          sourceUrl: item.link,
        });
        inserted++;
      } catch (err: any) {
        errors.push(`${source.name}: ${err.message}`);
      }
    }
  }

  return { fetched, inserted, skipped, errors };
}
