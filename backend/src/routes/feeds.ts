import { Router } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../db/index';
import { persistDiscoveredArticles } from '../lib/article-store';
import { getWatchdogReport, runWatchdogSweep } from '../lib/watchdog';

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

const cachedTechPages = new Map<number, { articles: any[]; hackerNews: any[]; expiresAt: number }>();

feedsRouter.get('/api/v1/feeds/tech', async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const cached = cachedTechPages.get(page);
  if (cached && Date.now() < cached.expiresAt) {
    return res.json({ articles: cached.articles, hackerNews: cached.hackerNews, hasMore: true });
  }

  const spaceOffset = (page - 1) * 8;
  const hnStart = (page - 1) * 12;

  const [devtoRes, spaceRes, hnIdsRes] = await Promise.allSettled([
    fetch(`https://dev.to/api/articles?per_page=12&page=${page}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://api.spaceflightnewsapi.net/v4/articles/?limit=8&offset=${spaceOffset}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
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
    const topIds = hnIdsRes.value.slice(hnStart, hnStart + 12);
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
    cachedTechPages.set(page, { articles, hackerNews, expiresAt: Date.now() + 15 * 60 * 1000 });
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

  return res.json({ articles, hackerNews, hasMore: articles.length >= 8 || hackerNews.length >= 8 });
});

const topicCache = new Map<string, { items: any[]; expiresAt: number }>();

feedsRouter.get('/api/v1/feeds/topics', async (req, res) => {
  const topic = String(req.query.topic || 'ai').toLowerCase().trim();
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const cacheKey = `${topic}:${page}`;
  const cached = topicCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return res.json({ items: cached.items, hasMore: cached.items.length >= 6 });
  }

  const items: any[] = [];
  try {
    if (topic === 'space') {
      const r = await fetch(`https://api.spaceflightnewsapi.net/v4/articles/?limit=12&offset=${(page - 1) * 12}`, {
        signal: AbortSignal.timeout(6000),
      });
      const j: any = await r.json();
      for (const a of j?.results || []) {
        items.push({
          id: `space-${a.id}`,
          slug: slugify(a.title),
          title: a.title,
          summary: a.summary || a.title,
          imageUrl: a.image_url || null,
          category: 'SPACE',
          sourceName: a.news_site || 'Spaceflight News',
          sourceUrl: a.url,
          publishedAt: a.published_at || new Date().toISOString(),
        });
      }
    } else if (topic === 'ai' || topic === 'education') {
      const tag = topic === 'ai' ? 'ai' : 'learning';
      const r = await fetch(`https://dev.to/api/articles?tag=${tag}&per_page=12&page=${page}`, {
        signal: AbortSignal.timeout(6000),
      });
      const arr: any = await r.json();
      for (const a of Array.isArray(arr) ? arr : []) {
        items.push({
          id: `devto-${a.id}`,
          slug: slugify(a.title),
          title: a.title,
          summary: a.description || a.title,
          imageUrl: a.cover_image || a.social_image || null,
          category: topic.toUpperCase(),
          sourceName: 'Dev.to',
          sourceUrl: a.url,
          publishedAt: a.published_at || new Date().toISOString(),
        });
      }
    } else if (topic === 'sports') {
      const [soccerRes, nbaRes] = await Promise.allSettled([
        fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/news?limit=8', { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
        fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/news?limit=8', { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
      ]);
      const espnArticles = [
        ...(soccerRes.status === 'fulfilled' ? (soccerRes.value as any)?.articles || [] : []),
        ...(nbaRes.status === 'fulfilled' ? (nbaRes.value as any)?.articles || [] : []),
      ];
      for (const a of espnArticles) {
        if (!a?.headline) continue;
        const img = a?.images?.[0]?.url || null;
        items.push({
          id: `espn-${a.id || slugify(a.headline)}`,
          slug: slugify(a.headline),
          title: a.headline,
          summary: a.description || a.headline,
          imageUrl: img,
          category: 'SPORTS',
          sourceName: 'ESPN',
          sourceUrl: a?.links?.web?.href || 'https://www.espn.com',
          publishedAt: a.published || new Date().toISOString(),
        });
      }
    } else {
      const sub = 'worldnews';
      const r = await fetch(`https://www.reddit.com/r/${sub}/hot.json?limit=16`, {
        headers: { 'User-Agent': 'TornRingBot/1.0' },
        signal: AbortSignal.timeout(6000),
      });
      const j: any = await r.json();
      for (const c of j?.data?.children || []) {
        const p = c?.data;
        if (!p?.title || p.stickied) continue;
        const preview = p?.preview?.images?.[0]?.source?.url?.replace(/&amp;/g, '&');
        const img = preview || (p?.thumbnail?.startsWith('http') ? p.thumbnail : null);
        items.push({
          id: `reddit-${p.id}`,
          slug: slugify(p.title),
          title: p.title,
          summary: p.selftext ? p.selftext.slice(0, 220) : `Trending in r/${sub}`,
          imageUrl: img,
          category: topic.toUpperCase(),
          sourceName: `Reddit r/${sub}`,
          sourceUrl: p.url || `https://reddit.com${p.permalink}`,
          publishedAt: new Date((p.created_utc || Date.now() / 1000) * 1000).toISOString(),
        });
      }
    }
  } catch {
    // Graceful empty return
  }

  if (items.length > 0) {
    topicCache.set(cacheKey, { items, expiresAt: Date.now() + 15 * 60 * 1000 });
    void persistDiscoveredArticles(
      items.map((i) => ({
        slug: i.slug,
        title: i.title,
        excerpt: i.summary,
        body: i.summary,
        imageUrl: i.imageUrl,
        sourceName: i.sourceName,
        sourceUrl: i.sourceUrl,
        publishedAt: i.publishedAt,
      }))
    );
  }

  return res.json({ items, hasMore: items.length >= 6 });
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

feedsRouter.get('/api/v1/watchdog/status', (_req, res) => {
  return res.json({ data: getWatchdogReport() });
});

feedsRouter.post('/api/v1/watchdog/run', async (_req, res) => {
  const result = await runWatchdogSweep();
  return res.json({ data: result });
});

const VIDEO_CATEGORY_QUERIES: Record<string, string> = {
  all: 'IGN gaming trailers reviews gameplay 2026',
  trailers: 'official game movie anime trailer 2026',
  gameplay: 'new game 4k gameplay walkthrough 2026',
  reviews: 'IGN GameSpot video game movie review',
  esports: 'Valorant CS2 League of Legends esports highlights 2026',
  tech: 'MKBHD Verge technology product review 2026',
  ai: 'artificial intelligence LLM Gemini OpenAI news 2026',
  research: 'science space research breakthrough documentary 2026',
  business: 'tech business market earnings analysis 2026',
  comics: 'Marvel DC comics manga breakdown review',
  movies: 'official movie trailer review cinema 2026',
  anime: 'anime official PV trailer Crunchyroll 2026',
  sports: 'sports highlights football NBA cricket 2026',
};

const videosFeedCache = new Map<string, { items: any[]; expiresAt: number }>();

feedsRouter.get('/api/v1/feeds/videos', async (req, res) => {
  const category = String(req.query.category || 'all').toLowerCase().trim();
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const pageSize = 12;

  let allItems: any[] = [];
  const cached = videosFeedCache.get(category);
  if (cached && Date.now() < cached.expiresAt) {
    allItems = cached.items;
  } else {
    const query = VIDEO_CATEGORY_QUERIES[category] || `${category} news review highlights`;
    try {
      const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(7000),
      });
      if (r.ok) {
        const html = await r.text();
        const regex = /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})".*?"title":\{"runs":\[\{"text":"([^"]+)"\}/g;
        const seen = new Set<string>();
        let match: RegExpExecArray | null;
        while ((match = regex.exec(html)) !== null && allItems.length < 36) {
          const videoId = match[1];
          const rawTitle = match[2]
            .replace(/\\u0026/g, '&')
            .replace(/\\"/g, '"')
            .trim();
          if (!videoId || seen.has(videoId)) continue;
          seen.add(videoId);
          allItems.push({
            id: `yt-${videoId}`,
            videoId,
            title: rawTitle,
            posterImageUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            category: { name: category.toUpperCase() },
            excerpt: `YouTube • ${category.toUpperCase()}`,
          });
        }
      }
    } catch {
      // Fall through gracefully
    }
    if (allItems.length > 0) {
      videosFeedCache.set(category, { items: allItems, expiresAt: Date.now() + 20 * 60 * 1000 });
    }
  }

  const start = (page - 1) * pageSize;
  const paged = allItems.slice(start, start + pageSize);
  return res.json({
    data: paged,
    meta: {
      page,
      total: allItems.length,
      hasMore: start + pageSize < allItems.length,
    },
  });
});

let sportsCache: { matches: any[]; news: any[]; expiresAt: number } | null = null;

feedsRouter.get('/api/v1/feeds/sports', async (_req, res) => {
  if (sportsCache && Date.now() < sportsCache.expiresAt) {
    return res.json({ matches: sportsCache.matches, news: sportsCache.news });
  }

  const scoreboardEndpoints = [
    { sport: 'Football', league: 'Premier League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
    { sport: 'Football', league: 'Champions League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard' },
    { sport: 'Basketball', league: 'NBA', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
    { sport: 'Formula 1', league: 'F1', url: 'https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard' },
    { sport: 'Tennis', league: 'ATP', url: 'https://site.api.espn.com/apis/site/v2/sports/tennis/atp/scoreboard' },
    { sport: 'Cricket', league: 'International', url: 'https://site.api.espn.com/apis/site/v2/sports/cricket/8676/scoreboard' },
  ];

  const newsEndpoints = [
    { sport: 'Football', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/news?limit=6' },
    { sport: 'Basketball', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/news?limit=6' },
    { sport: 'Formula 1', url: 'https://site.api.espn.com/apis/site/v2/sports/racing/f1/news?limit=5' },
    { sport: 'Tennis', url: 'https://site.api.espn.com/apis/site/v2/sports/tennis/atp/news?limit=5' },
  ];

  const [sbResults, newsResults] = await Promise.all([
    Promise.allSettled(
      scoreboardEndpoints.map((e) =>
        fetch(e.url, { signal: AbortSignal.timeout(5500) })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => ({ meta: e, data: j }))
      )
    ),
    Promise.allSettled(
      newsEndpoints.map((e) =>
        fetch(e.url, { signal: AbortSignal.timeout(5500) })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => ({ sport: e.sport, data: j }))
      )
    ),
  ]);

  const matches: any[] = [];
  for (const r of sbResults) {
    if (r.status !== 'fulfilled' || !r.value?.data) continue;
    const { meta, data } = r.value;
    for (const ev of data?.events || []) {
      const comp = ev?.competitions?.[0];
      const competitors = comp?.competitors || [];
      const home = competitors[0];
      const away = competitors[1];
      const state = ev?.status?.type?.state || 'pre'; // 'in' | 'pre' | 'post'
      matches.push({
        id: `espn-${meta.sport}-${ev.id}`,
        sport: meta.sport,
        league: meta.league,
        name: ev.shortName || ev.name || 'Match',
        team1: home?.team?.shortDisplayName || home?.team?.displayName || home?.athlete?.displayName || 'TBD',
        team2: away?.team?.shortDisplayName || away?.team?.displayName || away?.athlete?.displayName || 'TBD',
        logo1: home?.team?.logo || null,
        logo2: away?.team?.logo || null,
        score1: home?.score ?? null,
        score2: away?.score ?? null,
        status: state === 'in' ? 'live' : state === 'post' ? 'completed' : 'upcoming',
        statusDetail: ev?.status?.type?.shortDetail || ev?.status?.type?.description || '',
        date: ev.date || '',
        venue: comp?.venue?.fullName || '',
      });
    }
  }

  const news: any[] = [];
  for (const r of newsResults) {
    if (r.status !== 'fulfilled' || !r.value?.data) continue;
    const { sport, data } = r.value;
    for (const a of data?.articles || []) {
      if (!a?.headline) continue;
      news.push({
        id: `espn-news-${a.id || slugify(a.headline)}`,
        slug: slugify(a.headline),
        title: a.headline,
        summary: a.description || a.headline,
        imageUrl: a?.images?.[0]?.url || null,
        sport,
        sourceName: `ESPN ${sport}`,
        sourceUrl: a?.links?.web?.href || 'https://www.espn.com',
        publishedAt: a.published || new Date().toISOString(),
      });
    }
  }

  if (matches.length > 0 || news.length > 0) {
    sportsCache = { matches, news, expiresAt: Date.now() + 5 * 60 * 1000 };
    if (news.length > 0) {
      void persistDiscoveredArticles(
        news.map((i) => ({
          slug: i.slug,
          title: i.title,
          excerpt: i.summary,
          body: i.summary,
          imageUrl: i.imageUrl,
          sourceName: i.sourceName,
          sourceUrl: i.sourceUrl,
          publishedAt: i.publishedAt,
        }))
      );
    }
  }

  return res.json({ matches, news });
});
