import { Router } from 'express';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index';
import { contentItems } from '../db/schema';

export const seoRouter = Router();

const SITE_URL = process.env.SITE_URL || 'http://localhost:5173';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

seoRouter.get('/sitemap.xml', async (_req, res) => {
  let rows: Array<{ slug: string; updatedAt: Date }> = [];
  try {
    rows = await db
      .select({ slug: contentItems.slug, updatedAt: contentItems.updatedAt })
      .from(contentItems)
      .where(eq(contentItems.status, 'published'))
      .orderBy(desc(contentItems.publishedAt))
      .limit(500);
  } catch {
    // Serve static routes even if DB is unavailable
  }

  const staticPaths = ['/', '/discover', '/games', '/videos', '/news', '/tech', '/anime'];
  const urls = [
    ...staticPaths.map(
      (p) => `  <url><loc>${escapeXml(`${SITE_URL}${p}`)}</loc><changefreq>hourly</changefreq></url>`
    ),
    ...rows.map(
      (r) =>
        `  <url><loc>${escapeXml(`${SITE_URL}/article/${r.slug}`)}</loc><lastmod>${r.updatedAt.toISOString()}</lastmod></url>`
    ),
  ];

  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
  );
});

seoRouter.get('/rss.xml', async (_req, res) => {
  let rows: Array<{
    slug: string;
    title: string;
    excerpt: string | null;
    publishedAt: Date | null;
  }> = [];

  try {
    rows = await db
      .select({
        slug: contentItems.slug,
        title: contentItems.title,
        excerpt: contentItems.excerpt,
        publishedAt: contentItems.publishedAt,
      })
      .from(contentItems)
      .where(eq(contentItems.status, 'published'))
      .orderBy(desc(contentItems.publishedAt))
      .limit(50);
  } catch {
    // Serve valid empty feed if DB is unavailable
  }

  const itemsXml = rows
    .map((r) => {
      const link = `${SITE_URL}/article/${r.slug}`;
      const pubDate = (r.publishedAt || new Date()).toUTCString();
      return [
        '  <item>',
        `    <title>${escapeXml(r.title)}</title>`,
        `    <link>${escapeXml(link)}</link>`,
        `    <guid>${escapeXml(link)}</guid>`,
        `    <pubDate>${pubDate}</pubDate>`,
        `    <description>${escapeXml(r.excerpt || r.title)}</description>`,
        '  </item>',
      ].join('\n');
    })
    .join('\n');

  res.type('application/rss+xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n  <title>TORN RING</title>\n  <link>${escapeXml(SITE_URL)}</link>\n  <description>Gaming News, Reviews, Guides, Entertainment &amp; Tech</description>\n${itemsXml}\n</channel>\n</rss>`
  );
});
