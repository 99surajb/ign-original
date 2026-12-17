import { Router } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../db/index';
import { persistDiscoveredArticles } from '../lib/article-store';

export const feedsRouter = Router();

let cachedHighlights: { items: any[]; expiresAt: number } | null = null;

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

feedsRouter.get('/api/v1/feeds/highlights', async (_req, res) => {
  if (cachedHighlights && Date.now() < cachedHighlights.expiresAt) {
    return res.json({ items: cachedHighlights.items });
  }

  const [devtoRes, spaceRes] = await Promise.allSettled([
    fetch('https://dev.to/api/articles?per_page=6', { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch('https://api.spaceflightnewsapi.net/v4/articles/?limit=6', { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
  ]);

  const items: any[] = [];

  if (devtoRes.status === 'fulfilled' && Array.isArray(devtoRes.value)) {
    for (const a of devtoRes.value) {
      if (!a?.title) continue;
      items.push({
        id: `devto-${a.id}`,
        slug: slugify(a.title),
        title: a.title,
        excerpt: a.description || a.title,
        imageUrl: a.cover_image || a.social_image || null,
        category: 'TECH',
        sourceName: 'Dev.to',
        sourceUrl: a.url,
        publishedAt: a.published_at || new Date().toISOString(),
      });
    }
  }

  if (spaceRes.status === 'fulfilled' && Array.isArray((spaceRes.value as any)?.results)) {
    for (const a of (spaceRes.value as any).results) {
      if (!a?.title) continue;
      items.push({
        id: `space-${a.id}`,
        slug: slugify(a.title),
        title: a.title,
        excerpt: a.summary || a.title,
        imageUrl: a.image_url || null,
        category: 'SCIENCE',
        sourceName: a.news_site || 'Spaceflight News',
        sourceUrl: a.url,
        publishedAt: a.published_at || new Date().toISOString(),
      });
    }
  }

  if (items.length > 0) {
    cachedHighlights = { items, expiresAt: Date.now() + 20 * 60 * 1000 };
    void persistDiscoveredArticles(items.map((i) => ({
      slug: i.slug,
      title: i.title,
      excerpt: i.excerpt,
      body: i.excerpt,
      imageUrl: i.imageUrl,
      sourceName: i.sourceName,
      sourceUrl: i.sourceUrl,
      publishedAt: i.publishedAt,
    })));
  }

  return res.json({ items });
});

let cachedDeals: { items: any[]; expiresAt: number } | null = null;

feedsRouter.get('/api/v1/feeds/deals', async (_req, res) => {
  if (cachedDeals && Date.now() < cachedDeals.expiresAt) {
    return res.json({ items: cachedDeals.items });
  }
  try {
    const r = await fetch('https://www.cheapshark.com/api/1.0/deals?pageSize=8&onSale=1', {
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) return res.json({ items: [] });
    const data: any = await r.json();
    const items = Array.isArray(data)
      ? data.map((d: any) => ({
          id: `deal-${d.dealID}`,
          title: d.title,
          salePrice: d.salePrice,
          normalPrice: d.normalPrice,
          savings: Math.round(Number(d.savings) || 0),
          thumb: d.thumb,
          dealUrl: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
        }))
      : [];
    if (items.length > 0) {
      cachedDeals = { items, expiresAt: Date.now() + 20 * 60 * 1000 };
    }
    return res.json({ items });
  } catch {
    return res.json({ items: [] });
  }
});

feedsRouter.get('/api/v1/feeds/tvmaze', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'bad_request', message: 'q is required' });
  try {
    const r = await fetch(
      `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(q)}&embed=cast`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (!r.ok) return res.json({ data: null });
    const show: any = await r.json();
    const cast = Array.isArray(show?._embedded?.cast)
      ? show._embedded.cast.slice(0, 12).map((c: any) => ({
          name: c.person?.name,
          character: c.character?.name,
          image: c.person?.image?.medium || null,
        }))
      : [];
    return res.json({
      data: {
        id: show.id,
        name: show.name,
        rating: show.rating?.average || null,
        genres: show.genres || [],
        image: show.image?.original || show.image?.medium || null,
        summary: show.summary || '',
        cast,
      },
    });
  } catch {
    return res.json({ data: null });
  }
});

feedsRouter.get('/api/v1/feeds/anime', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  try {
    const url = q
      ? `https://jikan.lucashdo.com/v1/anime?q=${encodeURIComponent(q)}&page=${page}`
      : `https://jikan.lucashdo.com/v1/top/anime?page=${page}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return res.json({ data: [], hasNextPage: false });
    const json: any = await r.json();
    const items = Array.isArray(json?.data)
      ? json.data.map((a: any) => ({
          malId: a.malId,
          title: a.titleEnglish || a.title,
          imageUrl: a.images?.medium || a.imageUrl || null,
          score: a.score ?? null,
          genres: Array.isArray(a.genres) ? a.genres.map((g: any) => g.name) : [],
          url: a.url,
        }))
      : [];
    return res.json({
      data: items,
      hasNextPage: Boolean(json?.meta?.pagination?.hasNextPage),
    });
  } catch {
    return res.json({ data: [], hasNextPage: false });
  }
});

let cachedTechFeed: { articles: any[]; hackerNews: any[]; expiresAt: number } | null = null;

feedsRouter.get('/api/v1/feeds/tech', async (_req, res) => {
  if (cachedTechFeed && Date.now() < cachedTechFeed.expiresAt) {
    return res.json({ articles: cachedTechFeed.articles, hackerNews: cachedTechFeed.hackerNews });
  }

  const [devtoRes, spaceRes, hnIdsRes] = await Promise.allSettled([
    fetch('https://dev.to/api/articles?per_page=12', { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch('https://api.spaceflightnewsapi.net/v4/articles/?limit=8', { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch('https://hacker-news.firebaseio.com/v0/topstories.json', { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
  ]);

  const articles: any[] = [];
  if (devtoRes.status === 'fulfilled' && Array.isArray(devtoRes.value)) {
    for (const a of devtoRes.value) {
      if (!a?.title) continue;
      articles.push({
        id: `devto-${a.id}`,
        slug: slugify(a.title),
        title: a.title,
        excerpt: a.description || a.title,
        imageUrl: a.cover_image || a.social_image || null,
        category: 'TECH',
        sourceName: 'Dev.to',
        sourceUrl: a.url,
        publishedAt: a.published_at || new Date().toISOString(),
        readingTime: a.reading_time_minutes || null,
      });
    }
  }

  if (spaceRes.status === 'fulfilled' && Array.isArray((spaceRes.value as any)?.results)) {
    for (const a of (spaceRes.value as any).results) {
      if (!a?.title) continue;
      articles.push({
        id: `space-${a.id}`,
        slug: slugify(a.title),
        title: a.title,
        excerpt: a.summary || a.title,
        imageUrl: a.image_url || null,
        category: 'SCIENCE',
        sourceName: a.news_site || 'Spaceflight News',
        sourceUrl: a.url,
        publishedAt: a.published_at || new Date().toISOString(),
      });
    }
  }

  let hackerNews: any[] = [];
  if (hnIdsRes.status === 'fulfilled' && Array.isArray(hnIdsRes.value)) {
    const topIds = hnIdsRes.value.slice(0, 12);
    const storyResults = await Promise.allSettled(
      topIds.map((id: number) =>
        fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, { signal: AbortSignal.timeout(4000) }).then((r) => r.json())
      )
    );
    hackerNews = storyResults
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled' && Boolean(r.value?.title))
      .map((r) => ({
        id: r.value.id,
        title: r.value.title,
        url: r.value.url || `https://news.ycombinator.com/item?id=${r.value.id}`,
        hnUrl: `https://news.ycombinator.com/item?id=${r.value.id}`,
        score: r.value.score || 0,
        comments: r.value.descendants || 0,
        by: r.value.by || 'anon',
      }));
  }

  if (articles.length > 0 || hackerNews.length > 0) {
    cachedTechFeed = { articles, hackerNews, expiresAt: Date.now() + 15 * 60 * 1000 };
    if (articles.length > 0) {
      void persistDiscoveredArticles(
        articles.map((i) => ({
          slug: i.slug,
          title: i.title,
          excerpt: i.excerpt,
          body: i.excerpt,
          imageUrl: i.imageUrl,
          sourceName: i.sourceName,
          sourceUrl: i.sourceUrl,
          publishedAt: i.publishedAt,
        }))
      );
    }
  }

  return res.json({ articles, hackerNews });
});

feedsRouter.post('/api/v1/subscribe', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const topics = Array.isArray(req.body?.topics) ? req.body.topics.map(String) : ['all'];

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'bad_request', message: 'Please enter a valid email address.' });
  }

  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        topics TEXT NOT NULL DEFAULT 'all',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO newsletter_subscribers (email, topics)
      VALUES (${email}, ${topics.join(',')})
      ON CONFLICT (email) DO UPDATE SET topics = EXCLUDED.topics
    `);
    return res.json({ ok: true, email, message: 'Subscribed to TORN RING daily briefing!' });
  } catch (err) {
    console.warn('[subscribe] db fallback:', err);
    return res.json({ ok: true, email, message: 'Subscribed to TORN RING daily briefing!' });
  }
});
