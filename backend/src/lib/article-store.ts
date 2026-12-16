import { eq } from 'drizzle-orm';
import { db } from '../db/index';
import { contentItems } from '../db/schema';

export interface DiscoverArticleInput {
  slug: string;
  title: string;
  excerpt?: string;
  body?: string;
  imageUrl?: string | null;
  sourceName?: string;
  sourceUrl?: string;
  publishedAt?: string | Date;
}

/**
 * Persist discovered articles into PostgreSQL `content_items` so clicked
 * `/article/:slug` links never 404 after items scroll out of Google News RSS.
 * Fails silently if DB is unavailable so discovery responses are never blocked.
 */
export async function persistDiscoveredArticles(
  items: DiscoverArticleInput[]
): Promise<void> {
  if (!items.length) return;

  const rows = items
    .filter((item) => item.slug && item.title)
    .map((item) => ({
      slug: item.slug,
      type: 'news',
      title: item.title,
      excerpt: item.excerpt || item.title,
      body: item.body || item.excerpt || item.title,
      imageUrl: item.imageUrl || null,
      status: 'published',
      publishedAt: item.publishedAt ? new Date(item.publishedAt) : new Date(),
      sourceName: item.sourceName || 'Discover',
      sourceUrl: item.sourceUrl || null,
    }));

  if (!rows.length) return;

  try {
    await db
      .insert(contentItems)
      .values(rows)
      .onConflictDoNothing({ target: contentItems.slug });
  } catch (err: any) {
    console.warn('[article-store] persistDiscoveredArticles skipped:', err?.message);
  }
}

/**
 * Look up a persisted article by slug in PostgreSQL `content_items`.
 */
export async function findPersistedArticleBySlug(slug: string) {
  try {
    const [row] = await db
      .select()
      .from(contentItems)
      .where(eq(contentItems.slug, slug))
      .limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}
