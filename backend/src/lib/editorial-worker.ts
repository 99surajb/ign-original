/**
 * Zero-Manual-Work AI Editorial Worker
 *
 * Automatically ingests unseen RSS/YouTube items, rewrites them with an LLM
 * (Gemini → OpenRouter → NVIDIA → sanitized RSS fallback), and persists
 * AI-authored articles into SQLite. Runs on startup and every 30 minutes.
 */

import { sqliteDb } from './sqlite';
import { articles } from '../db/sqlite-schema';
import { fetchAndStoreRSSArticles } from './rss';

const INGEST_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_NEW_PER_RUN = 5;

interface PipelineStatus {
  lastRunAt: string | null;
  providerUsed: string | null;
  totalDbArticles: number;
  newArticlesLastRun: number;
  nextRunAt: string | null;
  lastError: string | null;
}

let pipelineStatus: PipelineStatus = {
  lastRunAt: null,
  providerUsed: null,
  totalDbArticles: 0,
  newArticlesLastRun: 0,
  nextRunAt: null,
  lastError: null,
};

let intervalTimer: NodeJS.Timeout | null = null;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

function deterministicIgnImage(slug: string): string {
  let hash = 0;
  for (let k = 0; k < slug.length; k++) {
    hash = ((hash << 5) - hash + slug.charCodeAt(k)) | 0;
  }
  const idx = Math.abs(hash) % 50 + 1;
  return `/scraped-images/img_${String(idx).padStart(2, '0')}.jpg`;
}

/**
 * LLM Provider Fallback Chain
 * Tries Gemini → OpenRouter → NVIDIA → sanitized RSS fallback
 */
async function rewriteWithLLM(
  title: string,
  excerpt: string,
  sourceUrl: string,
  category: string
): Promise<{
  title: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[];
  provider: string;
}> {
  const providers = [
    { name: 'gemini', fn: () => rewriteGemini(title, excerpt, sourceUrl, category) },
    { name: 'openrouter', fn: () => rewriteOpenRouter(title, excerpt, sourceUrl, category) },
    { name: 'nvidia', fn: () => rewriteNVIDIA(title, excerpt, sourceUrl, category) },
  ];

  for (const provider of providers) {
    try {
      const result = await provider.fn();
      return { ...result, provider: provider.name };
    } catch (err: any) {
      console.warn(`Editorial worker: ${provider.name} failed: ${err.message}`);
    }
  }

  // Fallback 3: Clean sanitized RSS text
  return {
    title,
    excerpt: excerpt || `Read more about ${title}.`,
    body: `<p>${excerpt || `Discover the latest on ${title}.`}</p><p>Source: <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">${sourceUrl}</a></p>`,
    category,
    tags: [category.toLowerCase()],
    provider: 'rss-fallback',
  };
}

async function rewriteGemini(
  title: string,
  excerpt: string,
  sourceUrl: string,
  category: string
): Promise<{ title: string; excerpt: string; body: string; category: string; tags: string[] }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const prompt = `You are an editorial writer for TORN RING, an independent gaming and entertainment news site. Rewrite the following news item in sharp, original gaming/entertainment journalism style. Zero copied sentences from the source. Zero HTML tags. Return strict JSON only.

Source title: ${title}
Source excerpt: ${excerpt}
Source URL: ${sourceUrl}
Category: ${category}

Return JSON: {"title": "...", "excerpt": "...", "body": "...", "category": "Gaming|Movies|TV|Anime|Esports|Tech|Reviews", "tags": ["tag1", "tag2"]}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 2000 },
      }),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return parseLLMResponse(text, category);
}

async function rewriteOpenRouter(
  title: string,
  excerpt: string,
  sourceUrl: string,
  category: string
): Promise<{ title: string; excerpt: string; body: string; category: string; tags: string[] }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY not configured');

  const prompt = `You are an editorial writer for TORN RING, an independent gaming and entertainment news site. Rewrite the following news item in sharp, original gaming/entertainment journalism style. Zero copied sentences from the source. Zero HTML tags. Return strict JSON only.

Source title: ${title}
Source excerpt: ${excerpt}
Source URL: ${sourceUrl}
Category: ${category}

Return JSON: {"title": "...", "excerpt": "...", "body": "...", "category": "Gaming|Movies|TV|Anime|Esports|Tech|Reviews", "tags": ["tag1", "tag2"]}`;

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': 'http://localhost:5173',
      'X-Title': 'TORN RING Editorial Worker',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.0-flash-001',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 2000,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  return parseLLMResponse(text, category);
}

async function rewriteNVIDIA(
  title: string,
  excerpt: string,
  sourceUrl: string,
  category: string
): Promise<{ title: string; excerpt: string; body: string; category: string; tags: string[] }> {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) throw new Error('NVIDIA_API_KEY not configured');

  const prompt = `You are an editorial writer for TORN RING, an independent gaming and entertainment news site. Rewrite the following news item in sharp, original gaming/entertainment journalism style. Zero copied sentences from the source. Zero HTML tags. Return strict JSON only.

Source title: ${title}
Source excerpt: ${excerpt}
Source URL: ${sourceUrl}
Category: ${category}

Return JSON: {"title": "...", "excerpt": "...", "body": "...", "category": "Gaming|Movies|TV|Anime|Esports|Tech|Reviews", "tags": ["tag1", "tag2"]}`;

  const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'meta/llama-3.1-70b-instruct',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 2000,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) throw new Error(`NVIDIA HTTP ${res.status}`);

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  return parseLLMResponse(text, category);
}

function parseLLMResponse(text: string, category: string): {
  title: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[];
} {
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    parsed = {
      title: cleaned.slice(0, 100),
      excerpt: cleaned.slice(0, 200),
      body: cleaned,
      category,
      tags: [category.toLowerCase()],
    };
  }

  return {
    title: parsed.title || title,
    excerpt: parsed.excerpt || '',
    body: parsed.body || cleaned,
    category: parsed.category || category,
    tags: Array.isArray(parsed.tags) ? parsed.tags : [category.toLowerCase()],
  };
}

async function getUnseenRSSItems(maxCount: number): Promise<Array<{
  title: string;
  slug: string;
  originalUrl: string;
  source: string;
  category: string;
  excerpt: string;
  body: string;
  imageUrl: string | undefined;
  publishedAt: string;
}>> {
  const existing = await sqliteDb.select().from(articles);
  const existingSlugs = new Set(existing.map((a: any) => a.slug));
  const existingUrls = new Set(existing.map((a: any) => a.originalUrl));

  const { fetchFeed } = await import('./rss');
  const RSS_FEEDS = [
    { name: 'IGN India', url: 'https://in.ign.com/feed.xml', category: 'gaming' },
  ];

  const unseenItems: Array<{
    title: string;
    slug: string;
    originalUrl: string;
    source: string;
    category: string;
    excerpt: string;
    body: string;
    imageUrl: string | undefined;
    publishedAt: string;
  }> = [];

  for (const source of RSS_FEEDS) {
    try {
      const items = await fetchFeed(source);
      for (const item of items) {
        if (unseenItems.length >= maxCount) break;
        const slug = item.link
          ? item.link.split('/').filter(Boolean).pop() || `rss-${Date.now()}`
          : `rss-${Date.now()}`;
        if (existingSlugs.has(slug) || existingUrls.has(item.link)) continue;

        unseenItems.push({
          title: item.title,
          slug,
          originalUrl: item.link,
          source: source.name,
          category: item.category || 'Gaming',
          excerpt: item.description || '',
          body: item.description || `Read more: ${item.link}`,
          imageUrl: item.imageUrl,
          publishedAt: item.pubDate || new Date().toISOString(),
        });
      }
    } catch (err: any) {
      console.warn(`Editorial worker: RSS fetch failed for ${source.name}: ${err.message}`);
    }
    if (unseenItems.length >= maxCount) break;
  }

  return unseenItems;
}

export async function runEditorialCycle(): Promise<PipelineStatus> {
  const startTime = new Date();
  let newArticles = 0;
  let providerUsed: string | null = null;
  let lastError: string | null = null;

  try {
    console.log('Editorial worker: Starting ingestion cycle...');

    const unseenItems = await getUnseenRSSItems(MAX_NEW_PER_RUN);

    if (unseenItems.length === 0) {
      console.log('Editorial worker: No new items to process');
    }

    for (const item of unseenItems) {
      try {
        const rewrite = await rewriteWithLLM(
          item.title,
          item.excerpt,
          item.originalUrl,
          item.category
        );
        providerUsed = rewrite.provider;

        let finalImageUrl = item.imageUrl;
        if (finalImageUrl && finalImageUrl.startsWith('http')) {
          finalImageUrl = `/api/v1/image-proxy?url=${encodeURIComponent(finalImageUrl)}`;
        }

        await sqliteDb.insert(articles).values({
          slug: item.slug,
          title: rewrite.title,
          originalUrl: item.originalUrl,
          source: item.source,
          category: rewrite.category,
          excerpt: rewrite.excerpt,
          body: rewrite.body,
          imageUrl: finalImageUrl || deterministicIgnImage(item.slug),
          score: null,
          tags: JSON.stringify(rewrite.tags),
          aiGenerated: rewrite.provider !== 'rss-fallback' ? 1 : 0,
          publishedAt: item.publishedAt,
        } as any);

        newArticles++;
        console.log(`Editorial worker: Inserted "${rewrite.title}" (provider: ${rewrite.provider})`);
      } catch (err: any) {
        console.warn(`Editorial worker: Failed to process "${item.title}": ${err.message}`);
      }
    }
  } catch (err: any) {
    lastError = err.message;
    console.error(`Editorial worker: Cycle failed: ${lastError}`);
  }

  const allArticles = await sqliteDb.select().from(articles);

  pipelineStatus = {
    lastRunAt: startTime.toISOString(),
    providerUsed,
    totalDbArticles: allArticles.length,
    newArticlesLastRun: newArticles,
    nextRunAt: new Date(Date.now() + INGEST_INTERVAL_MS).toISOString(),
    lastError,
  };

  console.log(`Editorial worker: Cycle complete. ${newArticles} new articles. Total: ${allArticles.length}`);
  return pipelineStatus;
}

export function startEditorialWorker(): void {
  runEditorialCycle().catch((err) => {
    console.error('Editorial worker: Startup cycle failed:', err.message);
  });

  if (intervalTimer) clearInterval(intervalTimer);
  intervalTimer = setInterval(() => {
    runEditorialCycle().catch((err) => {
      console.error('Editorial worker: Scheduled cycle failed:', err.message);
    });
  }, INGEST_INTERVAL_MS);
  intervalTimer.unref();

  console.log(`Editorial worker: Started. Next run in ${INGEST_INTERVAL_MS / 1000 / 60} minutes.`);
}

export function stopEditorialWorker(): void {
  if (intervalTimer) {
    clearInterval(intervalTimer);
    intervalTimer = null;
  }
}

export function getPipelineStatus(): PipelineStatus {
  return { ...pipelineStatus };
}

export async function seedBaselineArticles(): Promise<number> {
  try {
    const fs = await import('fs');
    const jsonPath = 'D:/scraped_sites/ign-everything/articles-complete.json';
    const raw = fs.readFileSync(jsonPath, 'utf-8');
    const articlesData: any[] = JSON.parse(raw);

    let inserted = 0;
    const existing = await sqliteDb.select().from(articles);
    const existingSlugs = new Set(existing.map((a: any) => a.slug));

    for (const item of articlesData) {
      const slug = item.slug || item.url?.split('/').filter(Boolean).pop() || `article-${Date.now()}`;
      if (existingSlugs.has(slug)) continue;

      const category = item.category || 'Gaming';
      const imageUrl = item.imageUrl
        ? item.imageUrl.startsWith('http')
          ? `/api/v1/image-proxy?url=${encodeURIComponent(item.imageUrl)}`
          : item.imageUrl
        : deterministicIgnImage(slug);

      await sqliteDb.insert(articles).values({
        slug,
        title: item.title,
        originalUrl: item.url || '',
        source: 'IGN India',
        category,
        excerpt: item.excerpt || '',
        body: item.body || item.excerpt || '',
        imageUrl,
        score: item.score || null,
        tags: JSON.stringify([category.toLowerCase()]),
        aiGenerated: 0,
        publishedAt: item.publishedAt || new Date().toISOString(),
      } as any);
      inserted++;
    }

    console.log(`Editorial worker: Seeded ${inserted} baseline articles into SQLite`);

    // Also seed RSS articles into SQLite for detail page access
    let rssInserted = 0;
    try {
      const { fetchFeed } = await import('./rss');
      const RSS_FEEDS = [
        { name: 'IGN India', url: 'https://in.ign.com/feed.xml', category: 'gaming' },
      ];
      for (const source of RSS_FEEDS) {
        const items = await fetchFeed(source);
        for (const item of items) {
          const slug = item.link
            ? item.link.split('/').filter(Boolean).pop() || `rss-${Date.now()}`
            : `rss-${Date.now()}`;
          if (existingSlugs.has(slug)) continue;
          const category = item.category || 'Gaming';
          const imageUrl = item.imageUrl
            ? item.imageUrl.startsWith('http')
              ? `/api/v1/image-proxy?url=${encodeURIComponent(item.imageUrl)}`
              : item.imageUrl
            : deterministicIgnImage(slug);
          await sqliteDb.insert(articles).values({
            slug,
            title: item.title,
            originalUrl: item.link,
            source: source.name,
            category,
            excerpt: item.description || '',
            body: item.description || `Read more: ${item.link}`,
            imageUrl,
            score: null,
            tags: JSON.stringify([category.toLowerCase()]),
            aiGenerated: 0,
            publishedAt: item.pubDate || new Date().toISOString(),
          } as any);
          existingSlugs.add(slug);
          rssInserted++;
        }
      }
      console.log(`Editorial worker: Seeded ${rssInserted} RSS articles into SQLite`);
    } catch (e: any) {
      console.warn(`Editorial worker: RSS seed failed: ${e.message}`);
    }

    return inserted + rssInserted;
  } catch (err: any) {
    console.warn(`Editorial worker: Baseline seed failed: ${err.message}`);
    return 0;
  }
}
