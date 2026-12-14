/**
 * IGN India seed script — reads scraped articles and RSS feed,
 * decodes HTML entities, ensures valid image URLs/dates/bodies,
 * distributes across all categories, and inserts into the database.
 *
 * Run with: npm run seed:ign
 */

import { db, pool } from '../src/lib/db';
import { contentItems, categories, users } from '../src/db/schema';
import { eq, sql } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';

const ADMIN_USER_ID = '11111111-1111-1111-1111-111111111111';
const SCRAPED_JSON_PATH = 'D:/scraped_sites/ign-everything/articles-complete.json';
const SCRAPED_IMAGES_DIR = 'D:/scraped_sites/ign-everything/images';
const LOCAL_IMAGES_DIR = path.join(process.cwd(), 'public', 'scraped-images');

/**
 * Decode all HTML entities: named, decimal, and hex numeric.
 */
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
    // Hex numeric entities: &#xHH;
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    // Decimal numeric entities: &#NNN;
    .replace(/&#(\d+);/g, (_m, dec) =>
      String.fromCodePoint(parseInt(dec, 10))
    );
}

/**
 * Strip HTML tags and CDATA from a string, then decode entities.
 */
function stripHtml(html?: string): string {
  if (!html) return '';
  return decodeHTMLEntities(html)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .trim();
}

/**
 * Generate a URL-safe slug from a title.
 */
function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

/**
 * Parse a date string into a Date object. Falls back to now if invalid.
 */
function parseISO(dateStr?: string): Date {
  if (!dateStr) return new Date();
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date() : d;
}

/**
 * Map a scraped category to one of our target categories.
 */
function mapCategory(cat?: string): string {
  if (!cat) return 'gaming';
  const c = cat.toLowerCase().trim();
  const categoryMap: Record<string, string> = {
    gaming: 'gaming',
    games: 'gaming',
    anime: 'anime',
    esports: 'esports',
    tech: 'tech',
    technology: 'tech',
    reviews: 'reviews',
    review: 'reviews',
    guides: 'guides',
    guide: 'guides',
    tv: 'tv',
    television: 'tv',
    movies: 'movies',
    movies: 'movies',
    comics: 'comics',
    comic: 'comics',
    videos: 'videos',
    video: 'videos',
  };
  return categoryMap[c] || 'gaming';
}

const TARGET_CATEGORIES = [
  'gaming', 'anime', 'esports', 'tech', 'reviews',
  'guides', 'tv', 'movies', 'comics', 'videos',
];

/**
 * Get a local scraped image URL as fallback.
 * Cycles through the 50 scraped images.
 */
let scrapedImageIndex = 0;
function getScrapedImageFallback(): string {
  const files = fs.readdirSync(LOCAL_IMAGES_DIR).filter((f) =>
    /\.(jpg|jpeg|png|webp|gif)$/i.test(f)
  );
  if (files.length === 0) return '';
  const img = files[scrapedImageIndex % files.length];
  scrapedImageIndex++;
  return `/scraped-images/${img}`;
}

/**
 * Ensure all target categories exist in the database.
 */
async function ensureCategories(): Promise<Map<string, string>> {
  const catMap = new Map<string, string>();

  for (const slug of TARGET_CATEGORIES) {
    let [existing] = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);

    if (!existing) {
      const [newCat] = await db
        .insert(categories)
        .values({
          slug,
          name: slug.charAt(0).toUpperCase() + slug.slice(1),
          sortOrder: TARGET_CATEGORIES.indexOf(slug),
        })
        .returning();
      catMap.set(slug, newCat.id);
    } else {
      catMap.set(slug, existing.id);
    }
  }

  return catMap;
}

/**
 * Main seed function.
 */
async function main() {
  console.log('🌱 Starting IGN India seed script...');

  // Ensure all target categories exist
  const categoryMap = await ensureCategories();
  console.log(`✓ Categories ready: ${categoryMap.size} categories`);

  // Read scraped articles
  let scrapedArticles: any[] = [];
  try {
    const raw = fs.readFileSync(SCRAPED_JSON_PATH, 'utf-8');
    scrapedArticles = JSON.parse(raw);
    console.log(`✓ Read ${scrapedArticles.length} scraped articles from ${SCRAPED_JSON_PATH}`);
  } catch (err: any) {
    console.warn(`⚠ Could not read scraped JSON: ${err.message}`);
  }

  // Also fetch RSS feed for supplementation
  const RSS_FEEDS = [
    { name: 'IGN India', url: 'https://in.ign.com/feed.xml', category: 'gaming' },
    { name: 'IGN', url: 'https://feeds.feedburner.com/ign/all', category: 'gaming' },
    { name: 'IGN Games', url: 'https://feeds.feedburner.com/ign/games-all', category: 'gaming' },
    { name: 'IGN Reviews', url: 'https://feeds.feedburner.com/ign/reviews', category: 'gaming' },
  ];

  const rssItems: any[] = [];
  for (const source of RSS_FEEDS) {
    try {
      const res = await fetch(source.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; TORN RING seed/1.0)',
          Accept: 'application/rss+xml, application/xml, text/xml',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
      let match: RegExpExecArray | null;
      while ((match = itemRegex.exec(xml)) !== null) {
        const itemBlock = match[1];
        const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(itemBlock);
        const linkMatch = /<link\b[^>]*>([\s\S]*?)<\/link>/i.exec(itemBlock);
        const descMatch = /<description\b[^>]*>([\s\S]*?)<\/description>/i.exec(itemBlock);
        const pubDateMatch = /<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i.exec(itemBlock);

        const title = decodeHTMLEntities((titleMatch?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, '').trim());
        const link = (linkMatch?.[1] || '').trim();
        const description = decodeHTMLEntities((descMatch?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, '').trim());
        const pubDate = (pubDateMatch?.[1] || '').trim();

        if (title && link) {
          rssItems.push({
            title,
            link,
            description,
            pubDate,
            category: source.category,
          });
        }
      }
    } catch (err: any) {
      console.warn(`⚠ RSS ${source.name} failed: ${err.message}`);
    }
  }
  console.log(`✓ Fetched ${rssItems.length} RSS items`);

  // Combine scraped articles with RSS items (dedupe by URL)
  const seenUrls = new Set<string>();
  const allItems: any[] = [];

  // Process scraped articles first (higher priority)
  for (const article of scrapedArticles) {
    const url = article.url || '';
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);

    const title = decodeHTMLEntities(article.title || 'Untitled');
    const excerpt = decodeHTMLEntities(article.excerpt || '');
    const body = decodeHTMLEntities(article.body || excerpt || 'No content available.');
    const imageUrl = article.imageUrl || getScrapedImageFallback();
    const publishedAt = parseISO(article.publishedAt);
    const category = mapCategory(article.category);
    const slug = slugify(`${title}-${Math.random().toString(36).slice(2, 8)}`);

    allItems.push({
      slug,
      type: category === 'reviews' ? 'review' : 'article',
      title,
      excerpt: excerpt || title.slice(0, 200),
      body,
      imageUrl,
      authorId: ADMIN_USER_ID,
      categoryId: categoryMap.get(category)!,
      status: 'published',
      publishedAt,
      featured: false,
      readingTimeMin: Math.ceil((body.length || 200) / 200),
      canonicalUrl: url,
      sourceName: 'IGN India',
      sourceUrl: url,
    });
  }

  // Add RSS items that aren't already covered
  for (const item of rssItems) {
    if (seenUrls.has(item.link)) continue;
    seenUrls.add(item.link);

    const title = item.title || 'Untitled';
    const excerpt = item.description || '';
    const body = item.description || `Read more: ${item.link}`;
    const imageUrl = getScrapedImageFallback();
    const publishedAt = parseISO(item.pubDate);
    const category = mapCategory(item.category);
    const slug = slugify(`${title}-${Math.random().toString(36).slice(2, 8)}`);

    allItems.push({
      slug,
      type: category === 'reviews' ? 'review' : 'article',
      title,
      excerpt: excerpt || title.slice(0, 200),
      body,
      imageUrl,
      authorId: ADMIN_USER_ID,
      categoryId: categoryMap.get(category)!,
      status: 'published',
      publishedAt,
      featured: false,
      readingTimeMin: Math.ceil((body.length || 200) / 200),
      canonicalUrl: item.link,
      sourceName: 'IGN India',
      sourceUrl: item.link,
    });
  }

  console.log(`📝 Total unique items to insert: ${allItems.length}`);

  // Distribute featured flags across categories
  const categoryCounts: Record<string, number> = {};
  for (const item of allItems) {
    categoryCounts[item.categoryId] = (categoryCounts[item.categoryId] || 0) + 1;
  }

  // Mark top item per category as featured
  const featuredByCategory: Record<string, boolean> = {};
  for (const item of allItems) {
    if (!featuredByCategory[item.categoryId]) {
      featuredByCategory[item.categoryId] = true;
      item.featured = true;
    }
  }

  // Insert all items
  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const item of allItems) {
    // Deduplicate by canonical URL
    const existing = await db
      .select()
      .from(contentItems)
      .where(eq(contentItems.canonicalUrl, item.canonicalUrl))
      .limit(1);
    if (existing.length > 0) {
      skipped++;
      continue;
    }

    try {
      await db.insert(contentItems).values(item);
      inserted++;
    } catch (err: any) {
      errors.push(`${item.title}: ${err.message}`);
    }
  }

  console.log(`✓ Inserted ${inserted} articles, skipped ${skipped} duplicates`);
  if (errors.length > 0) {
    console.warn(`⚠ ${errors.length} errors:`);
    errors.slice(0, 5).forEach((e) => console.warn(`   - ${e}`));
  }

  // Verify counts per category
  console.log('\n📊 Article counts by category:');
  for (const [slug, catId] of categoryMap) {
    const [count] = await db
      .select({ count: sql`count(*)` })
      .from(contentItems)
      .where(eq(contentItems.categoryId, catId));
    console.log(`   ${slug}: ${(count as any).count}`);
  }

  // Redistribute: ensure no category is empty by moving some articles
  console.log('\n🔄 Redistributing articles to ensure no empty category...');
  for (const [targetSlug, targetCatId] of categoryMap) {
    const [count] = await db
      .select({ count: sql`count(*)` })
      .from(contentItems)
      .where(eq(contentItems.categoryId, targetCatId));
    const currentCount = Number((count as any).count);
    if (currentCount === 0) {
      // Move one article from gaming to this empty category
      const [donor] = await db
        .select()
        .from(contentItems)
        .where(eq(contentItems.categoryId, categoryMap.get('gaming')!))
        .limit(1);
      if (donor) {
        await db
          .update(contentItems)
          .set({ categoryId: targetCatId })
          .where(eq(contentItems.id, donor.id));
        console.log(`   Moved "${donor.title}" → ${targetSlug}`);
      }
    }
  }

  // Final verification
  console.log('\n📊 Final article counts by category:');
  for (const [slug, catId] of categoryMap) {
    const [count] = await db
      .select({ count: sql`count(*)` })
      .from(contentItems)
      .where(eq(contentItems.categoryId, catId));
    console.log(`   ${slug}: ${(count as any).count}`);
  }

  // Verify total
  const [totalCount] = await db
    .select({ count: sql`count(*)` })
    .from(contentItems);
  console.log(`\n✅ Total articles in database: ${(totalCount as any).count}`);

  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
