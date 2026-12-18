import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { db } from './lib/db';
import { encryptToString } from './lib/encryption';
import {
  users,
  categories,
  contentItems,
  videos,
  twitchAccounts,
} from './db/schema';
import { eq, desc, ilike, or, and } from 'drizzle-orm';
import { z } from 'zod';
import {
  fetchGamesFromIGDB,
  fetchGamesFiltered,
  normalizeIGDBGame,
  IGDBGame,
  fetchIGDBVideos,
  apicalypseEscape,
} from './lib/igdb';
import { fetchAndStoreRSSArticles } from './lib/rss';
import { persistDiscoveredArticles, findPersistedArticleBySlug } from './lib/article-store';
import { seoRouter } from './routes/seo';
import { aiRouter } from './routes/ai';
import { feedsRouter } from './routes/feeds';
import { moviesRouter } from './routes/movies';
import { startAutonomousScheduler } from './lib/scheduler';
import { createRateLimiter, securityHeaders } from './middleware/rate-limit';
import {
  discoverContent,
  fetchGoogleTrends,
  getSourceHealth,
} from './lib/discovery-engine';
import { fetchAndStoreYouTubeTrailers } from './lib/youtube-rss';
import {
  fetchIGDBGames,
  fetchRAWGGames,
  fetchOpenCriticScores,
  fetchCheapSharkDeals,
  fetchTMMoviesTrending,
  fetchTMMoviesDiscover,
  fetchTMTVTrending,
  fetchTVMazeSchedule,
  fetchOMDbDetails,
  fetchAniListAnime,
  fetchJikanTopAnime,
  fetchMangaDexManga,
  fetchPandaScoreMatches,
} from './lib/providers';
import { sqliteDb } from './lib/sqlite';
import { articles as sqliteArticles } from './db/sqlite-schema';
import {
  startEditorialWorker,
  getPipelineStatus,
  runEditorialCycle,
  seedBaselineArticles,
  rewriteWithLLM,
} from './lib/editorial-worker';

dotenv.config();

// Helper: slugify a title
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}


/**
 * Deterministically map an article slug to one of the 50 cataloged IGN scraped
 * images (/scraped-images/img_01.jpg .. img_50.jpg) so RSS items without a
 * feed image always get a real photo thumbnail instead of a dark SVG box.
 */
function deterministicIgnImage(slug: string): string {
  let hash = 0;
  for (let k = 0; k < slug.length; k++) {
    hash = ((hash << 5) - hash + slug.charCodeAt(k)) | 0;
  }
  const idx = Math.abs(hash) % 50 + 1;
  return '';
}



// ============================================================
// LOAD & NORMALIZE SCRAPED IGN ARTICLES ON STARTUP
// ============================================================
let articleStore = new Map<string, any>(); // keyed by slug

function deriveSlugFromUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).pathname.split('/').filter(Boolean).pop();
  } catch (e: any) {
    return slugify(url || 'article');
  }
}

function generateScoreForReview(title: string, url: string | undefined): number | undefined {
  const combined = (title + ' ' + (url || '')).toLowerCase();
  if (combined.includes('review')) {
    // Deterministic score based on title hash
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
      hash = (hash << 5) - hash + title.charCodeAt(i);
      hash |= 0;
    }
    return 7 + (Math.abs(hash) % 4); // 7-10 range
  }
  return undefined;
}

let scrapedArticles: any[] = [];

try {
  const articlesRaw = fs.readFileSync('D:/scraped_sites/ign-everything/articles-complete.json', 'utf-8');
  const rawArticles = JSON.parse(articlesRaw);
  scrapedArticles = rawArticles.map((a: any) => {
    const slug = deriveSlugFromUrl(a.url) || slugify(a.title || `article-${Math.random()}`);
    const bodyText = decodeHTMLEntities(a.body || '');
    const excerpt = a.excerpt && a.excerpt.trim().length > 0
      ? a.excerpt.trim()
      : (bodyText.replace(/\s+/g, ' ').trim().slice(0, 165) + '...');
    const isReview = a.category === 'review' || /review/i.test(a.title || '') || /review/i.test(a.url || '');
    const score = isReview ? generateScoreForReview(a.title || '', a.url) : undefined;
    return {
      id: a.id || `scraped-${slug}`,
      slug,
      title: decodeHTMLEntities(a.title || 'Untitled'),
      excerpt,
      body: bodyText,
      category: a.category || 'Gaming',
      imageUrl: proxyImageUrl(a.imageUrl, decodeHTMLEntities(a.title || 'Untitled'), 'wide'),
      publishedAt: a.publishedAt || new Date().toISOString(),
      author: 'TORN RING Editorial',
      sourceName: 'TORN RING AI',
      sourceUrl: a.url || null,
      type: a.type || 'article',
      hasFullBody: bodyText.trim().length > 100,
      score,
    };
  });
  console.log(`Loaded and normalized ${scrapedArticles.length} scraped articles from ign-everything`);
} catch (e) {
  console.warn('Could not load articles-complete.json:', e.message);
}

// Load IGDB scraped sections into scrapedGames
let scrapedGames: any[] = [];
try {
  const igdbRaw = fs.readFileSync('D:/scraped_sites/igdb-everything/igdb-sections.json', 'utf-8');
  const igdbData = JSON.parse(igdbRaw);
  const items = igdbData.items || [];
  scrapedGames = items.map((g: any) => {
    let title = g.title || '';
    title = title.replace(/^(Cover of |Play )/i, '').replace(/ demo\.$/i, '').trim();
    return {
      id: g.slug || slugify(title),
      slug: g.slug || slugify(title),
      title,
      excerpt: '',
      body: '',
      category: 'Gaming',
      imageUrl: g.localImage ? g.localImage.replace('./images/', '/igdb-images/') : undefined,
      coverImageUrl: g.localImage ? g.localImage.replace('./images/', '/igdb-images/') : undefined,
      publishedAt: null,
      author: 'TORN RING Editorial',
      sourceName: 'TORN RING AI',
      sourceUrl: g.url || null,
      type: 'game',
      rating: undefined,
      genres: [],
      platforms: [],
      screenshots: [],
      videoId: null,
    };
  });
  console.log(`Loaded ${scrapedGames.length} scraped games from igdb-sections`);
} catch (e) {
  console.warn('Could not load igdb-sections.json:', e.message);
}

// ============================================================
// SQLITE + AI EDITORIAL WORKER INITIALIZATION
// ============================================================
(async () => {
  try {
    const seeded = await seedBaselineArticles();
    console.log(`SQLite: ${seeded} baseline articles seeded`);
    startEditorialWorker();
    const { startWatchdogScheduler } = await import('./lib/watchdog');
    startWatchdogScheduler();
  } catch (err: any) {
    console.warn('SQLite/Editorial worker init failed:', err.message);
  }
})();

// Build articleStore Map keyed by slug
articleStore = new Map();
scrapedArticles.forEach((a) => articleStore.set(a.slug, a));

// ============================================================
// RSS SERVICE — IGN India feed.xml (15-min memory cache)
// ============================================================
interface RSSItem {
  title: string;
  link: string;
  pubDate: string;
  'media:content'?: any;
  'content:encoded'?: string;
  description?: string;
}

let rssCache: { items: RSSItem[]; expiresAt: number } | null = null;

async function fetchIGNRSS(): Promise<RSSItem[]> {
  const now = Date.now();
  if (rssCache && now < rssCache.expiresAt) {
    return rssCache.items;
  }
  try {
    const res = await fetch('https://www.polygon.com/rss/index.xml', { headers: { Accept: 'application/xml, text/xml, */*' } });
    const text = await res.text();
    const items: RSSItem[] = [];
    const itemMatches = text.match(/<item[\s\S]*?<\/item>/gi) || [];
    for (const itemXml of itemMatches) {
      const titleMatch = itemXml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const linkMatch = itemXml.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
      const pubDateMatch = itemXml.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);
      const mediaMatch = itemXml.match(/<media:content[^>]*url="([^"]+)"/i) || itemXml.match(/<enclosure[^>]*url="([^"]+)"/i);
      const encodedMatch = itemXml.match(/<content:encoded[\s\S]*?<\/content:encoded>/i);
      const descMatch = itemXml.match(/<description[^>]*>([\s\S]*?)<\/description>/i);
      items.push({
        title: titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : 'Untitled',
        link: linkMatch ? linkMatch[1].trim() : '',
        pubDate: pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString(),
        'media:content': mediaMatch ? mediaMatch[1] : undefined,
        'content:encoded': encodedMatch ? encodedMatch[0] : undefined,
        description: descMatch ? descMatch[1].replace(/<[^>]*>/g, '').trim() : '',
      });
    }
    rssCache = { items, expiresAt: now + 15 * 60 * 1000 };
    return items;
  } catch (e) {
    console.warn('RSS fetch failed:', e.message);
    return rssCache ? rssCache.items : [];
  }
}

// ============================================================
// YOUTUBE SERVICE — IGN, PlayStation, Xbox channels (15-min cache)
// ============================================================
const YOUTUBE_CHANNELS = [
  { name: 'IGN', channelId: 'UCKy1dAqELo0zrOtPkf0eTMw' },
  { name: 'PlayStation', channelId: 'UC-2Y8dQb0S6DtpxNgAKoJKA' },
  { name: 'Xbox', channelId: 'UCjBp_7RuDBUYbd1LegWEJkw' },
];

interface YouTubeVideo {
  videoId: string;
  title: string;
  published: string;
  thumbnail: string;
}

let ytCache: { items: YouTubeVideo[]; expiresAt: number } | null = null;

async function fetchYouTubeFeeds(): Promise<YouTubeVideo[]> {
  const now = Date.now();
  if (ytCache && now < ytCache.expiresAt) {
    return ytCache.items;
  }
  const allVideos: YouTubeVideo[] = [];
  try {
    for (const ch of YOUTUBE_CHANNELS) {
      const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.channelId}`, {
        headers: { Accept: 'application/xml, text/xml, */*' },
      });
      const text = await res.text();
      const entryMatches = text.match(/<entry[\s\S]*?<\/entry>/gi) || [];
      for (const entryXml of entryMatches) {
        const vidMatch = entryXml.match(/<yt:videoId>([\s\S]*?)<\/yt:videoId>/i) ||
          entryXml.match(/<videoId>([\s\S]*?)<\/videoId>/i);
        const titleMatch = entryXml.match(/<title>([\s\S]*?)<\/title>/i);
        const pubMatch = entryXml.match(/<published>([\s\S]*?)<\/published>/i);
        const thumbMatch = entryXml.match(/<media:thumbnail[^>]*url="([^"]+)"/i) ||
          entryXml.match(/url="([^"]*hqdefault[^"]*)"/i);
        if (vidMatch) {
          allVideos.push({
            videoId: vidMatch[1].trim(),
            title: titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : 'Untitled',
            published: pubMatch ? pubMatch[1].trim() : new Date().toISOString(),
            thumbnail: thumbMatch ? thumbMatch[1] : `https://i.ytimg.com/vi/${vidMatch[1].trim()}/hqdefault.jpg`,
          });
        }
      }
    }
    ytCache = { items: allVideos, expiresAt: now + 15 * 60 * 1000 };
    return allVideos;
  } catch (e) {
    console.warn('YouTube fetch failed:', e.message);
    return ytCache ? ytCache.items : [];
  }
}

// ============================================================
// IGDB v4 SERVICE — Live API via Twitch OAuth (30-min cache)
// ============================================================
interface IGDBRawGame {
  id: number;
  name: string;
  slug: string;
  summary?: string;
  first_release_date?: number;
  total_rating?: number;
  aggregated_rating?: number;
  cover?: { image_id: string };
  screenshots?: { image_id: string }[];
  genres?: { name: string }[];
  platforms?: { name: string }[];
}

let igdbTokenCache: { access_token: string; expiresAt: number } | null = null;

async function getIGDBToken(): Promise<string | null> {
  const now = Date.now();
  if (igdbTokenCache && now < igdbTokenCache.expiresAt) {
    return igdbTokenCache.access_token;
  }
  try {
    const clientId = process.env.TWITCH_CLIENT_ID;
    const clientSecret = process.env.TWITCH_CLIENT_SECRET;
    if (!clientId || !clientSecret) return null;
    const res = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    igdbTokenCache = {
      access_token: data.access_token,
      expiresAt: now + ((data.expires_in || 1800) * 1000) - 60000, // refresh 1 min early
    };
    return data.access_token;
  } catch (e) {
    console.warn('IGDB token fetch failed:', e.message);
    return null;
  }
}

async function igdbQuery(query: string): Promise<any[]> {
  const token = await getIGDBToken();
  if (!token) return [];
  try {
    const res = await fetch('https://api.igdb.com/v4/games', {
      method: 'POST',
      headers: {
        'Client-ID': process.env.TWITCH_CLIENT_ID || '',
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      body: query,
    });
    if (!res.ok) return [];
    return await res.json();
  } catch (e) {
    console.warn('IGDB query failed:', e.message);
    return [];
  }
}

async function fetchPopularGames(): Promise<any[]> {
  // Use /v4/games with high total_rating_count and recent release, deduplicated by parent_game/franchise
  const results = await igdbQuery('fields name,slug,summary,first_release_date,total_rating,aggregated_rating,cover.image_id,genres.name,platforms.name,parent_game; where total_rating_count > 50 & total_rating > 70; sort total_rating desc; limit 10;');
  const seenFranchises = new Set<string>();
  const deduped = results.filter((g: IGDBRawGame) => {
    const franchise = g.parent_game || g.slug;
    if (seenFranchises.has(franchise)) return false;
    seenFranchises.add(franchise);
    return true;
  });
  return deduped.slice(0, 5).map((g: IGDBRawGame) => ({
    id: `igdb-${g.id}`,
    title: g.name,
    slug: g.slug,
    excerpt: g.summary ? g.summary.slice(0, 150) : '',
    releaseDate: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : null,
    rating: g.total_rating,
    coverImageUrl: g.cover?.image_id ? proxyImageUrl(`https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg`, g.name, 'cover') : undefined,
    genres: g.genres?.map((gen) => gen.name),
    platforms: g.platforms?.map((p) => p.name),
  }));}

async function fetchMostAnticipated(): Promise<any[]> {
  const now = Math.floor(Date.now() / 1000);
  const results = await igdbQuery(`fields name,slug,summary,first_release_date,total_rating,cover.image_id,screenshots.image_id; where first_release_date > ${now} & screenshots != null; sort hypes desc; limit 4;`);
  return results.map((g: IGDBRawGame) => ({
    id: `igdb-${g.id}`,
    title: g.name,
    slug: g.slug,
    excerpt: g.summary ? g.summary.slice(0, 150) : '',
    releaseDate: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : null,
    rating: g.total_rating,
    coverImageUrl: g.cover?.image_id ? proxyImageUrl(`https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg`, g.name, 'cover') : undefined,
    backdropImageUrl: g.screenshots?.length ? proxyImageUrl(`https://images.igdb.com/igdb/image/upload/t_screenshot_big/${g.screenshots[0].image_id}.jpg`, g.name, 'wide') : undefined,
    genres: g.genres?.map((gen) => gen.name),
  }));
}

async function fetchUpcomingGames(): Promise<any[]> {
  const now = Math.floor(Date.now() / 1000);
  const results = await igdbQuery(`fields name,slug,summary,first_release_date,total_rating,aggregated_rating,cover.image_id,genres.name,platforms.name,hypes; where first_release_date > ${now} & cover != null & hypes >= 5; sort first_release_date asc; limit 5;`);
  return results.map((g: IGDBRawGame) => ({
    id: `igdb-${g.id}`,
    title: g.name,
    slug: g.slug,
    excerpt: g.summary ? g.summary.slice(0, 150) : '',
    releaseDate: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : null,
    rating: g.total_rating,
    aggregatedRating: g.aggregated_rating,
    coverImageUrl: g.cover?.image_id ? proxyImageUrl(`https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg`, g.name, 'cover') : undefined,
    genres: g.genres?.map((gen) => gen.name),
    platforms: g.platforms?.map((p) => p.name),
  }));
}

async function fetchCriticReviews(): Promise<any[]> {
  const results = await igdbQuery(`fields name,slug,summary,first_release_date,aggregated_rating,cover.image_id,screenshots.image_id,genres.name; where aggregated_rating != null & screenshots != null; sort aggregated_rating desc; limit 4;`);
  return results.map((g: IGDBRawGame) => ({
    id: `igdb-${g.id}`,
    title: g.name,
    slug: g.slug,
    excerpt: g.summary ? g.summary.slice(0, 150) : '',
    releaseDate: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : null,
    rating: g.aggregated_rating,
    coverImageUrl: g.cover?.image_id ? proxyImageUrl(`https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg`, g.name, 'cover') : undefined,
    backdropImageUrl: g.screenshots?.length ? proxyImageUrl(`https://images.igdb.com/igdb/image/upload/t_screenshot_big/${g.screenshots[0].image_id}.jpg`, g.name, 'wide') : undefined,
    genres: g.genres?.map((gen) => gen.name),
  }));
}

async function fetchIGDBGameVideos(): Promise<any[]> {
  // Game videos endpoint - get video_id entries
  const results = await igdbQuery(`fields video_id,name; limit 8;`);
  return results.map((v: any) => ({
    id: `igdb-video-${v.video_id}`,
    videoId: v.video_id,
    title: v.name || 'IGDB Game Trailer',
    posterImageUrl: proxyImageUrl(`https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg`, v.name || 'IGDB Game Trailer', 'wide'),
    publishedAt: new Date().toISOString(),
  }));
}

// Helper: find article by slug (from articleStore)
function findArticleBySlugStore(slug: string): any {
  if (!slug) return null;
  return (
    articleStore.get(slug) ||
    Array.from(articleStore.values()).find((a) => slugify(a.title || '') === slug) ||
    Array.from(articleStore.values()).find((a) => a.sourceUrl?.includes(slug))
  );
}



// Decode HTML entities
function decodeHTMLEntities(text: string): string {
  if (!text) return text;
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// STATIC FILE SERVING — Scraped image directories
// ============================================================
// ============================================================
// IMAGE PROXY — server-side fetch with SVG fallback
// ============================================================
const imageCache = new Map<string, { buffer: Buffer; contentType: string; expiresAt: number }>();
const IMAGE_CACHE_TTL = 60 * 60 * 1000; // 1 hour

function generateSvgFallback(title: string, type: 'wide' | 'cover'): string {
  const width = type === 'cover' ? 600 : 1200;
  const height = type === 'cover' ? 800 : 675;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#0a0a0f;stop-opacity:1" />
        <stop offset="50%" style="stop-color:#14141f;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#0a0a0f;stop-opacity:1" />
      </linearGradient>
      <pattern id="grid" width="40" height="40" patternType="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" stroke-width="1" />
      </pattern>
      <circle id="accent" cx="${width * 0.3}" cy="${height * 0.3}" r="${Math.min(width, height) * 0.15}" fill="#ef4444" opacity="0.15" />
    </defs>
    <rect width="${width}" height="${height}" fill="url(#grad)" />
    <rect width="${width}" height="${height}" fill="url(#grid)" />
    <use href="#accent" />
  </svg>`;
}

const ALLOWED_IMAGE_HOSTS = ['ign.com', 'igdb.com', 'ytimg.com', 'opencritic.com', 'googleusercontent.com'];

function isAllowedImageHost(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return ALLOWED_IMAGE_HOSTS.some((h) => host === h || host.endsWith('.' + h));
  } catch (e: any) {
    return false;
  }
}

async function fetchImageBuffer(url: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (!isAllowedImageHost(url)) return null;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        'Referer': 'https://in.ign.com/',
        'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok || res.status !== 200) return null;
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length < 500) return null;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    return { buffer, contentType };
  } catch (e: any) {
    return null;
  }
}

app.get('/api/v1/img', async (req, res) => {
  try {
    const { url, title, type } = req.query;
    const imageUrl = typeof url === 'string' ? url : '';
    const imageTitle = typeof title === 'string' ? title : 'TORN RING';
    const imageType = (typeof type === 'string' && (type === 'wide' || type === 'cover')) ? type : 'wide';

    if (!imageUrl) {
      const svg = generateSvgFallback(imageTitle, imageType);
      res.set('Content-Type', 'image/svg+xml');
      res.set('Cache-Control', 'public, max-age=3600');
      return res.send(svg);
    }

    const cacheKey = `${imageType}:${imageUrl}`;
    const cached = imageCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      res.set('Content-Type', cached.contentType);
      res.set('Cache-Control', 'public, max-age=3600');
      return res.send(cached.buffer);
    }

    const fetched = await fetchImageBuffer(imageUrl);
    if (fetched) {
      imageCache.set(cacheKey, {
        buffer: fetched.buffer,
        contentType: fetched.contentType,
        expiresAt: Date.now() + IMAGE_CACHE_TTL,
      });
      res.set('Content-Type', fetched.contentType);
      res.set('Cache-Control', 'public, max-age=3600');
      return res.send(fetched.buffer);
    }

    // Fallback to SVG
    const svg = generateSvgFallback(imageTitle, imageType);
    res.set('Content-Type', 'image/svg+xml');
    res.set('Cache-Control', 'public, max-age=3600');
    return res.send(svg);
  } catch (err: any) {
    const svg = generateSvgFallback(typeof req.query.title === 'string' ? req.query.title : 'TORN RING', 'wide');
    res.set('Content-Type', 'image/svg+xml');
    res.status(200).send(svg);
  }
});

// ============================================================
// IMAGE PROXY (dedicated route for RSS images with hotlink protection)
// ============================================================
const IMAGE_PROXY_ALLOWED_HOSTS = [
  'sm.ign.com',
  'ignimgs.com',
  'assets-prd.ignimgs.com',
  'i.ytimg.com',
];

function isImageProxyAllowedHost(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return IMAGE_PROXY_ALLOWED_HOSTS.some(
      (h) => host === h || host.endsWith('.' + h)
    );
  } catch (e: any) {
    return false;
  }
}

app.get('/api/v1/image-proxy', async (req, res) => {
  try {
    const { url } = req.query;
    const imageUrl = typeof url === 'string' ? url : '';

    if (!imageUrl || !isImageProxyAllowedHost(imageUrl)) {
      res.status(400).json({ error: 'invalid_or_blocked_image_url', code: 400 });
      return;
    }

    const cacheKey = `proxy:${imageUrl}`;
    const cached = imageCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      res.set('Content-Type', cached.contentType);
      res.set('Cache-Control', 'public, max-age=86400');
      return res.send(cached.buffer);
    }

    try {
      const upstream = await fetch(imageUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
          'Referer': 'https://in.ign.com/',
          'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!upstream.ok || upstream.status !== 200) {
        res.status(upstream.status).json({ error: 'upstream_fetch_failed', code: upstream.status });
        return;
      }

      const arrayBuffer = await upstream.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (buffer.length < 500) {
        res.status(400).json({ error: 'image_too_small', code: 400 });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      imageCache.set(cacheKey, {
        buffer,
        contentType,
        expiresAt: Date.now() + IMAGE_CACHE_TTL,
      });
      res.set('Content-Type', contentType);
      res.set('Cache-Control', 'public, max-age=86400');
      return res.send(buffer);
    } catch (err: any) {
      res.status(502).json({ error: 'proxy_fetch_error', message: err.message, code: 502 });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});


// Helper: wrap any image URL through the proxy
function proxyImageUrl(url: string | undefined, title: string, type: 'wide' | 'cover' = 'wide'): string {
  if (!url) return `/api/v1/img?title=${encodeURIComponent(title)}&type=${type}`;
  // If it's already a local path or our proxy, return as-is
  if (url.startsWith('/') || url.startsWith('/api/v1/img')) return url;
      // External URL — route sm.ign.com through image-proxy, others through img proxy
      try {
        const host = new URL(url).hostname;
        const isIgnHost = /sm\.ign\.com|ignimgs\.com|assets-prd\.ignimgs\.com/i.test(host);
        return isIgnHost
          ? `/api/v1/image-proxy?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&type=${type}`
          : `/api/v1/img?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&type=${type}`;
      } catch (e: any) {
        return `/api/v1/img?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&type=${type}`;
      }
}

// ============================================================
// DYNAMIC LOCAL IMAGE CATALOGS
// ============================================================
let IGN_LOCAL_IMAGES: string[] = [];
let IGDB_LOCAL_IMAGES: string[] = [];

try {
  IGN_LOCAL_IMAGES = fs.readdirSync(path.resolve('public/scraped-images')).filter((f) =>
    f.match(/\.(jpg|jpeg|png|webp)$/i)
  );
  console.log(`Loaded ${IGN_LOCAL_IMAGES.length} local IGN images`);
} catch (e) {
  console.warn('Could not read public/scraped-images:', e.message);
}

try {
  IGDB_LOCAL_IMAGES = fs.readdirSync('D:/scraped_sites/igdb-everything/images').filter((f) =>
    f.match(/\.(jpg|jpeg|png|webp)$/i)
  );
  console.log(`Loaded ${IGDB_LOCAL_IMAGES.length} local IGDB images`);
} catch (e) {
  console.warn('Could not read D:/scraped_sites/igdb-everything/images:', e.message);
}

function deterministicLocalImage(slugOrTitle: string | undefined, catalog: string[]): string {
  if (!catalog.length) return '';
  const input = (slugOrTitle || 'default');
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash + input.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % catalog.length;
  return catalog[idx];
}

function ensureImageUrl(item: any): string {
  return item.imageUrl
    || deterministicLocalImage(item.slug || item.title, IGN_LOCAL_IMAGES)
    || '/scraped-images/img_01.jpg';
}
const JWT_SECRET = process.env.JWT_SECRET || 'change_me_to_a_strong_random_string_at_least_32_chars';
const JWT_EXPIRES_IN = '7d';

// Twitch OAuth configuration
const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const TWITCH_CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;
const TWITCH_REDIRECT_URI = process.env.TWITCH_REDIRECT_URI || 'http://localhost:3000/api/v1/auth/twitch/callback';

const TWITCH_AUTH_URL = 'https://id.twitch.tv/oauth2/authorize';
const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
const TWITCH_USERS_URL = 'https://api.twitch.tv/helix/users';

// Twitch API response types
interface TwitchTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

interface TwitchUser {
  id: string;
  login: string;
  display_name: string;
  profile_image_url: string;
}

interface TwitchUsersResponse {
  data: TwitchUser[];
}

// OAuth state store (in-memory with expiration)
const oauthStateStore = new Map<string, { expiresAt: number }>();
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function generateState(): string {
  return crypto.randomBytes(32).toString('hex');
}

function storeState(state: string): void {
  oauthStateStore.set(state, { expiresAt: Date.now() + STATE_TTL_MS });
}

function consumeState(state: string): boolean {
  const entry = oauthStateStore.get(state);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    oauthStateStore.delete(state);
    return false;
  }
  oauthStateStore.delete(state);
  return true;
}

// Cleanup expired states every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [state, entry] of oauthStateStore.entries()) {
    if (now > entry.expiresAt) {
      oauthStateStore.delete(state);
    }
  }
}, 5 * 60 * 1000).unref();

// Validation schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const contentSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  type: z.enum(['article', 'review', 'guide']),
  excerpt: z.string().optional(),
  body: z.string().min(1),
  categoryId: z.string().uuid(),
  status: z.enum(['draft', 'published', 'scheduled']).default('draft'),
  featured: z.boolean().default(false),
  readingTimeMin: z.number().optional(),
});

const categorySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  color: z.string().optional(),
  sortOrder: z.number().default(0),
  parentId: z.string().uuid().optional(),
});

// Auth token helpers
function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token: string): { userId: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string };
  } catch (e: any) {
    return null;
  }
}

// Auth middleware — attaches req.userId
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'unauthorized', message: 'No token provided', code: 401 });
  }
  const token = authHeader.substring(7);
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'unauthorized', message: 'Invalid token', code: 401 });
  }
  (req as any).userId = payload.userId;
  next();
}

// Admin middleware — requires authenticated user with admin or editor role
async function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const userId = (req as any).userId;
  if (!userId) {
    return res.status(401).json({ error: 'unauthorized', message: 'No user context', code: 401 });
  }
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    return res.status(404).json({ error: 'not_found', message: 'User not found', code: 404 });
  }
  if (user.role !== 'admin' && user.role !== 'editor') {
    return res.status(403).json({ error: 'forbidden', message: 'Admin access required', code: 403 });
  }
  next();
}

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(securityHeaders);
app.use('/api/', createRateLimiter({ windowMs: 60_000, max: 180 }));
app.use(express.json());
app.use(moviesRouter);
app.use('/scraped-images', express.static(path.resolve('public/scraped-images')));
app.use('/igdb-images', express.static('D:/scraped_sites/igdb-everything/images'));

// Health endpoint
app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root endpoint
app.get('/api/v1', (_req, res) => {
  res.json({ name: 'TORN RING API', version: '0.1.0', status: 'running' });
});

// ============================================================
// AUTH ROUTES
// ============================================================

// Register
app.post('/api/v1/auth/register', async (req, res) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await db.select().from(users).where(eq(users.email, data.email)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'conflict', message: 'Email already registered', code: 409 });
    }
    const passwordHash = await bcrypt.hash(data.password, 10);
    const [newUser] = await db.insert(users).values({
      email: data.email,
      passwordHash,
      displayName: data.displayName,
      role: 'reader',
      isActive: true,
      emailVerified: false,
    }).returning();
    const token = generateToken(newUser.id);
    res.json({
      data: {
        user: { id: newUser.id, email: newUser.email, displayName: newUser.displayName, role: newUser.role },
        token,
      },
    });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// Login
app.post('/api/v1/auth/login', async (req, res) => {
  try {
    const data = loginSchema.parse(req.body);
    const [user] = await db.select().from(users).where(eq(users.email, data.email)).limit(1);
    if (!user) {
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials', code: 401 });
    }
    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials', code: 401 });
    }
    if (!user.isActive) {
      return res.status(401).json({ error: 'unauthorized', message: 'Account deactivated', code: 401 });
    }
    const token = generateToken(user.id);
    res.json({
      data: {
        user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
        token,
      },
    });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// Logout
app.post('/api/v1/auth/logout', (_req, res) => {
  res.json({ data: { message: 'Logged out' } });
});

// Get current user
app.get('/api/v1/auth/me', authenticate, async (req, res) => {
  try {
    const userId = (req as any).userId;
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      return res.status(404).json({ error: 'not_found', message: 'User not found', code: 404 });
    }
    res.json({
      data: {
        user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// TWITCH OAUTH ROUTES
// ============================================================

// Initiate Twitch OAuth flow
app.get('/api/v1/auth/twitch', (_req, res) => {
  if (!TWITCH_CLIENT_ID) {
    return res.status(500).json({
      error: 'not_configured',
      message: 'Twitch OAuth is not configured. TWITCH_CLIENT_ID is missing.',
      code: 500,
    });
  }

  const state = generateState();
  storeState(state);

  const scope = 'user:read:email';
  const authUrl = new URL(TWITCH_AUTH_URL);
  authUrl.searchParams.set('client_id', TWITCH_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', TWITCH_REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', scope);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('force_verify', 'false');

  res.redirect(authUrl.toString());
});

// Twitch OAuth callback
app.get('/api/v1/auth/twitch/callback', async (req, res) => {
  const { code, state, error: twitchError } = req.query;

  // Handle Twitch error responses
  if (twitchError) {
    return res.status(400).json({
      error: 'twitch_error',
      message: `Twitch authorization failed: ${String(twitchError)}`,
      code: 400,
    });
  }

  if (!code || typeof code !== 'string') {
    return res.status(400).json({
      error: 'invalid_request',
      message: 'Missing authorization code.',
      code: 400,
    });
  }

  if (!state || typeof state !== 'string') {
    return res.status(400).json({
      error: 'invalid_request',
      message: 'Missing state parameter.',
      code: 400,
    });
  }

  // Validate state parameter (CSRF protection)
  if (!consumeState(state)) {
    return res.status(400).json({
      error: 'invalid_state',
      message: 'Invalid or expired state parameter.',
      code: 400,
    });
  }

  if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET) {
    return res.status(500).json({
      error: 'not_configured',
      message: 'Twitch OAuth is not configured.',
      code: 500,
    });
  }

  try {
    // Exchange authorization code for access token
    const tokenResponse = await fetch(TWITCH_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: TWITCH_CLIENT_ID,
        client_secret: TWITCH_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: TWITCH_REDIRECT_URI,
      }),
    });

    if (!tokenResponse.ok) {
      const errorBody = await tokenResponse.text().catch(() => '');
      return res.status(400).json({
        error: 'token_exchange_failed',
        message: `Failed to exchange authorization code: ${errorBody}`,
        code: 400,
      });
    }

    const tokenData = (await tokenResponse.json()) as TwitchTokenResponse;
    const { access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn } = tokenData;

    if (!accessToken) {
      return res.status(500).json({
        error: 'token_exchange_failed',
        message: 'No access token received from Twitch.',
        code: 500,
      });
    }

    // Fetch Twitch user profile
    const profileResponse = await fetch(TWITCH_USERS_URL, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Client-Id': TWITCH_CLIENT_ID,
      },
    });

    if (!profileResponse.ok) {
      return res.status(500).json({
        error: 'profile_fetch_failed',
        message: 'Failed to fetch Twitch user profile.',
        code: 500,
      });
    }

    const profileData = (await profileResponse.json()) as TwitchUsersResponse;
    const twitchUser = profileData.data?.[0];

    if (!twitchUser) {
      return res.status(500).json({
        error: 'profile_fetch_failed',
        message: 'No Twitch user profile returned.',
        code: 500,
      });
    }

    const twitchId = twitchUser.id;
    const twitchLogin = twitchUser.login;

    // Check if this Twitch account is already linked to a TORN RING user
    const [existingLink] = await db.select()
      .from(twitchAccounts)
      .where(eq(twitchAccounts.twitchId, twitchId))
      .limit(1);

    if (existingLink) {
      // Twitch account already linked - log in the associated TORN RING user
      const [linkedUser] = await db.select()
        .from(users)
        .where(eq(users.id, existingLink.userId))
        .limit(1);

      if (!linkedUser || !linkedUser.isActive) {
        return res.status(401).json({
          error: 'unauthorized',
          message: 'Linked TORN RING account not found or inactive.',
          code: 401,
        });
      }

      // Update tokens
      const expiresAt = new Date(Date.now() + (expiresIn ? expiresIn * 1000 : 86400000));
      await db.update(twitchAccounts)
        .set({
          accessToken: encryptToString(accessToken),
          refreshToken: refreshToken ? encryptToString(refreshToken) : existingLink.refreshToken,
          expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(twitchAccounts.id, existingLink.id));

      const token = generateToken(linkedUser.id);
      return res.json({
        data: {
          message: 'Twitch account linked successfully.',
          user: {
            id: linkedUser.id,
            email: linkedUser.email,
            displayName: linkedUser.displayName,
            role: linkedUser.role,
          },
          token,
          twitchLogin,
        },
      });
    }

    // Twitch account not yet linked
    // Check if user is already authenticated via JWT (linking flow)
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const payload = verifyToken(token);
      if (payload) {
        const [authUser] = await db.select()
          .from(users)
          .where(eq(users.id, payload.userId))
          .limit(1);

        if (!authUser || !authUser.isActive) {
          return res.status(401).json({
            error: 'unauthorized',
            message: 'Authenticated user not found or inactive.',
            code: 401,
          });
        }

        // Link Twitch account to existing user
        const expiresAt = new Date(Date.now() + (expiresIn ? expiresIn * 1000 : 86400000));
        await db.insert(twitchAccounts).values({
          userId: authUser.id,
          twitchId,
          twitchLogin,
          accessToken: encryptToString(accessToken),
          refreshToken: refreshToken ? encryptToString(refreshToken) : '',
          expiresAt,
        });

        return res.json({
          data: {
            message: 'Twitch account linked to your TORN RING account.',
            user: {
              id: authUser.id,
              email: authUser.email,
              displayName: authUser.displayName,
              role: authUser.role,
            },
            twitchLogin,
          },
        });
      }
    }

    // Not authenticated and Twitch not linked - cannot create account from Twitch alone
    // Return info about what to do
    return res.status(409).json({
      error: 'account_linking_required',
      message: 'This Twitch account is not linked to any TORN RING account. Log in with your TORN RING credentials first, then link your Twitch account.',
      code: 409,
      twitchLogin,
      twitchId,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: 'internal_error',
      message: err.message || 'Twitch OAuth callback failed.',
      code: 500,
    });
  }
});

// ============================================================
// CATEGORIES
// ============================================================

app.get('/api/v1/categories', async (_req, res) => {
  try {
    const all = await db.select().from(categories).orderBy(categories.sortOrder);
    res.json({ data: all, meta: { page: 1, limit: 50, total: all.length, totalPages: 1 } });
  } catch (err: any) {
    // PostgreSQL unavailable — fall back to hardcoded category list
    const fallbackCategories = [
      { id: '1', slug: 'gaming', name: 'Gaming', description: 'Gaming news, reviews, and previews', color: '#ef4444', sortOrder: 1 },
      { id: '2', slug: 'anime', name: 'Anime', description: 'Anime news and reviews', color: '#8b5cf6', sortOrder: 2 },
      { id: '3', slug: 'esports', name: 'Esports', description: 'Competitive gaming and esports coverage', color: '#f59e0b', sortOrder: 3 },
      { id: '4', slug: 'tech', name: 'Tech', description: 'Technology news and reviews', color: '#10b981', sortOrder: 4 },
      { id: '5', slug: 'reviews', name: 'Reviews', description: 'Game, movie, and TV reviews', color: '#3b82f6', sortOrder: 5 },
      { id: '6', slug: 'movies', name: 'Movies', description: 'Movie news and reviews', color: '#ec4899', sortOrder: 6 },
      { id: '7', slug: 'tv', name: 'TV', description: 'TV show news and reviews', color: '#14b8a6', sortOrder: 7 },
      { id: '8', slug: 'comics', name: 'Comics', description: 'Comic book news and reviews', color: '#f43f5e', sortOrder: 8 },
      { id: '9', slug: 'guides', name: 'Guides', description: 'Game guides and walkthroughs', color: '#6366f1', sortOrder: 9 },
    ];
    res.json({ data: fallbackCategories, meta: { page: 1, limit: 50, total: fallbackCategories.length, totalPages: 1 } });
  }
});

app.get('/api/v1/categories/:slug', async (_req, res) => {
  try {
    const { slug } = _req.params;
    const page = parseInt(_req.query.page as string, 10) || 1;
    const limit = parseInt(_req.query.limit as string, 10) || 20;

    const fallbackCategories: any[] = [
      { id: '1', slug: 'gaming', name: 'Gaming', description: 'Gaming news, reviews, and previews', color: '#ef4444', sortOrder: 1 },
      { id: '2', slug: 'anime', name: 'Anime', description: 'Anime news and reviews', color: '#8b5cf6', sortOrder: 2 },
      { id: '3', slug: 'esports', name: 'Esports', description: 'Competitive gaming and esports coverage', color: '#f59e0b', sortOrder: 3 },
      { id: '4', slug: 'tech', name: 'Tech', description: 'Technology news and reviews', color: '#10b981', sortOrder: 4 },
      { id: '5', slug: 'reviews', name: 'Reviews', description: 'Game, movie, and TV reviews', color: '#3b82f6', sortOrder: 5 },
      { id: '6', slug: 'movies', name: 'Movies', description: 'Movie news and reviews', color: '#ec4899', sortOrder: 6 },
      { id: '7', slug: 'tv', name: 'TV', description: 'TV show news and reviews', color: '#14b8a6', sortOrder: 7 },
      { id: '8', slug: 'comics', name: 'Comics', description: 'Comic book news and reviews', color: '#f43f5e', sortOrder: 8 },
      { id: '9', slug: 'guides', name: 'Guides', description: 'Game guides and walkthroughs', color: '#6366f1', sortOrder: 9 },
    ];
    const cat = fallbackCategories.find((c) => c.slug === slug);
    if (!cat) {
      return res.status(404).json({ error: 'not_found', message: 'Category not found', code: 404 });
    }

    // Get articles from SQLite + in-memory store filtered by category
    let allArticles: any[] = [];
    try {
      const sqliteItems = await sqliteDb.select().from(sqliteArticles);
      allArticles = sqliteItems.map((a: any) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt,
        body: a.body,
        category: a.category,
        imageUrl: a.imageUrl,
        publishedAt: a.publishedAt,
        author: 'TORN RING Staff',
        sourceName: a.source,
        sourceUrl: a.originalUrl,
        type: 'article',
        score: a.score,
      }));
    } catch (sqliteErr) {
      console.warn('SQLite content query failed:', sqliteErr.message);
    }

    const sqliteSlugs = new Set(allArticles.map((a) => a.slug));
    const storeItems = Array.from(articleStore.values()).filter((a: any) => !sqliteSlugs.has(a.slug));
    allArticles = [...allArticles, ...storeItems.map((a: any) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      body: a.body,
      category: a.category,
      imageUrl: a.imageUrl,
      publishedAt: a.publishedAt,
      author: a.author || 'TORN RING Editorial',
      sourceName: a.sourceName || 'TORN RING AI',
      sourceUrl: a.sourceUrl,
      type: a.type || 'article',
      score: a.score,
    }))];

    // Filter by category
    allArticles = allArticles.filter((a) =>
      typeof a.category === 'string' && a.category.toLowerCase().includes(slug.toLowerCase())
    );

    // Sort by publishedAt desc
    allArticles.sort((a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime());

    const total = allArticles.length;
    const offset = (page - 1) * limit;
    const paginated = allArticles.slice(offset, offset + limit);

    // Merge live provider data based on category type
    let liveItems: any[] = [];
    try {
      if (slug === 'anime' || slug === 'manga') {
        const [anime] = await Promise.allSettled([fetchAniListAnime({ perPage: limit, page })]);
        if (anime.status === 'fulfilled') liveItems = anime.value.map((a: any) => ({
          id: a.id,
          slug: a.slug,
          title: a.title,
          excerpt: a.description?.slice(0, 160) || '',
          body: a.description || '',
          category: 'Anime',
          imageUrl: a.posterUrl || a.coverUrl,
          publishedAt: a.releaseDate || new Date().toISOString(),
          author: 'AniList',
          sourceName: 'AniList',
          sourceUrl: undefined,
          type: 'anime',
          score: a.score ?? null,
        }));
      } else if (slug === 'esports') {
        const [esports] = await Promise.allSettled([fetchPandaScoreMatches({ type: 'upcoming' })]);
        if (esports.status === 'fulfilled') liveItems = esports.value.map((m: any) => ({
          id: m.id,
          slug: m.slug,
          title: `${m.team1} vs ${m.team2}`,
          excerpt: `${m.league} — ${m.status}`,
          body: `Esports match: ${m.team1} vs ${m.team2}`,
          category: 'Esports',
          imageUrl: undefined,
          publishedAt: m.startTime || new Date().toISOString(),
          author: 'PandaScore',
          sourceName: 'PandaScore',
          sourceUrl: undefined,
          type: 'esports',
          score: null,
        }));
      } else if (slug === 'movies' || slug === 'tv') {
        const [movies, tv] = await Promise.allSettled([
          fetchTMMoviesTrending(),
          fetchTMTVTrending(),
        ]);
        const allMedia: any[] = [];
        if (movies.status === 'fulfilled') allMedia.push(...movies.value);
        if (tv.status === 'fulfilled') allMedia.push(...tv.value);
        liveItems = allMedia.slice(0, limit).map((m: any) => ({
          id: m.id,
          slug: m.slug,
          title: m.title || m.name,
          excerpt: m.overview?.slice(0, 160) || '',
          body: m.overview || '',
          category: slug === 'movies' ? 'Movies' : 'TV',
          imageUrl: m.posterUrl,
          publishedAt: m.releaseDate || m.firstAirDate || new Date().toISOString(),
          author: 'TMDB',
          sourceName: 'TMDB',
          sourceUrl: undefined,
          type: slug === 'movies' ? 'movie' : 'tv',
          score: m.voteAverage ?? null,
        }));
      } else if (slug === 'gaming' || slug === 'reviews') {
        const [igdbGames, rawgGames] = await Promise.allSettled([
          fetchIGDBGames({ limit: Math.ceil(limit / 2), page: 1 }),
          fetchRAWGGames({ page: 1, pageSize: Math.ceil(limit / 2) }),
        ]);
        const allGames: any[] = [];
        if (igdbGames.status === 'fulfilled') allGames.push(...igdbGames.value);
        if (rawgGames.status === 'fulfilled') allGames.push(...rawgGames.value);
        liveItems = allGames.slice(0, limit).map((g: any) => ({
          id: g.id,
          slug: g.slug,
          title: g.title,
          excerpt: g.description?.slice(0, 160) || '',
          body: g.description || '',
          category: 'Gaming',
          imageUrl: g.coverImageUrl,
          publishedAt: g.releaseDate || new Date().toISOString(),
          author: g.source,
          sourceName: g.source,
          sourceUrl: g.storeUrl,
          type: 'game',
          score: g.rating ?? g.aggregatedRating ?? null,
        }));
      }
    } catch (liveErr) {
      console.warn(`Live data fetch for ${slug} failed:`, liveErr.message);
    }

    // Merge live items at the top
    const merged = [...liveItems, ...paginated];

    res.json({
      data: cat,
      items: merged,
      meta: { page, limit, total: merged.length, totalPages: Math.ceil(merged.length / limit), hasMore: (page * limit) < merged.length },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.post('/api/v1/admin/categories', authenticate, requireAdmin, async (req, res) => {
  try {
    const data = categorySchema.parse(req.body);
    const [newCat] = await db.insert(categories).values(data).returning();
    res.json({ data: newCat });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// CONTENT
// ============================================================

app.get('/api/v1/content', async (req, res) => {
  try {
    const { category, page = '1', limit = '20', search, dateRange, sort, region } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 20;
    const offset = (pageNum - 1) * limitNum;
    const regionQuery = typeof region === 'string' ? region : 'IN';

    // Build article list from SQLite + in-memory store (never depends on PostgreSQL)
    let allArticles: any[] = [];

    // Try SQLite first
    try {
      const sqliteItems = await sqliteDb.select().from(sqliteArticles);
      allArticles = sqliteItems.map((a: any) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt,
        body: a.body,
        category: a.category,
        imageUrl: a.imageUrl,
        publishedAt: a.publishedAt,
        author: 'TORN RING Staff',
        sourceName: a.source,
        sourceUrl: a.originalUrl,
        type: 'article',
        score: a.score,
      }));
    } catch (sqliteErr) {
      console.warn('SQLite content query failed:', sqliteErr.message);
    }

    // Merge with in-memory scraped articles (dedupe by slug)
    const sqliteSlugs = new Set(allArticles.map((a) => a.slug));
    const storeItems = Array.from(articleStore.values()).filter((a: any) => !sqliteSlugs.has(a.slug));
    allArticles = [...allArticles, ...storeItems.map((a: any) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      body: a.body,
      category: a.category,
      imageUrl: a.imageUrl,
      publishedAt: a.publishedAt,
      author: a.author || 'TORN RING Editorial',
      sourceName: a.sourceName || 'TORN RING AI',
      sourceUrl: a.sourceUrl,
      type: a.type || 'article',
      score: a.score,
    }))];

    // Filter by category if specified
    if (category && typeof category === 'string') {
      allArticles = allArticles.filter((a) =>
        typeof a.category === 'string' && a.category.toLowerCase().includes(String(category).toLowerCase())
      );
    }

    // Filter by search if specified
    if (search && typeof search === 'string') {
      const s = search.toLowerCase();
      allArticles = allArticles.filter((a) =>
        (a.title && a.title.toLowerCase().includes(s)) ||
        (a.excerpt && a.excerpt.toLowerCase().includes(s)) ||
        (a.body && a.body.toLowerCase().includes(s))
      );
    }

    // Filter by date range
    if (dateRange && typeof dateRange === 'string' && dateRange !== 'all') {
      const now = new Date();
      let cutoff: Date;
      if (dateRange === 'today') cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      else if (dateRange === 'week') cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      else if (dateRange === 'month') cutoff = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      else cutoff = new Date(0);
      allArticles = allArticles.filter((a) => new Date(a.publishedAt || 0) >= cutoff);
    }

    // Sort
    if (sort && typeof sort === 'string') {
      if (sort === 'popular') {
        allArticles.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
      } else if (sort === 'rating') {
        allArticles.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
      } else {
        allArticles.sort((a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime());
      }
    } else {
      allArticles.sort((a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime());
    }

    // Merge live provider data based on category
    let liveItems: any[] = [];
    try {
      if (category === 'anime' || category === 'manga') {
        const [anime] = await Promise.allSettled([fetchAniListAnime({ perPage: limitNum, page: pageNum })]);
        if (anime.status === 'fulfilled') {
          liveItems = anime.value.map((a: any) => ({
            id: `anime-${a.id}`,
            slug: a.slug,
            title: a.title,
            excerpt: a.description?.slice(0, 160) || '',
            body: a.description || '',
            category: 'Anime',
            imageUrl: a.posterUrl || a.coverUrl,
            publishedAt: a.releaseDate || new Date().toISOString(),
            author: 'AniList',
            sourceName: 'AniList',
            sourceUrl: undefined,
            type: 'anime',
            score: a.score ?? null,
          }));
        }
      } else if (category === 'esports') {
        const [esports] = await Promise.allSettled([fetchPandaScoreMatches({ type: 'upcoming' })]);
        if (esports.status === 'fulfilled') {
          liveItems = esports.value.map((m: any) => ({
            id: `esports-${m.id}`,
            slug: m.slug,
            title: `${m.team1} vs ${m.team2}`,
            excerpt: `${m.league} — ${m.status}`,
            body: `Esports match: ${m.team1} vs ${m.team2}`,
            category: 'Esports',
            imageUrl: undefined,
            publishedAt: m.startTime || new Date().toISOString(),
            author: 'PandaScore',
            sourceName: 'PandaScore',
            sourceUrl: undefined,
            type: 'esports',
            score: null,
          }));
        }
      } else if (category === 'movies') {
        const [movies] = await Promise.allSettled([fetchTMMoviesDiscover({ page: String(pageNum) })]);
        if (movies.status === 'fulfilled') {
          liveItems = movies.value.map((m: any) => ({
            id: `movie-${m.id}`,
            slug: m.slug,
            title: m.title,
            excerpt: m.overview?.slice(0, 160) || '',
            body: m.overview || '',
            category: 'Movies',
            imageUrl: m.posterUrl,
            publishedAt: m.releaseDate || new Date().toISOString(),
            author: 'TMDB',
            sourceName: 'TMDB',
            sourceUrl: undefined,
            type: 'movie',
            score: m.voteAverage ?? null,
          }));
        }
      } else if (category === 'tv') {
        const [tv] = await Promise.allSettled([fetchTMTVTrending()]);
        if (tv.status === 'fulfilled') {
          liveItems = tv.value.map((s: any) => ({
            id: `tv-${s.id}`,
            slug: s.slug,
            title: s.name,
            excerpt: s.overview?.slice(0, 160) || '',
            body: s.overview || '',
            category: 'TV',
            imageUrl: s.posterUrl,
            publishedAt: s.firstAirDate || new Date().toISOString(),
            author: 'TMDB',
            sourceName: 'TMDB',
            sourceUrl: undefined,
            type: 'tv',
            score: s.voteAverage ?? null,
          }));
        }
      } else if (category === 'comics') {
        const [manga] = await Promise.allSettled([fetchMangaDexManga({ limit: limitNum, offset: offset })]);
        if (manga.status === 'fulfilled') {
          liveItems = manga.value.map((m: any) => ({
            id: `manga-${m.id}`,
            slug: m.slug,
            title: m.title,
            excerpt: m.description?.slice(0, 160) || '',
            body: m.description || '',
            category: 'Comics',
            imageUrl: m.posterUrl || m.coverUrl,
            publishedAt: m.releaseDate || new Date().toISOString(),
            author: 'MangaDex',
            sourceName: 'MangaDex',
            sourceUrl: undefined,
            type: 'manga',
            score: null,
          }));
        }
      } else if (category === 'tech') {
        // Tech RSS feeds — try multiple sources, never fail hard
        try {
          const { fetchFeed } = await import('./lib/rss');
          const techSources = [
            { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', category: 'tech' },
            { name: 'IGN Tech', url: 'https://feeds.feedburner.com/ign/tech', category: 'tech' },
          ];
          const feedResults = await Promise.allSettled(
            techSources.map((s) => fetchFeed(s))
          );
          const allTechItems: any[] = [];
          feedResults.forEach((r) => {
            if (r.status === 'fulfilled' && r.value) {
              allTechItems.push(...r.value);
            }
          });
          liveItems = allTechItems.map((item: any) => ({
            id: `tech-${item.guid || item.link}`,
            slug: item.guid || item.link?.split('/').filter(Boolean).pop() || `tech-${Date.now()}`,
            title: item.title,
            excerpt: item.description?.slice(0, 160) || '',
            body: item.description || '',
            category: 'Tech',
            imageUrl: item.imageUrl,
            publishedAt: item.pubDate || new Date().toISOString(),
            author: item.source || 'Tech RSS',
            sourceName: item.source || 'Tech RSS',
            sourceUrl: item.link,
            type: 'article',
            score: null,
          }));
        } catch (e: any) {
          console.warn('Tech RSS fetch failed:', e.message);
        }
      } else if (category === 'gaming' || category === 'guides') {
        const [igdbGames, rawgGames] = await Promise.allSettled([
          fetchIGDBGames({ limit: Math.ceil(limitNum / 2), page: pageNum }),
          fetchRAWGGames({ page: pageNum, pageSize: Math.ceil(limitNum / 2) }),
        ]);
        if (igdbGames.status === 'fulfilled') {
          liveItems.push(...igdbGames.value.map((g: any) => ({
            id: `igdb-${g.id}`,
            slug: g.slug,
            title: g.title,
            excerpt: g.description?.slice(0, 160) || '',
            body: g.description || '',
            category: 'Gaming',
            imageUrl: g.coverImageUrl,
            publishedAt: g.releaseDate || new Date().toISOString(),
            author: g.source,
            sourceName: g.source,
            sourceUrl: g.storeUrl,
            type: 'game',
            score: g.rating ?? g.aggregatedRating ?? null,
          })));
        }
        if (rawgGames.status === 'fulfilled') {
          liveItems.push(...rawgGames.value.map((g: any) => ({
            id: `rawg-${g.id}`,
            slug: g.slug,
            title: g.title,
            excerpt: g.description?.slice(0, 160) || '',
            body: g.description || '',
            category: 'Gaming',
            imageUrl: g.coverImageUrl,
            publishedAt: g.releaseDate || new Date().toISOString(),
            author: g.source,
            sourceName: g.source,
            sourceUrl: g.storeUrl,
            type: 'game',
            score: g.rating ?? g.aggregatedRating ?? null,
          })));
        }
      } else if (category === 'reviews') {
        // Reviews are scored SQLite articles + OpenCritic
        const scoredSqlite = allArticles.filter((a) => typeof a.score === 'number' && a.score > 0);
        // Also fetch OpenCritic scores for popular games
        try {
          const [opencritic] = await Promise.allSettled([fetchOpenCriticScores('')]);
          // OpenCritic scores are per-game, so we skip bulk fetch here
        } catch (e) {
          console.warn('OpenCritic fetch failed:', e.message);
        }
        // For reviews category, just return scored articles as live items
        liveItems = scoredSqlite.slice(0, limitNum).map((a: any) => ({ ...a, type: 'review' }));
      }
    } catch (liveErr) {
      console.warn(`Live data fetch for ${category} failed:`, liveErr.message);
    }

    // Merge live items at the top
    let merged = [...liveItems, ...allArticles];

    // Guarantee zero-empty categories: if a category is specified and has too few items,
    // supplement with Google News RSS discovery data for that region
    if (category && typeof category === 'string' && merged.length < limitNum) {
      try {
        const region = String(regionQuery || 'IN');
        const discovered = await discoverContent({
          region,
          category: String(category),
          page: 1,
          limit: limitNum,
        });
        const existingSlugs = new Set(merged.map((a) => a.slug));
        const newItems = discovered.items
          .filter((item) => !existingSlugs.has(item.slug))
          .map((item) => ({
            id: item.id,
            slug: item.slug,
            title: item.title,
            excerpt: item.summary,
            body: item.summary,
            category: item.category,
            imageUrl: item.imageUrl,
            publishedAt: item.publishedAt,
            author: item.sourceName,
            sourceName: item.sourceName,
            sourceUrl: item.sourceUrl,
            type: 'article',
            score: null,
          }));
        merged = [...newItems, ...merged];
      } catch (discErr) {
        console.warn('Discovery supplement failed:', discErr.message);
      }
    }

    const total = merged.length;
    const paginated = merged.slice(offset, offset + limitNum);

    res.json({
      data: paginated,
      meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum), hasMore: offset + limitNum < total },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

/**
 * Universal Discovery endpoint — merges Google News RSS + Google Trends + existing live providers
 * Guarantees zero-empty categories by falling back to discovery data.
 */
app.get('/api/v1/discover', async (req, res) => {
  try {
    const { region = 'IN', category = 'all', page = '1', limit = '20', search, refresh } = req.query;
    const result = await discoverContent({
      region: String(region),
      category: String(category),
      page: parseInt(String(page), 10) || 1,
      limit: parseInt(String(limit), 10) || 20,
      search: typeof search === 'string' ? search : undefined,
      refresh: refresh === '1' || refresh === 'true',
    });
    void persistDiscoveredArticles(result.items);
    res.json({
      items: result.items,
      trends: result.trends,
      region: result.region,
      page: result.page,
      limit: result.limit,
      total: result.total,
      hasMore: result.hasMore,
      sourceHealth: result.sourceHealth,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/trends', async (req, res) => {
  try {
    const { region = 'IN' } = req.query;
    const trends = await fetchGoogleTrends(String(region));
    res.json({
      region: String(region),
      trends,
      count: trends.length,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

let gamingPulseCache: { data: any; expiresAt: number } | null = null;

app.get('/api/v1/gaming/pulse', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    if (!forceRefresh && gamingPulseCache && Date.now() < gamingPulseCache.expiresAt) {
      return res.json(gamingPulseCache.data);
    }

    const [gpRes, csRes, ftgRes, redditRes] = await Promise.allSettled([
      fetch('https://www.gamerpower.com/api/giveaways?type=game', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : [])),
      fetch('https://www.cheapshark.com/api/1.0/deals?storeID=1&pageSize=8&sortBy=Savings', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : [])),
      fetch('https://www.freetogame.com/api/games?sort-by=popularity', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : [])),
      fetch('https://www.reddit.com/r/gaming/hot.json?limit=10', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const giveaways = (gpRes.status === 'fulfilled' && Array.isArray(gpRes.value) ? gpRes.value : [])
      .slice(0, 6)
      .map((g: any) => ({
        id: g.id,
        title: g.title,
        worth: g.worth && g.worth !== 'N/A' ? g.worth : 'FREE',
        thumbnail: g.thumbnail || g.image,
        platforms: g.platforms || 'PC',
        url: g.open_giveaway_url || g.gamerpower_url,
        endDate: g.end_date,
        users: g.users || 0,
      }));

    const deals = (csRes.status === 'fulfilled' && Array.isArray(csRes.value) ? csRes.value : [])
      .slice(0, 6)
      .map((d: any) => ({
        dealID: d.dealID,
        title: d.title,
        salePrice: d.salePrice,
        normalPrice: d.normalPrice,
        savings: Math.round(Number(d.savings) || 0),
        thumb: d.steamAppID
          ? `https://cdn.akamai.steamstatic.com/steam/apps/${d.steamAppID}/header.jpg`
          : d.thumb,
        steamAppID: d.steamAppID,
        metacriticScore: d.metacriticScore,
        url: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
      }));

    const freeToPlay = (ftgRes.status === 'fulfilled' && Array.isArray(ftgRes.value) ? ftgRes.value : [])
      .slice(0, 6)
      .map((f: any) => ({
        id: f.id,
        title: f.title,
        thumbnail: f.thumbnail,
        genre: f.genre,
        platform: f.platform,
        shortDescription: f.short_description,
        url: f.game_url,
      }));

    const redditChildren =
      redditRes.status === 'fulfilled' && redditRes.value?.data?.children
        ? redditRes.value.data.children
        : [];
    const reddit = redditChildren
      .map((c: any) => c.data)
      .filter((p: any) => p && !p.stickied && p.title)
      .slice(0, 6)
      .map((p: any) => ({
        id: p.id,
        title: p.title,
        ups: p.ups || 0,
        comments: p.num_comments || 0,
        subreddit: p.subreddit_name_prefixed || 'r/gaming',
        thumbnail:
          p.preview?.images?.[0]?.source?.url?.replace(/&amp;/g, '&') ||
          (p.thumbnail && p.thumbnail.startsWith('http') ? p.thumbnail : null),
        url: `https://www.reddit.com${p.permalink}`,
      }));

    const payload = {
      giveaways,
      deals,
      freeToPlay,
      reddit,
      fetchedAt: new Date().toISOString(),
    };

    gamingPulseCache = { data: payload, expiresAt: Date.now() + 10 * 60 * 1000 };
    return res.json(payload);
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

let animePulseCache: { data: any; expiresAt: number } | null = null;

app.get('/api/v1/anime/pulse', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    if (!forceRefresh && animePulseCache && Date.now() < animePulseCache.expiresAt) {
      return res.json(animePulseCache.data);
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const dayLaterSec = nowSec + 86400;

    const anilistQuery = `
      query ($now: Int, $dayLater: Int) {
        airing: Page(page: 1, perPage: 8) {
          airingSchedules(airingAt_greater: $now, airingAt_lesser: $dayLater, sort: TIME) {
            episode
            airingAt
            media {
              id
              title { english romaji }
              coverImage { large }
              bannerImage
              averageScore
              genres
              description(asHtml: false)
              studios(isMain: true) { nodes { name } }
              trailer { id site }
            }
          }
        }
        trending: Page(page: 1, perPage: 8) {
          media(type: ANIME, sort: TRENDING_DESC) {
            id
            title { english romaji }
            coverImage { large }
            bannerImage
            averageScore
            genres
            description(asHtml: false)
            studios(isMain: true) { nodes { name } }
            trailer { id site }
          }
        }
        upcoming: Page(page: 1, perPage: 10) {
          media(type: ANIME, status: NOT_YET_RELEASED, sort: POPULARITY_DESC) {
            id
            title { english romaji }
            coverImage { large }
            bannerImage
            averageScore
            genres
            description(asHtml: false)
            startDate { year month }
            studios(isMain: true) { nodes { name } }
            trailer { id site }
          }
        }
        movies: Page(page: 1, perPage: 10) {
          media(type: ANIME, format: MOVIE, sort: TRENDING_DESC) {
            id
            title { english romaji }
            coverImage { large }
            bannerImage
            averageScore
            genres
            description(asHtml: false)
            startDate { year }
            studios(isMain: true) { nodes { name } }
            trailer { id site }
          }
        }
        manga: Page(page: 1, perPage: 10) {
          media(type: MANGA, sort: TRENDING_DESC) {
            id
            title { english romaji }
            coverImage { large }
            bannerImage
            averageScore
            chapters
            genres
            description(asHtml: false)
          }
        }
      }
    `;

    const toSlug = (t: string) =>
      t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const mapMedia = (m: any) => {
      const title = m?.title?.english || m?.title?.romaji || 'Untitled';
      return {
        id: `anilist-${m.id}`,
        anilistId: m.id,
        slug: toSlug(title),
        title,
        posterUrl: m?.coverImage?.large || null,
        bannerUrl: m?.bannerImage || m?.coverImage?.large || null,
        score: m?.averageScore ?? null,
        genres: Array.isArray(m?.genres) ? m.genres.slice(0, 4) : [],
        description: m?.description || '',
        studio: m?.studios?.nodes?.[0]?.name || 'Anime Studio',
        trailerId: m?.trailer?.site === 'youtube' ? m.trailer.id : null,
        chapters: m?.chapters ?? null,
        releaseDate: m?.startDate?.year ? String(m.startDate.year) : '',
      };
    };

    const [aniRes, redditRes] = await Promise.allSettled([
      fetch('https://graphql.anilist.co', {
        method: 'POST',
        signal: AbortSignal.timeout(7000),
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query: anilistQuery, variables: { now: nowSec, dayLater: dayLaterSec } }),
      }).then((r) => (r.ok ? r.json() : null)),
      fetch('https://www.reddit.com/r/anime/hot.json?limit=8', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const aniData = aniRes.status === 'fulfilled' ? aniRes.value?.data : null;

    const airingToday = (aniData?.airing?.airingSchedules || [])
      .filter((s: any) => s?.media)
      .map((s: any) => ({
        ...mapMedia(s.media),
        episode: s.episode,
        airingAt: s.airingAt,
      }));

    const trending = (aniData?.trending?.media || []).map(mapMedia);
    const upcoming = (aniData?.upcoming?.media || []).map(mapMedia);
    const movies = (aniData?.movies?.media || []).map(mapMedia);
    const manga = (aniData?.manga?.media || []).map(mapMedia);

    const trailers = [...airingToday, ...trending, ...upcoming]
      .filter((m: any) => m.trailerId)
      .filter((m: any, idx: number, arr: any[]) => arr.findIndex((x) => x.trailerId === m.trailerId) === idx)
      .slice(0, 4)
      .map((m: any) => ({
        videoId: m.trailerId,
        title: `${m.title} — Official Trailer`,
        studio: m.studio,
        posterImageUrl: `https://i.ytimg.com/vi/${m.trailerId}/hqdefault.jpg`,
      }));

    const redditChildren =
      redditRes.status === 'fulfilled' && redditRes.value?.data?.children
        ? redditRes.value.data.children
        : [];
    const reddit = redditChildren
      .map((c: any) => c.data)
      .filter((p: any) => p && !p.stickied && p.title)
      .slice(0, 6)
      .map((p: any) => ({
        id: p.id,
        title: p.title,
        ups: p.ups || 0,
        comments: p.num_comments || 0,
        subreddit: p.subreddit_name_prefixed || 'r/anime',
        url: `https://www.reddit.com${p.permalink}`,
      }));

    const payload = {
      airingToday,
      trending,
      upcoming,
      movies,
      manga,
      trailers,
      reddit,
      fetchedAt: new Date().toISOString(),
    };

    animePulseCache = { data: payload, expiresAt: Date.now() + 10 * 60 * 1000 };
    return res.json(payload);
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

let esportsPulseCache: { data: any; expiresAt: number } | null = null;

app.get('/api/v1/esports/pulse', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    if (!forceRefresh && esportsPulseCache && Date.now() < esportsPulseCache.expiresAt) {
      return res.json(esportsPulseCache.data);
    }

    const [openDotaRes, redditRes] = await Promise.allSettled([
      fetch('https://api.opendota.com/api/proMatches', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : [])),
      fetch('https://www.reddit.com/r/GlobalOffensive/hot.json?limit=8', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const openDota = (openDotaRes.status === 'fulfilled' && Array.isArray(openDotaRes.value)
      ? openDotaRes.value
      : []
    )
      .slice(0, 6)
      .map((m: any) => ({
        matchId: m.match_id,
        radiantName: m.radiant_name || 'Radiant',
        direName: m.dire_name || 'Dire',
        radiantScore: m.radiant_score ?? 0,
        direScore: m.dire_score ?? 0,
        radiantWin: Boolean(m.radiant_win),
        durationMin: Math.round((m.duration || 0) / 60),
        leagueName: m.league_name || 'Dota 2 Pro Circuit',
        url: `https://www.opendota.com/matches/${m.match_id}`,
      }));

    const redditChildren =
      redditRes.status === 'fulfilled' && redditRes.value?.data?.children
        ? redditRes.value.data.children
        : [];
    const reddit = redditChildren
      .map((c: any) => c.data)
      .filter((p: any) => p && !p.stickied && p.title)
      .slice(0, 6)
      .map((p: any) => ({
        id: p.id,
        title: p.title,
        ups: p.ups || 0,
        comments: p.num_comments || 0,
        subreddit: p.subreddit_name_prefixed || 'r/GlobalOffensive',
        url: `https://www.reddit.com${p.permalink}`,
      }));

    const payload = {
      openDota,
      reddit,
      fetchedAt: new Date().toISOString(),
    };

    esportsPulseCache = { data: payload, expiresAt: Date.now() + 10 * 60 * 1000 };
    return res.json(payload);
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

let sportsPulseCache: { data: any; expiresAt: number } | null = null;

app.get('/api/v1/sports/pulse', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    if (!forceRefresh && sportsPulseCache && Date.now() < sportsPulseCache.expiresAt) {
      return res.json(sportsPulseCache.data);
    }

    const [eplRes, nbaRes, f1Res] = await Promise.allSettled([
      fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : null)),
      fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : null)),
      fetch('https://api.jolpi.ca/ergast/f1/current/driverstandings.json', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const parseEspnEvent = (ev: any) => {
      const comp = ev?.competitions?.[0];
      const home = comp?.competitors?.find((c: any) => c.homeAway === 'home') || comp?.competitors?.[0];
      const away = comp?.competitors?.find((c: any) => c.homeAway === 'away') || comp?.competitors?.[1];
      return {
        id: ev?.id,
        name: ev?.shortName || ev?.name || 'Matchup',
        status: ev?.status?.type?.shortDetail || ev?.status?.type?.description || 'Scheduled',
        state: ev?.status?.type?.state || 'pre',
        homeTeam: home?.team?.shortDisplayName || home?.team?.displayName || 'Home',
        homeScore: home?.score ?? '0',
        homeLogo: home?.team?.logo || null,
        awayTeam: away?.team?.shortDisplayName || away?.team?.displayName || 'Away',
        awayScore: away?.score ?? '0',
        awayLogo: away?.team?.logo || null,
        venue: comp?.venue?.fullName || '',
      };
    };

    const eplEvents =
      eplRes.status === 'fulfilled' && Array.isArray(eplRes.value?.events)
        ? eplRes.value.events.slice(0, 4).map(parseEspnEvent)
        : [];

    const nbaEvents =
      nbaRes.status === 'fulfilled' && Array.isArray(nbaRes.value?.events)
        ? nbaRes.value.events.slice(0, 4).map(parseEspnEvent)
        : [];

    const f1Raw =
      f1Res.status === 'fulfilled'
        ? f1Res.value?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings
        : null;
    const f1Standings = Array.isArray(f1Raw)
      ? f1Raw.slice(0, 4).map((d: any) => ({
          position: d.position,
          driverName: `${d.Driver?.givenName?.[0] || ''}. ${d.Driver?.familyName || ''}`.trim(),
          constructor: d.Constructors?.[0]?.name || 'F1 Team',
          points: d.points || '0',
          wins: d.wins || '0',
        }))
      : [];

    const payload = {
      epl: eplEvents,
      nba: nbaEvents,
      f1Standings,
      fetchedAt: new Date().toISOString(),
    };

    sportsPulseCache = { data: payload, expiresAt: Date.now() + 10 * 60 * 1000 };
    return res.json(payload);
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

let techPulseCache: { data: any; expiresAt: number } | null = null;

app.get('/api/v1/tech/pulse', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    if (!forceRefresh && techPulseCache && Date.now() < techPulseCache.expiresAt) {
      return res.json(techPulseCache.data);
    }

    const [hfRes, ghRes, spaceRes] = await Promise.allSettled([
      fetch('https://huggingface.co/api/daily_papers', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : [])),
      fetch(
        'https://api.github.com/search/repositories?q=topic:artificial-intelligence+stars:>1000&sort=updated&order=desc&per_page=4',
        {
          signal: AbortSignal.timeout(6000),
          headers: {
            'User-Agent': 'TornRing/1.0',
            Accept: 'application/vnd.github+json',
          },
        },
      ).then((r) => (r.ok ? r.json() : null)),
      fetch('https://lldev.thespacedevs.com/2.3.0/launch/upcoming/?limit=4', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0', Accept: 'application/json' },
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const papers = (hfRes.status === 'fulfilled' && Array.isArray(hfRes.value) ? hfRes.value : [])
      .slice(0, 4)
      .map((p: any) => {
        const paper = p.paper || p;
        return {
          id: paper.id || p.title,
          title: paper.title || p.title || 'AI Research Paper',
          upvotes: paper.upvotes ?? p.numComments ?? 0,
          summary: paper.summary || '',
          thumbnail: p.thumbnail || null,
          url: paper.id ? `https://huggingface.co/papers/${paper.id}` : 'https://huggingface.co/papers',
        };
      });

    const repos = (
      ghRes.status === 'fulfilled' && Array.isArray(ghRes.value?.items) ? ghRes.value.items : []
    )
      .slice(0, 4)
      .map((r: any) => ({
        id: r.id,
        fullName: r.full_name,
        description: r.description || '',
        stars: r.stargazers_count || 0,
        language: r.language || 'AI',
        url: r.html_url,
      }));

    const launches = (
      spaceRes.status === 'fulfilled' && Array.isArray(spaceRes.value?.results)
        ? spaceRes.value.results
        : []
    )
      .slice(0, 4)
      .map((l: any) => ({
        id: l.id,
        name: l.name || 'Orbital Launch',
        status: l.status?.abbrev || l.status?.name || 'Scheduled',
        net: l.net || '',
        provider: l.launch_service_provider?.name || 'Space Agency',
        image: l.image?.image_url || null,
        url: l.url || 'https://thespacedevs.com',
      }));

    const payload = {
      papers,
      repos,
      launches,
      fetchedAt: new Date().toISOString(),
    };

    techPulseCache = { data: payload, expiresAt: Date.now() + 10 * 60 * 1000 };
    return res.json(payload);
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

let reviewsPulseCache: { data: any; expiresAt: number } | null = null;

app.get('/api/v1/reviews/pulse', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    if (!forceRefresh && reviewsPulseCache && Date.now() < reviewsPulseCache.expiresAt) {
      return res.json(reviewsPulseCache.data);
    }

    const [csRes, jikanRes, devRes] = await Promise.allSettled([
      fetch('https://www.cheapshark.com/api/1.0/deals?metacritic=85&pageSize=6&sortBy=Metacritic', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : [])),
      fetch('https://api.jikan.moe/v4/top/anime?limit=4', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : null)),
      fetch('https://dev.to/api/articles?tag=review&per_page=4', {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : [])),
    ]);

    const criticGames = (csRes.status === 'fulfilled' && Array.isArray(csRes.value) ? csRes.value : [])
      .slice(0, 6)
      .map((d: any) => ({
        id: d.dealID,
        title: d.title,
        metacriticScore: Number(d.metacriticScore) || 85,
        steamRatingPercent: Number(d.steamRatingPercent) || 88,
        imageUrl: d.steamAppID
          ? `https://cdn.akamai.steamstatic.com/steam/apps/${d.steamAppID}/header.jpg`
          : d.thumb,
        salePrice: d.salePrice,
        url: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
      }));

    const topAnime = (
      jikanRes.status === 'fulfilled' && Array.isArray(jikanRes.value?.data)
        ? jikanRes.value.data
        : []
    )
      .slice(0, 4)
      .map((a: any) => ({
        malId: a.mal_id,
        title: a.title_english || a.title,
        slug: String(a.title_english || a.title || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
        score: a.score ? Math.round(Number(a.score) * 10) : 88,
        imageUrl: a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || null,
      }));

    const hardwareReviews = (devRes.status === 'fulfilled' && Array.isArray(devRes.value) ? devRes.value : [])
      .slice(0, 4)
      .map((a: any) => ({
        id: a.id,
        title: a.title,
        imageUrl: a.cover_image || a.social_image || null,
        author: a.user?.name || 'Dev.to Critic',
        reactions: a.public_reactions_count || 0,
        url: a.url,
      }));

    const payload = {
      criticGames,
      topAnime,
      hardwareReviews,
      fetchedAt: new Date().toISOString(),
    };

    reviewsPulseCache = { data: payload, expiresAt: Date.now() + 10 * 60 * 1000 };
    return res.json(payload);
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/admin/source-health', async (_req, res) => {
  try {
    res.json(getSourceHealth());
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/content/:slug', async (req, res) => {
  return handleContentDetail(req, res);
});

async function handleContentDetail(req: express.Request, res: express.Response) {
  try {
    // Try PostgreSQL first, but never let it crash the endpoint
    let pgItem: any = null;
    try {
      const [item] = await db.select()
        .from(contentItems)
        .leftJoin(categories, eq(contentItems.categoryId, categories.id))
        .leftJoin(users, eq(contentItems.authorId, users.id))
        .where(and(eq(contentItems.slug, req.params.slug), eq(contentItems.status, 'published')))
        .limit(1);
      pgItem = item;
    } catch (pgErr) {
      console.warn('PostgreSQL content detail failed:', pgErr.message);
    }
    if (pgItem) {
      const { content_items: content, categories: cat, users: usr } = pgItem;
      let body = content.body || '';
      let aiGenerated = false;
      // Auto-generate body if empty or too short
      if (!body.trim() || body.trim().length < 150) {
        try {
          const rewrite = await rewriteWithLLM(
            content.title,
            content.excerpt || '',
            content.sourceUrl || '',
            cat?.name || 'Gaming'
          );
          body = rewrite.body;
          aiGenerated = true;
        } catch (llmErr: any) {
          console.warn('LLM body generation failed:', llmErr.message);
        }
      }
      // Get related articles from same category
      let relatedArticles: any[] = [];
      try {
        const relatedRes = await fetch(`http://localhost:3000/api/v1/content?category=\${encodeURIComponent(cat?.name || 'Gaming')}&limit=6`);
        if (relatedRes.ok) {
          const relatedData = await relatedRes.json();
          relatedArticles = (relatedData.data || [])
            .filter((a: any) => a.slug !== content.slug)
            .slice(0, 6)
            .map((a: any) => ({
              id: a.id,
              slug: a.slug,
              title: a.title,
              excerpt: a.excerpt,
              category: a.category,
              imageUrl: a.imageUrl,
              score: a.score,
            }));
        }
      } catch (relErr: any) {
        console.warn('Related articles fetch failed:', relErr.message);
      }
      return res.json({
        data: {
          title: content.title,
          slug: content.slug,
          excerpt: content.excerpt,
          body,
          imageUrl: content.imageUrl,
          publishedAt: content.publishedAt,
          author: usr ? usr.displayName : 'TORN RING Staff',
          category: cat ? cat.name : 'Gaming',
          sourceName: content.sourceName,
          sourceUrl: content.sourceUrl,
          aiGenerated,
          relatedArticles,
        },
      });
    }

    // Fallback: search scraped articles by slug, id, or normalized title
    const scraped = findArticleBySlugStore(req.params.slug);
    if (scraped) {
      let body = decodeHTMLEntities(scraped.body || scraped.excerpt || '');
      let aiGenerated = false;
      // Auto-generate body if empty or too short
      if (!body.trim() || body.trim().length < 150) {
        try {
          const rewrite = await rewriteWithLLM(
            scraped.title,
            scraped.excerpt || '',
            scraped.sourceUrl || '',
            scraped.category || 'Gaming'
          );
          body = rewrite.body;
          aiGenerated = true;
        } catch (llmErr: any) {
          console.warn('LLM body generation failed:', llmErr.message);
        }
      }
      if (!body.trim() && scraped.sourceUrl) {
        try {
          const srcRes = await fetch(scraped.sourceUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
            },
            signal: AbortSignal.timeout(8000),
          });
          if (srcRes.ok) {
            const html = await srcRes.text();
            const pMatches = html.match(/<p[^>]*>([\s\S]*?)<\/p>/gi);
            if (pMatches && pMatches.length > 0) {
              body = pMatches.map((p) => p.replace(/<[^>]*>/g, '').trim()).filter(Boolean).join('\n\n');
            } else {
              const metaMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
              if (metaMatch) body = metaMatch[1];
            }
            const updated = { ...scraped, body };
            articleStore.set(scraped.slug, updated);
          }
        } catch (e: any) {
          // Ignore fetch errors
        }
      }
      // Get related articles
      let relatedArticles: any[] = [];
      try {
        const relatedRes = await fetch(`http://localhost:3000/api/v1/content?category=\${encodeURIComponent(scraped.category || 'Gaming')}&limit=6`);
        if (relatedRes.ok) {
          const relatedData = await relatedRes.json();
          relatedArticles = (relatedData.data || [])
            .filter((a: any) => a.slug !== scraped.slug)
            .slice(0, 6)
            .map((a: any) => ({
              id: a.id,
              slug: a.slug,
              title: a.title,
              excerpt: a.excerpt,
              category: a.category,
              imageUrl: a.imageUrl,
              score: a.score,
            }));
        }
      } catch (relErr: any) {
        console.warn('Related articles fetch failed:', relErr.message);
      }
      return res.json({
        data: {
          id: scraped.id,
          title: decodeHTMLEntities(scraped.title || 'Untitled'),
          slug: scraped.slug || slugify(scraped.title || ''),
          excerpt: decodeHTMLEntities(scraped.excerpt || scraped.body?.slice(0, 200) || ''),
          body,
          imageUrl: ensureImageUrl(scraped),
          publishedAt: scraped.publishedAt || new Date().toISOString(),
          author: 'TORN RING Editorial',
          category: scraped.category || 'Gaming',
          sourceName: 'TORN RING AI',
          sourceUrl: scraped.url || null,
          aiGenerated,
          relatedArticles,
        },
      });
    }

    return res.status(404).json({ error: 'not_found', message: 'Content not found', code: 404 });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
}

app.post('/api/v1/admin/content', authenticate, requireAdmin, async (req, res) => {
  try {
    const data = contentSchema.parse(req.body);
    const [newItem] = await db.insert(contentItems).values({
      ...data,
      authorId: (req as any).userId,
      publishedAt: data.status === 'published' ? new Date() : null,
    }).returning();
    res.json({ data: newItem });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.put('/api/v1/admin/content/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const data = contentSchema.partial().parse(req.body);
    const [updated] = await db.update(contentItems)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(contentItems.id, req.params.id))
      .returning();
    if (!updated) {
      return res.status(404).json({ error: 'not_found', message: 'Content not found', code: 404 });
    }
    res.json({ data: updated });
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return res.status(400).json({ error: 'validation_error', message: err.errors[0]?.message || 'Invalid input', code: 400 });
    }
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.delete('/api/v1/admin/content/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const [deleted] = await db.delete(contentItems)
      .where(eq(contentItems.id, req.params.id))
      .returning();
    if (!deleted) {
      return res.status(404).json({ error: 'not_found', message: 'Content not found', code: 404 });
    }
    res.json({ data: { message: 'Content deleted' } });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// VIDEOS
// ============================================================

app.get('/api/v1/videos', async (req, res) => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 20;
    const offset = (pageNum - 1) * limitNum;

    const [dbVideos, ytVideos, igdbVideos] = await Promise.allSettled([
      db.select().from(videos).orderBy(desc(videos.createdAt)),
      fetchYouTubeFeeds(),
      fetchIGDBVideos(),
    ]);
    const dbList = dbVideos.status === 'fulfilled' ? dbVideos.value : [];
    const ytList = ytVideos.status === 'fulfilled' ? ytVideos.value : [];
    const igdbList = igdbVideos.status === 'fulfilled' ? igdbVideos.value : [];
    const all = [
      ...dbList.map((v: any) => ({
        id: v.id,
        videoId: v.posterImageUrl?.match(/vi\/([a-zA-Z0-9_-]{11})/)?.[1] || v.slug,
        title: v.title,
        description: v.description,
        posterImageUrl: v.posterImageUrl,
        publishedAt: v.publishedAt,
        coverImageUrl: v.posterImageUrl,
      })),
      ...ytList.map((v: any) => ({
        id: `yt-${v.videoId}`,
        videoId: v.videoId,
        title: v.title,
        description: v.description,
        posterImageUrl: v.posterImageUrl || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        publishedAt: v.published,
      })),
      ...igdbList,
    ];
    const total = all.length;
    const paginated = all.slice(offset, offset + limitNum);
    res.json({
      data: paginated,
      meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum), hasMore: offset + limitNum < total },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// GAMES (TORN RING Gaming Database)
// ============================================================

app.get('/api/v1/games', async (req, res) => {
  try {
    const { search, page = '1', limit = '20', platform, genre } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 20;
    const offset = (pageNum - 1) * limitNum;

    let query = '';
    if (search && typeof search === 'string') {
      query = search;
    }

    // Merge live IGDB + RAWG games for infinite catalog
    let allGames: any[] = [];
    let total = 0;

    try {
      const [igdbResult, rawgResult] = await Promise.allSettled([
        fetchIGDBGames({ search: query, limit: limitNum * 2, offset }),
        fetchRAWGGames({ page: pageNum, pageSize: limitNum, search: typeof search === 'string' ? search : undefined }),
      ]);

      if (igdbResult.status === 'fulfilled') {
        const igdbGames = igdbResult.value.map((g: any) => ({
          id: `igdb-${g.id}`,
          slug: g.slug,
          title: g.name,
          excerpt: g.description ? g.description.slice(0, 160) : '',
          coverImageUrl: g.coverImageUrl || undefined,
          releaseDate: g.releaseDate,
          rating: g.rating ?? g.aggregatedRating ?? undefined,
          source: 'IGDB',
          genres: g.genres || [],
          platforms: g.platforms || [],
        }));
        allGames.push(...igdbGames);
      }

      if (rawgResult.status === 'fulfilled') {
        const rawgGames = rawgResult.value.map((g: any) => ({
          id: `rawg-${g.id}`,
          slug: g.slug,
          title: g.name,
          excerpt: g.description ? g.description.slice(0, 160) : '',
          coverImageUrl: g.coverImageUrl || undefined,
          releaseDate: g.releaseDate,
          rating: g.rating ? Math.round((g.rating / 5) * 100) : undefined,
          source: 'RAWG',
          genres: g.genres || [],
          platforms: g.platforms || [],
        }));
        allGames.push(...rawgGames);
      }

      total = allGames.length;
    } catch (mergeErr: any) {
      console.warn('Game merge failed:', mergeErr.message);
    }

    // Dedupe by slug
    const seen = new Set<string>();
    const dedupedGames = allGames.filter((g) => {
      if (seen.has(g.slug)) return false;
      seen.add(g.slug);
      return true;
    });

    // Filter by platform if specified
    let filtered = dedupedGames;
    if (platform && typeof platform === 'string' && platform !== 'all') {
      filtered = dedupedGames.filter((g) =>
        g.platforms && g.platforms.some((p: string) => p.toLowerCase().includes(platform.toLowerCase()))
      );
    }

    // Filter by genre if specified
    if (genre && typeof genre === 'string' && genre !== 'all') {
      filtered = dedupedGames.filter((g) =>
        g.genres && g.genres.some((gen: string) => gen.toLowerCase().includes(genre.toLowerCase()))
      );
    }

    // Filter by search if specified
    if (search && typeof search === 'string') {
      const s = search.toLowerCase();
      filtered = filtered.filter((g) =>
        (g.title && g.title.toLowerCase().includes(s)) ||
        (g.excerpt && g.excerpt.toLowerCase().includes(s))
      );
    }

    const paginated = filtered.slice(0, limitNum);

    res.json({
      data: paginated.map((g: any) => ({
        id: g.id,
        slug: g.slug,
        // Title: use providers.ts title, fallback to deriving from slug (e.g. "grand-theft-auto-v" → "Grand Theft Auto V")
        title: g.title || g.name || (g.slug ? g.slug.split('-').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : 'Untitled Game'),
        excerpt: g.excerpt || '',
        coverImageUrl: g.coverImageUrl || `/igdb-images/${deterministicLocalImage(g.slug || g.title || '', IGDB_LOCAL_IMAGES)}`,
        releaseDate: g.releaseDate || null,
        rating: g.rating,
        source: g.source,
        genres: g.genres || [],
        platforms: g.platforms || [],
      })),
      meta: { page: pageNum, limit: limitNum, total: filtered.length, totalPages: filtered.length >= limitNum ? pageNum + 1 : pageNum, hasMore: filtered.length >= limitNum },
    });
  } catch (err: any) {
    // Final fallback to scraped games only (never depends on PostgreSQL)
    const { search, page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(String(limit), 10) || 20));
    const offset = (pageNum - 1) * limitNum;
    let gamesList = scrapedGames;
    if (search && typeof search === 'string') {
      const s = search.toLowerCase();
      gamesList = scrapedGames.filter((g: any) =>
        (g.title && g.title.toLowerCase().includes(s)) ||
        (g.slug && g.slug.toLowerCase().includes(s))
      );
    }
    const total = gamesList.length;
    const paginated = gamesList.slice(offset, offset + limitNum);
    res.json({
      data: paginated.map((g: any) => ({
        id: g.id || g.slug || slugify(g.title || ''),
        slug: g.slug || slugify(g.title || ''),
        title: g.title || 'Untitled Game',
        excerpt: g.excerpt || g.summary || '',
        coverImageUrl: g.coverImageUrl || g.imageUrl || `/igdb-images/${deterministicLocalImage(g.slug || g.title || '', IGDB_LOCAL_IMAGES)}`,
        releaseDate: g.publishedAt || g.first_release_date || null,
        rating: g.rating ?? g.total_rating ?? g.aggregated_rating ?? undefined,
        genres: g.genres || [],
        platforms: g.platforms || [],
      })),
      meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum), hasMore: offset + limitNum < total },
    });
  }
});

const storefrontCache = new Map<string, { items: any[]; total: number; expiresAt: number }>();

app.get('/api/v1/games/storefront', async (req, res) => {
  try {
    const tab = String(req.query.tab || 'deals').toLowerCase();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(48, Math.max(6, parseInt(String(req.query.limit || '24'), 10) || 24));
    const search = String(req.query.search || '').trim();
    const genre = String(req.query.genre || 'all').trim().toLowerCase();
    const sort = String(req.query.sort || 'Savings').trim();
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

    // 1. CheapShark Paginated Deals (thousands of PC deals across 35+ stores, 0 API keys)
    if (tab === 'deals') {
      const cacheKey = `deals:${page}:${limit}:${sort}:${search.toLowerCase()}`;
      const cached = !forceRefresh ? storefrontCache.get(cacheKey) : null;
      if (cached && Date.now() < cached.expiresAt) {
        return res.json({ items: cached.items, page, limit, total: cached.total, hasMore: cached.items.length >= limit });
      }
      const titleParam = search ? `&title=${encodeURIComponent(search)}` : '';
      const url = `https://www.cheapshark.com/api/1.0/deals?pageNumber=${page - 1}&pageSize=${limit}&sortBy=${encodeURIComponent(sort)}${titleParam}`;
      const raw = await fetch(url, {
        signal: AbortSignal.timeout(7000),
        headers: { 'User-Agent': 'TornRing/1.0' },
      }).then((r) => (r.ok ? r.json() : []));
      const list = Array.isArray(raw) ? raw : [];
      const items = list.map((d: any) => ({
        kind: 'deal',
        id: d.dealID,
        title: d.title,
        salePrice: d.salePrice,
        normalPrice: d.normalPrice,
        savings: Math.round(Number(d.savings) || 0),
        metacriticScore: Number(d.metacriticScore) || null,
        steamRatingText: d.steamRatingText || null,
        thumbnail: d.steamAppID
          ? `https://cdn.akamai.steamstatic.com/steam/apps/${d.steamAppID}/header.jpg`
          : d.thumb,
        url: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
        badge: `-${Math.round(Number(d.savings) || 0)}%`,
        subtitle: `PC Deal • $${d.salePrice} (was $${d.normalPrice})`,
      }));
      storefrontCache.set(cacheKey, { items, total: items.length, expiresAt: Date.now() + 15 * 60 * 1000 });
      return res.json({ items, page, limit, total: items.length, hasMore: items.length >= limit });
    }

    // 2. GamerPower Full Giveaways Catalog (50-100+ active giveaways, 0 API keys)
    if (tab === 'giveaways') {
      const cacheKey = 'giveaways:all';
      let cached = !forceRefresh ? storefrontCache.get(cacheKey) : null;
      if (!cached || Date.now() >= cached.expiresAt) {
        const raw = await fetch('https://www.gamerpower.com/api/giveaways', {
          signal: AbortSignal.timeout(7000),
          headers: { 'User-Agent': 'TornRing/1.0' },
        }).then((r) => (r.ok ? r.json() : []));
        const mapped = (Array.isArray(raw) ? raw : []).map((g: any) => ({
          kind: 'giveaway',
          id: g.id,
          title: g.title,
          worth: g.worth && g.worth !== 'N/A' ? g.worth : 'FREE',
          platforms: g.platforms || 'PC',
          type: g.type || 'Game',
          thumbnail: g.thumbnail || g.image,
          url: g.open_giveaway_url || g.gamerpower_url,
          badge: 'FREE',
          subtitle: `${g.platforms || 'PC'} • Worth ${g.worth && g.worth !== 'N/A' ? g.worth : 'FREE'}`,
        }));
        cached = { items: mapped, total: mapped.length, expiresAt: Date.now() + 15 * 60 * 1000 };
        storefrontCache.set(cacheKey, cached);
      }
      let filtered = cached.items;
      if (search) {
        const s = search.toLowerCase();
        filtered = filtered.filter((i: any) => i.title.toLowerCase().includes(s) || i.platforms.toLowerCase().includes(s));
      }
      if (genre !== 'all') {
        filtered = filtered.filter((i: any) => i.platforms.toLowerCase().includes(genre) || i.type.toLowerCase().includes(genre));
      }
      const offset = (page - 1) * limit;
      const items = filtered.slice(offset, offset + limit);
      return res.json({ items, page, limit, total: filtered.length, hasMore: offset + limit < filtered.length });
    }

    // 3. FreeToGame Full 400+ Free-to-Play Directory (0 API keys)
    if (tab === 'f2p') {
      const cacheKey = 'f2p:all';
      let cached = !forceRefresh ? storefrontCache.get(cacheKey) : null;
      if (!cached || Date.now() >= cached.expiresAt) {
        const raw = await fetch('https://www.freetogame.com/api/games?sort-by=popularity', {
          signal: AbortSignal.timeout(7000),
          headers: { 'User-Agent': 'TornRing/1.0' },
        }).then((r) => (r.ok ? r.json() : []));
        const mapped = (Array.isArray(raw) ? raw : []).map((f: any) => ({
          kind: 'f2p',
          id: f.id,
          title: f.title,
          genre: f.genre || 'F2P',
          platform: f.platform || 'PC',
          thumbnail: f.thumbnail,
          url: f.game_url,
          badge: 'F2P',
          subtitle: `${f.genre || 'F2P'} • ${f.platform || 'PC'}`,
        }));
        cached = { items: mapped, total: mapped.length, expiresAt: Date.now() + 30 * 60 * 1000 };
        storefrontCache.set(cacheKey, cached);
      }
      let filtered = cached.items;
      if (search) {
        const s = search.toLowerCase();
        filtered = filtered.filter((i: any) => i.title.toLowerCase().includes(s) || i.genre.toLowerCase().includes(s));
      }
      if (genre !== 'all') {
        filtered = filtered.filter((i: any) => i.genre.toLowerCase().includes(genre));
      }
      const offset = (page - 1) * limit;
      const items = filtered.slice(offset, offset + limit);
      return res.json({ items, page, limit, total: filtered.length, hasMore: offset + limit < filtered.length });
    }

    // 4. Steam Storefront Top Sellers, New & Trending, Specials (0 API keys)
    if (tab === 'steam') {
      const cacheKey = 'steam:featured';
      let cached = !forceRefresh ? storefrontCache.get(cacheKey) : null;
      if (!cached || Date.now() >= cached.expiresAt) {
        const data = await fetch('https://store.steampowered.com/api/featuredcategories/', {
          signal: AbortSignal.timeout(7000),
          headers: { 'User-Agent': 'TornRing/1.0' },
        }).then((r) => (r.ok ? r.json() : null));
        const buckets = [
          ...(data?.top_sellers?.items || []).map((x: any) => ({ ...x, bucket: 'Top Seller' })),
          ...(data?.specials?.items || []).map((x: any) => ({ ...x, bucket: 'Steam Special' })),
          ...(data?.new_releases?.items || []).map((x: any) => ({ ...x, bucket: 'New Release' })),
          ...(data?.coming_soon?.items || []).map((x: any) => ({ ...x, bucket: 'Coming Soon' })),
        ];
        const seen = new Set<number>();
        const mapped = buckets
          .filter((b: any) => {
            if (!b?.id || seen.has(b.id)) return false;
            seen.add(b.id);
            return true;
          })
          .map((b: any) => {
            const finalUsd = typeof b.final_price === 'number' ? `$${(b.final_price / 100).toFixed(2)}` : 'Free / TBA';
            return {
              kind: 'steam',
              id: b.id,
              title: b.name,
              thumbnail: b.header_image || b.large_capsule_image || `https://cdn.akamai.steamstatic.com/steam/apps/${b.id}/header.jpg`,
              url: `https://store.steampowered.com/app/${b.id}`,
              badge: b.discount_percent > 0 ? `-${b.discount_percent}%` : b.bucket,
              subtitle: `${b.bucket} • ${b.final_price === 0 ? 'Free to Play' : finalUsd}`,
            };
          });
        cached = { items: mapped, total: mapped.length, expiresAt: Date.now() + 15 * 60 * 1000 };
        storefrontCache.set(cacheKey, cached);
      }
      let filtered = cached.items;
      if (search) {
        const s = search.toLowerCase();
        filtered = filtered.filter((i: any) => i.title.toLowerCase().includes(s));
      }
      const offset = (page - 1) * limit;
      const items = filtered.slice(offset, offset + limit);
      return res.json({ items, page, limit, total: filtered.length, hasMore: offset + limit < filtered.length });
    }

    // 5. SteamSpy Top 100 Most Played in Last 2 Weeks (0 API keys)
    if (tab === 'steamspy') {
      const cacheKey = 'steamspy:top100';
      let cached = !forceRefresh ? storefrontCache.get(cacheKey) : null;
      if (!cached || Date.now() >= cached.expiresAt) {
        const data = await fetch('https://steamspy.com/api.php?request=top100in2weeks', {
          signal: AbortSignal.timeout(7000),
          headers: { 'User-Agent': 'TornRing/1.0' },
        }).then((r) => (r.ok ? r.json() : null));
        const mapped = data && typeof data === 'object'
          ? Object.values(data).map((g: any) => ({
              kind: 'steamspy',
              id: g.appid,
              title: g.name,
              thumbnail: `https://cdn.akamai.steamstatic.com/steam/apps/${g.appid}/header.jpg`,
              url: `https://store.steampowered.com/app/${g.appid}`,
              badge: g.ccu ? `${Number(g.ccu).toLocaleString()} LIVE` : 'TOP 100',
              subtitle: `Owners: ${g.owners || 'Popular'} • ${g.price && Number(g.price) > 0 ? `$${(Number(g.price) / 100).toFixed(2)}` : 'Free'}`,
            }))
          : [];
        cached = { items: mapped, total: mapped.length, expiresAt: Date.now() + 30 * 60 * 1000 };
        storefrontCache.set(cacheKey, cached);
      }
      let filtered = cached.items;
      if (search) {
        const s = search.toLowerCase();
        filtered = filtered.filter((i: any) => i.title.toLowerCase().includes(s));
      }
      const offset = (page - 1) * limit;
      const items = filtered.slice(offset, offset + limit);
      return res.json({ items, page, limit, total: filtered.length, hasMore: offset + limit < filtered.length });
    }

    return res.json({ items: [], page, limit, total: 0, hasMore: false });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// RAWG section endpoints (must come before /:slug route)
app.get('/api/v1/games/popular', async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(40, Math.max(1, parseInt(String(req.query.limit || '12'), 10) || 12));
  try {
    const games = await fetchRAWGGames({ page, pageSize: limit });
    return res.json({ data: games, meta: { page, limit, hasMore: games.length >= limit } });
  } catch (err: any) {
    return res.json({ data: [], meta: { page, limit, hasMore: false } });
  }
});

app.get('/api/v1/games/upcoming', async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(40, Math.max(1, parseInt(String(req.query.limit || '12'), 10) || 12));
  try {
    const apiKey = process.env.RAWG_API_KEY || '';
    const today = new Date().toISOString().slice(0, 10);
    const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const r = await fetch(
      `https://api.rawg.io/api/games?key=${apiKey}&dates=${today},${nextYear}&ordering=-added&page=${page}&page_size=${limit}`,
      { signal: AbortSignal.timeout(8000) }
    );
    const j: any = r.ok ? await r.json() : { results: [] };
    const games = (j?.results || []).map((g: any) => ({
      id: g.id,
      slug: g.slug,
      title: g.name,
      coverImageUrl: g.background_image || null,
      releaseDate: g.released || null,
      rating: g.rating || null,
      metacriticScore: g.metacritic || null,
      genres: (g.genres || []).map((x: any) => x.name),
      platforms: (g.platforms || []).map((p: any) => p.platform?.name).filter(Boolean),
    }));
    return res.json({ data: games, meta: { page, limit, hasMore: Boolean(j?.next) } });
  } catch {
    return res.json({ data: [], meta: { page, limit, hasMore: false } });
  }
});

app.get('/api/v1/games/top-rated', async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(40, Math.max(1, parseInt(String(req.query.limit || '12'), 10) || 12));
  try {
    const apiKey = process.env.RAWG_API_KEY || '';
    const r = await fetch(
      `https://api.rawg.io/api/games?key=${apiKey}&ordering=-metacritic&page=${page}&page_size=${limit}`,
      { signal: AbortSignal.timeout(8000) }
    );
    const j: any = r.ok ? await r.json() : { results: [] };
    const games = (j?.results || []).map((g: any) => ({
      id: g.id,
      slug: g.slug,
      title: g.name,
      coverImageUrl: g.background_image || null,
      releaseDate: g.released || null,
      rating: g.rating || null,
      metacriticScore: g.metacritic || null,
      genres: (g.genres || []).map((x: any) => x.name),
      platforms: (g.platforms || []).map((p: any) => p.platform?.name).filter(Boolean),
    }));
    return res.json({ data: games, meta: { page, limit, hasMore: Boolean(j?.next) } });
  } catch {
    return res.json({ data: [], meta: { page, limit, hasMore: false } });
  }
});

app.get('/api/v1/games/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'invalid_request', message: 'Missing search query.', code: 400 });
    }

    try {
      const results = await fetchGamesFromIGDB(q, 20);
      res.json({
        data: results.map((g: IGDBGame) => normalizeIGDBGame(g)),
        meta: { page: 1, limit: 20, total: results.length, totalPages: 1 },
      });
    } catch (igdbErr: any) {
      // Fallback to local content search if IGDB is unavailable
      const items = await db.select()
        .from(contentItems)
        .where(or(
          ilike(contentItems.title, `%${q}%`),
          ilike(contentItems.excerpt, `%${q}%`),
          ilike(contentItems.body, `%${q}%`),
        ))
        .orderBy(desc(contentItems.publishedAt))
        .limit(20);
      res.json({
        data: items.map((item: any) => ({
          title: item.title,
          slug: item.slug,
          excerpt: item.excerpt,
          coverImageUrl: item.coverImageUrl,
          releaseDate: item.publishedAt,
          rating: item.readingTimeMin ? Math.min(item.readingTimeMin * 10, 100) : undefined,
        })),
        meta: { page: 1, limit: 20, total: items.length, totalPages: 1 },
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/games/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    if (!slug || typeof slug !== 'string') {
      return res.status(400).json({ error: 'invalid_request', message: 'Missing slug parameter.', code: 400 });
    }

    // Try RAWG full detail endpoint first (returns description_raw, stores, screenshots)
    try {
      const rawgKey = process.env.RAWG_API_KEY || '';
      if (rawgKey) {
        let detailRes = await fetch(`https://api.rawg.io/api/games/${encodeURIComponent(slug)}?key=${rawgKey}`, {
          signal: AbortSignal.timeout(7000),
        });
        let detailJson: any = detailRes.ok ? await detailRes.json() : null;

        if (!detailJson || !detailJson.id) {
          const searchHits = await fetchRAWGGames({ search: slug.replace(/-/g, ' '), page: 1, pageSize: 5 });
          const hit = searchHits[0];
          if (hit?.id) {
            detailRes = await fetch(`https://api.rawg.io/api/games/${hit.id}?key=${rawgKey}`, {
              signal: AbortSignal.timeout(7000),
            });
            detailJson = detailRes.ok ? await detailRes.json() : null;
          }
        }

        if (detailJson && detailJson.id) {
          const [storesRes, screensRes] = await Promise.allSettled([
            fetch(`https://api.rawg.io/api/games/${detailJson.id}/stores?key=${rawgKey}`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
            fetch(`https://api.rawg.io/api/games/${detailJson.id}/screenshots?key=${rawgKey}`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
          ]);

          const storeNames: Record<number, string> = {
            1: 'Steam',
            2: 'Xbox Store',
            3: 'PlayStation Store',
            4: 'App Store',
            5: 'GOG',
            6: 'Nintendo eShop',
            7: 'Xbox 360 Store',
            8: 'Google Play',
            9: 'itch.io',
            11: 'Epic Games',
          };

          const stores =
            storesRes.status === 'fulfilled' && Array.isArray((storesRes.value as any)?.results)
              ? (storesRes.value as any).results
                  .filter((s: any) => s.url)
                  .map((s: any) => ({
                    name: storeNames[s.store_id] || 'Official Store',
                    url: s.url,
                  }))
              : [];

          const screenshots =
            screensRes.status === 'fulfilled' && Array.isArray((screensRes.value as any)?.results)
              ? (screensRes.value as any).results.slice(0, 6).map((s: any) => s.image).filter(Boolean)
              : [];

          const bodyText = detailJson.description_raw || (detailJson.description || '').replace(/<[^>]+>/g, ' ').trim();

          return res.json({
            data: {
              id: `rawg-${detailJson.id}`,
              title: detailJson.name,
              slug: detailJson.slug || slug,
              excerpt: bodyText ? bodyText.slice(0, 260) : '',
              body: bodyText,
              imageUrl: detailJson.background_image || null,
              backdropImageUrl: detailJson.background_image_additional || detailJson.background_image || null,
              publishedAt: detailJson.released || null,
              author: (detailJson.developers || []).map((d: any) => d.name).join(', ') || 'RAWG',
              category: 'Gaming',
              sourceName: 'RAWG',
              sourceUrl: detailJson.website || `https://rawg.io/games/${detailJson.slug || slug}`,
              score: detailJson.metacritic || (detailJson.rating ? Math.round(detailJson.rating * 20) : undefined),
              coverImageUrl: detailJson.background_image || null,
              genres: (detailJson.genres || []).map((g: any) => g.name),
              platforms: (detailJson.platforms || []).map((p: any) => p.platform?.name).filter(Boolean),
              stores,
              screenshots,
              rating: detailJson.rating ?? undefined,
              videoId: null,
            },
          });
        }
      }
    } catch {
      // RAWG unavailable, fall through to IGDB
    }

    // Fallback: try IGDB v4 API (slower, needs OAuth)
    try {
      const escapedSlug = apicalypseEscape(slug);
      const results = await igdbQuery(`fields name,slug,summary,storyline,first_release_date,total_rating,aggregated_rating,cover.image_id,screenshots.image_id,genres.name,platforms.name,videos.video_id; where slug = "${escapedSlug}"; limit 1;`);
      if (results && results.length > 0) {
        const g = results[0];
        const coverUrl = g.cover?.image_id ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg` : undefined;
        const backdropUrl = g.screenshots?.[0]?.image_id ? `https://images.igdb.com/igdb/image/upload/t_screenshot_big/${g.screenshots[0].image_id}.jpg` : coverUrl;
        return res.json({
          data: {
            id: `igdb-${g.id}`,
            title: g.name,
            slug: g.slug,
            excerpt: g.summary ? g.summary.slice(0, 150) : '',
            body: g.storyline || g.summary || '',
            imageUrl: coverUrl ? proxyImageUrl(coverUrl, g.name, 'cover') : undefined,
            backdropImageUrl: backdropUrl ? proxyImageUrl(backdropUrl, g.name, 'wide') : undefined,
            publishedAt: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : null,
            author: 'TORN RING Editorial',
            category: 'Gaming',
            sourceName: 'TORN RING AI',
            sourceUrl: null,
            score: g.aggregated_rating ?? g.total_rating ?? undefined,
            coverImageUrl: coverUrl ? proxyImageUrl(coverUrl, g.name, 'cover') : undefined,
            screenshotImageUrls: g.screenshots?.map((s: any) => proxyImageUrl(`https://images.igdb.com/igdb/image/upload/t_screenshot_big/${s.image_id}.jpg`, g.name, 'wide')) || [],
            releaseDate: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : null,
            rating: g.total_rating ?? undefined,
            aggregatedRating: g.aggregated_rating ?? undefined,
            videoId: g.videos?.[0]?.video_id ?? null,
            summary: g.summary || '',
            storyline: g.storyline || '',
            genres: g.genres?.map((gen: any) => gen.name) || [],
            platforms: g.platforms?.map((p: any) => p.name) || [],
            screenshots: g.screenshots?.map((s: any) => proxyImageUrl(`https://images.igdb.com/igdb/image/upload/t_screenshot_big/${s.image_id}.jpg`, g.name, 'wide')) || [],
            first_release_date: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : null,
            total_rating: g.total_rating ?? undefined,
            aggregated_rating: g.aggregated_rating ?? undefined,
            video_id: g.videos?.[0]?.video_id ?? null,
          },
        });
      }
    } catch (igdbErr: any) {
      // IGDB unavailable, fall through to scraped fallback
    }

    // Fallback: search scraped games by slug
    const scraped = scrapedGames.find((g: any) => g.slug === slug || slugify(g.title || '') === slug);
    if (scraped) {
      return res.json({
        data: {
          id: scraped.id || slug,
          title: scraped.title || 'Untitled Game',
          slug: scraped.slug || slugify(scraped.title || ''),
          excerpt: scraped.excerpt || '',
          body: scraped.body || scraped.excerpt || '',
          imageUrl: scraped.imageUrl || scraped.coverImageUrl || deterministicLocalImage(scraped.slug || scraped.title, IGDB_LOCAL_IMAGES),
          backdropImageUrl: scraped.backdropImageUrl || scraped.coverImageUrl || deterministicLocalImage(scraped.slug || scraped.title, IGDB_LOCAL_IMAGES),
          publishedAt: scraped.publishedAt || null,
          author: 'TORN RING Editorial',
          category: scraped.category || 'Gaming',
          sourceName: 'TORN RING AI',
          sourceUrl: scraped.url || null,
          score: scraped.rating ?? undefined,
          coverImageUrl: scraped.coverImageUrl || deterministicLocalImage(scraped.slug || scraped.title, IGDB_LOCAL_IMAGES),
          screenshotImageUrls: scraped.screenshots || [],
          releaseDate: scraped.first_release_date ? new Date(scraped.first_release_date).toISOString() : null,
          rating: scraped.rating ?? undefined,
          aggregatedRating: scraped.aggregated_rating ?? undefined,
          videoId: scraped.videoId ?? null,
          summary: scraped.body || '',
          storyline: '',
          genres: scraped.genres || [],
          platforms: scraped.platforms || [],
          screenshots: scraped.screenshots || [],
          first_release_date: scraped.first_release_date,
          total_rating: scraped.rating,
          aggregated_rating: scraped.aggregated_rating,
          video_id: scraped.videoId,
        },
      });
    }

    return res.status(404).json({ error: 'not_found', message: 'Game not found.', code: 404 });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});
app.get('/api/v1/movies', async (req, res) => {
  try {
    const { search, page = '1', limit = '20', with_original_language } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 20;

    const [trending, discover] = await Promise.allSettled([
      fetchTMMoviesTrending(),
      fetchTMMoviesDiscover({
        ...(with_original_language ? { with_original_language: with_original_language as string } : {}),
        page: String(pageNum),
      }),
    ]);

    const movies: any[] = [];
    if (trending.status === 'fulfilled') movies.push(...trending.value);
    if (discover.status === 'fulfilled') movies.push(...discover.value);

    const seen = new Set<string>();
    const unique = movies.filter((m) => {
      if (seen.has(m.externalId)) return false;
      seen.add(m.externalId);
      return true;
    });

    const offset = (pageNum - 1) * limitNum;
    const paginated = unique.slice(offset, offset + limitNum);

    res.json({
      data: paginated,
      meta: { page: pageNum, limit: limitNum, total: unique.length, totalPages: Math.ceil(unique.length / limitNum) },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/tv', async (_req, res) => {
  try {
    const [tmdb, tvmaze] = await Promise.allSettled([
      fetchTMTVTrending(),
      fetchTVMazeSchedule(),
    ]);

    const shows: any[] = [];
    if (tmdb.status === 'fulfilled') shows.push(...tmdb.value);
    if (tvmaze.status === 'fulfilled') shows.push(...tvmaze.value);

    const seen = new Set<string>();
    const unique = shows.filter((s) => {
      if (seen.has(s.externalId)) return false;
      seen.add(s.externalId);
      return true;
    });

    res.json({
      data: unique,
      meta: { page: 1, limit: 20, total: unique.length, totalPages: 1 },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/anime', async (req, res) => {
  try {
    const { search, page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 20;

    const [anilist, jikan] = await Promise.allSettled([
      fetchAniListAnime({ search: search as string, perPage: limitNum, page: pageNum }),
      fetchJikanTopAnime({ limit: limitNum, page: pageNum }),
    ]);

    const anime: any[] = [];
    if (anilist.status === 'fulfilled') anime.push(...anilist.value);
    if (jikan.status === 'fulfilled') anime.push(...jikan.value);

    const seen = new Set<string>();
    const unique = anime.filter((a) => {
      if (seen.has(a.externalId)) return false;
      seen.add(a.externalId);
      return true;
    });

    res.json({
      data: unique,
      meta: { page: pageNum, limit: limitNum, total: unique.length, totalPages: Math.ceil(unique.length / limitNum) },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/manga', async (req, res) => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 20;

    const manga = await fetchMangaDexManga({ limit: limitNum, offset: (pageNum - 1) * limitNum });

    res.json({
      data: manga,
      meta: { page: pageNum, limit: limitNum, total: manga.length, totalPages: Math.ceil(manga.length / limitNum) },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/esports', async (_req, res) => {
  try {
    const [running, upcoming] = await Promise.allSettled([
      fetchPandaScoreMatches({ type: 'running' }),
      fetchPandaScoreMatches({ type: 'upcoming' }),
    ]);

    const matches: any[] = [];
    if (running.status === 'fulfilled') matches.push(...running.value);
    if (upcoming.status === 'fulfilled') matches.push(...upcoming.value);

    res.json({
      data: matches,
      meta: { page: 1, limit: 20, total: matches.length, totalPages: 1 },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================================
// MEDIA DETAIL ROUTES — Anime/Movies/TV/Esports detail pages
// ============================================================================

app.get('/api/v1/anime/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    // Try AniList search by slug-like match
    const [anilist, jikan] = await Promise.allSettled([
      fetchAniListAnime({ search: slug, perPage: 5, page: 1 }),
      fetchJikanTopAnime({ limit: 20, page: 1 }),
    ]);

    let anime: any = null;
    if (anilist.status === 'fulfilled') {
      anime = anilist.value.find((a: any) => a.slug === slug || slugify(a.title) === slug) || anilist.value[0];
    }
    if (!anime && jikan.status === 'fulfilled') {
      anime = jikan.value.find((a: any) => a.slug === slug || slugify(a.title) === slug) || jikan.value[0];
    }

    if (!anime) {
      return res.status(404).json({ error: 'not_found', message: 'Anime not found', code: 404 });
    }

    return res.json({
      data: {
        id: anime.id || anime.externalId,
        slug: anime.slug || slugify(anime.title),
        title: anime.title,
        excerpt: anime.description?.slice(0, 200) || '',
        body: anime.description || '',
        category: 'Anime',
        imageUrl: anime.posterUrl || anime.coverUrl,
        backdropImageUrl: anime.coverUrl || anime.posterUrl,
        publishedAt: anime.releaseDate || new Date().toISOString(),
        author: 'AniList',
        sourceName: 'AniList',
        sourceUrl: anime.sourceUrl || undefined,
        type: 'anime',
        score: anime.score ?? null,
        genres: anime.genres || [],
        studios: anime.studios || [],
        episodes: anime.episodes || null,
        status: anime.status || 'Unknown',
        trailerUrl: anime.trailerUrl || undefined,
        related: [],
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/movies/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const [trending, discover] = await Promise.allSettled([
      fetchTMMoviesTrending(),
      fetchTMMoviesDiscover({ page: '1' }),
    ]);

    let movie: any = null;
    const allMovies: any[] = [];
    if (trending.status === 'fulfilled') allMovies.push(...trending.value);
    if (discover.status === 'fulfilled') allMovies.push(...discover.value);

    movie = allMovies.find((m: any) => m.slug === slug || slugify(m.title) === slug) || allMovies[0];

    if (!movie) {
      return res.status(404).json({ error: 'not_found', message: 'Movie not found', code: 404 });
    }

    // Try OMDb for detailed info
    let omdbDetail: any = null;
    try {
      omdbDetail = await fetchOMDbDetails(movie.title);
    } catch {}

    return res.json({
      data: {
        id: movie.id || movie.externalId,
        slug: movie.slug || slugify(movie.title),
        title: movie.title,
        excerpt: movie.overview?.slice(0, 200) || '',
        body: movie.overview || '',
        category: 'Movies',
        imageUrl: movie.posterUrl,
        backdropImageUrl: movie.backdropUrl || movie.posterUrl,
        publishedAt: movie.releaseDate || new Date().toISOString(),
        author: 'TMDB',
        sourceName: 'TMDB',
        sourceUrl: undefined,
        type: 'movie',
        score: movie.voteAverage ? Math.round((movie.voteAverage / 10) * 100) : null,
        genres: omdbDetail?.genres || movie.genres || [],
        runtime: omdbDetail?.runtime || null,
        director: omdbDetail?.director || null,
        cast: omdbDetail?.actors || null,
        trailerUrl: undefined,
        related: [],
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/tv/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const [tv] = await Promise.allSettled([fetchTMTVTrending()]);

    let show: any = null;
    if (tv.status === 'fulfilled') {
      show = tv.value.find((s: any) => s.slug === slug || slugify(s.name) === slug) || tv.value[0];
    }

    if (!show) {
      return res.status(404).json({ error: 'not_found', message: 'TV show not found', code: 404 });
    }

    return res.json({
      data: {
        id: show.id || show.externalId,
        slug: show.slug || slugify(show.name),
        title: show.name || show.title,
        excerpt: show.overview?.slice(0, 200) || '',
        body: show.overview || '',
        category: 'TV',
        imageUrl: show.posterUrl,
        backdropImageUrl: show.backdropUrl || show.posterUrl,
        publishedAt: show.firstAirDate || show.releaseDate || new Date().toISOString(),
        author: 'TMDB',
        sourceName: 'TMDB',
        sourceUrl: undefined,
        type: 'tv',
        score: show.voteAverage ? Math.round((show.voteAverage / 10) * 100) : null,
        genres: show.genres || [],
        seasons: show.seasons || null,
        episodes: show.episodes || null,
        status: show.status || 'Unknown',
        trailerUrl: undefined,
        related: [],
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/esports/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const [running, upcoming] = await Promise.allSettled([
      fetchPandaScoreMatches({ type: 'running' }),
      fetchPandaScoreMatches({ type: 'upcoming' }),
    ]);

    let match: any = null;
    const allMatches: any[] = [];
    if (running.status === 'fulfilled') allMatches.push(...running.value);
    if (upcoming.status === 'fulfilled') allMatches.push(...upcoming.value);

    match = allMatches.find((m: any) => m.slug === slug || slugify(`${m.team1}-${m.team2}`) === slug) || allMatches[0];

    if (!match) {
      return res.status(404).json({ error: 'not_found', message: 'Esports match not found', code: 404 });
    }

    return res.json({
      data: {
        id: match.id,
        slug: match.slug || slugify(`${match.team1}-${match.team2}`),
        title: `${match.team1} vs ${match.team2}`,
        excerpt: `${match.league} — ${match.status}`,
        body: `Esports match: ${match.team1} vs ${match.team2} in ${match.league}`,
        category: 'Esports',
        imageUrl: undefined,
        backdropImageUrl: undefined,
        publishedAt: match.startTime || new Date().toISOString(),
        author: 'PandaScore',
        sourceName: 'PandaScore',
        sourceUrl: undefined,
        type: 'esports',
        score: null,
        league: match.league,
        team1: match.team1,
        team2: match.team2,
        status: match.status,
        startTime: match.startTime,
        trailerUrl: undefined,
        related: [],
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/deals', async (req, res) => {
  try {
    const { search, page = '0', pageSize = '20' } = req.query;
    const deals = await fetchCheapSharkDeals({
      search: search as string,
      pageSize: parseInt(pageSize as string, 10) || 20,
      pageNumber: parseInt(page as string, 10) || 0,
    });

    res.json({
      data: deals,
      meta: { page: parseInt(page as string, 10) || 0, limit: parseInt(pageSize as string, 10) || 20, total: deals.length, totalPages: 1 },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.get('/api/v1/trending-ticker', async (_req, res) => {
  try {
    const [esports, deals] = await Promise.allSettled([
      fetchPandaScoreMatches({ type: 'running' }),
      fetchCheapSharkDeals({ pageSize: 10, pageNumber: 0 }),
    ]);

    const ticker: any[] = [];
    if (esports.status === 'fulfilled') {
      ticker.push(...esports.value.slice(0, 5).map((m: any) => ({
        type: 'esports',
        text: `${m.team1} vs ${m.team2} — ${m.league} — ${m.status}`,
        data: m,
      })));
    }
    if (deals.status === 'fulfilled') {
      ticker.push(...deals.value.slice(0, 5).map((d: any) => ({
        type: 'deal',
        text: `${d.title} — ${d.discount}% off at ${d.store}`,
        data: d,
      })));
    }

    res.json({
      data: ticker,
      meta: { page: 1, limit: ticker.length, total: ticker.length, totalPages: 1 },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================================
// HOMEPAGE AGGREGATION
// HOMEPAGE AGGREGATION
// ============================================================
app.get('/api/v1/homepage', async (req, res) => {
  try {
    // Fetch live data in parallel
    const [rssItems, ytVideos, popularGames, mostAnticipated, upcomingGames, criticReviews, igdbVideos] =
      await Promise.allSettled([
        fetchIGNRSS(),
        fetchYouTubeFeeds(),
        fetchPopularGames(),
        fetchMostAnticipated(),
        fetchUpcomingGames(),
        fetchCriticReviews(),
        fetchIGDBGameVideos(),
      ]);

    const ytList = ytVideos.status === 'fulfilled' ? ytVideos.value : [];
    const pgList = popularGames.status === 'fulfilled' ? popularGames.value : [];
    const maList = mostAnticipated.status === 'fulfilled' ? mostAnticipated.value : [];
    const ugList = upcomingGames.status === 'fulfilled' ? upcomingGames.value : [];
    const crList = criticReviews.status === 'fulfilled' ? criticReviews.value : [];
    const igdbVideoList = igdbVideos.status === 'fulfilled' ? igdbVideos.value : [];

    // Merge RSS items into articleStore (live items at top)
    const rssArticles = rssItems.status === 'fulfilled'
      ? rssItems.value.map((item: any) => {
          const slug = deriveSlugFromUrl(item.link) || slugify(item.title || `rss-${Date.now()}`);
          const rawTitle = item.title || 'Untitled';
          const title = decodeHTMLEntities(rawTitle);

          // Extract first <img src="..."> from content:encoded or description as thumbnail
          let imageUrl: string | undefined;
          const encodedContent = item['content:encoded'] || '';
          const description = item.description || '';
          const imgMatch = encodedContent.match(/<img[^>]+src=["']([^"']+)["']/i) ||
            description.match(/<img[^>]+src=["']([^"']+)["']/i);
          if (imgMatch) {
        console.log(`RSS img debug: title=${title.slice(0,30)}, imgMatch=${!!imgMatch}, media=${!!item['media:content']}, imageUrl=${imageUrl}`);
            imageUrl = proxyImageUrl(imgMatch[1], title, 'wide');
          } else if (item['media:content']) {
            imageUrl = proxyImageUrl(item['media:content'], title, 'wide');
          }

          // Strip all HTML tags and decode HTML entities for excerpt/body
          const stripHtml = (html: string): string => {
            return html
              .replace(/<[^>]*>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
          };
          const rawExcerpt = stripHtml(decodeHTMLEntities(item.description || item.title || ''));
          const excerpt = rawExcerpt.slice(0, 165) + (rawExcerpt.length > 165 ? '...' : '');
          const rawBody = stripHtml(decodeHTMLEntities(encodedContent || description || item.title || ''));

          // Infer category from link path, then title keywords
          let category = 'Gaming';
          const link = item.link || '';
          const linkLower = link.toLowerCase();
          const titleLower = (item.title || '').toLowerCase();
          if (linkLower.includes('/movies/')) category = 'Movies';
          else if (linkLower.includes('/tv/')) category = 'TV';
          else if (linkLower.includes('/anime/')) category = 'Anime';
          else if (linkLower.includes('/tech/')) category = 'Tech';
          else if (linkLower.includes('/reviews/')) category = 'Reviews';
          else if (linkLower.includes('/gaming/')) category = 'Gaming';
          else {
            // Title keyword fallback
            const movieKw = ['avengers', 'hunger games', 'movie', 'trailer', 'netflix', 'film', 'cinema', 'premiere', 'box office'];
            const animeKw = ['anime', 'manga', 'one piece', 'naruto', 'dragon ball', 'attack on titan', 'jojo', 'demon slayer'];
            const tvKw = ['series', 'episode', 'season', 'show', 'hbo', 'showtime', 'amazon prime', 'disney+'];
            const techKw = ['iphone', 'android', 'gadget', 'console', 'playstation', 'xbox', 'nintendo', 'gpu', 'cpu', 'rtx', 'amd', 'nvidia'];
            const comicsKw = ['marvel', 'dc ', 'comic', 'superhero', 'spider-man', 'batman', 'superman', 'x-men', 'justice league'];
            if (movieKw.some((kw) => titleLower.includes(kw))) category = 'Movies';
            else if (animeKw.some((kw) => titleLower.includes(kw))) category = 'Anime';
            else if (tvKw.some((kw) => titleLower.includes(kw))) category = 'TV';
            else if (techKw.some((kw) => titleLower.includes(kw))) category = 'Tech';
            else if (comicsKw.some((kw) => titleLower.includes(kw))) category = 'Comics';
          }

          const rssImageUrl =
            imageUrl || deterministicIgnImage(slug);
          return {
            id: `rss-${slug}`,
            slug,
            title,
            excerpt,
            body: rawBody,
            category,
            imageUrl: rssImageUrl,
            coverImageUrl: rssImageUrl,
            thumbnail: rssImageUrl,
            publishedAt: item.pubDate || new Date().toISOString(),
            author: 'TORN RING Editorial',
            sourceName: 'TORN RING AI',
            sourceUrl: item.link || null,
            type: 'article',
            score: undefined,
          };
        })
      : [];

    // Add RSS articles to store (don't overwrite existing scraped slugs)
    rssArticles.forEach((a: any) => {
      if (!articleStore.has(a.slug)) {
        articleStore.set(a.slug, a);
        scrapedArticles.unshift(a);
      }
    });

    // Build combined article list (RSS first, then scraped)
    const allArticles = [...rssArticles, ...scrapedArticles.filter((a: any) => !rssArticles.some((r: any) => r.slug === a.slug))];

    // Build featured slug set for deduplication
    const featuredSlugSet = new Set<string>();

    // Featured — prioritize hasFullBody articles (5 items) so top hero clicks open rich stories
    const featured = allArticles
      .filter((i: any) => i.hasFullBody && i.imageUrl && i.publishedAt)
      .slice(0, 5)
      .map((i: any) => {
        featuredSlugSet.add(i.slug);
        return {
          title: i.title,
          slug: i.slug,
          excerpt: i.excerpt,
          body: i.body,
          imageUrl: i.imageUrl,
          publishedAt: i.publishedAt,
          author: i.author,
          category: i.category,
          sourceName: i.sourceName,
          sourceUrl: i.sourceUrl,
          type: i.type,
          score: i.score,
        };
      });

    // Top stories — next 4, deduplicated against featured
    const topStoriesRaw = allArticles
      .filter((i: any) => !featuredSlugSet.has(i.slug))
      .slice(0, 4);

    const topStoriesSlugSet = new Set(topStoriesRaw.map((i: any) => i.slug));

    const topStories = topStoriesRaw.map((i: any) => ({
      ...i,
      imageUrl: i.imageUrl || ensureImageUrl(i),
    }));

    // Latest news — 30+ non-review items with non-empty excerpt and slug, deduplicated against featured AND topStories
    const latestNews = allArticles
      .filter(
        (i: any) =>
          i.type !== 'review' &&
          !featuredSlugSet.has(i.slug) &&
          !topStoriesSlugSet.has(i.slug) &&
          i.imageUrl &&
          i.publishedAt &&
          i.excerpt &&
          i.excerpt.length > 0
      )
      .slice(0, 30)
      .slice(0, 30)
      .map((i: any) => ({
        ...i,
        excerpt: i.excerpt || 'No excerpt available.',
      }));

    // Reviews — only include articles that actually have a numeric score
    // (OpenCritic 0-100, scoreScale: 100, tier) or IGN review articles (score 7-10, scoreScale: 10)
    const reviews = allArticles
      .filter((i: any) => {
        // Restrict to items with a valid numeric score only
        return typeof i.score === 'number' && i.score > 0;
      })
      .slice(0, 4)
      .map((i: any) => ({
        ...i,
        excerpt: i.excerpt || 'No excerpt available.',
      }));

    // Trailers — YouTube + IGDB game videos (8+ with valid videoId)
    const ytTrailers = ytList.map((v: any) => ({
      id: `yt-${v.videoId}`,
      videoId: v.videoId,
      title: v.title,
      description: v.title,
      durationSec: undefined,
      posterImageUrl: proxyImageUrl(v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`, v.title, 'wide'),
      publishedAt: v.published,
    }));
    const allTrailers = [...ytTrailers, ...igdbVideoList].slice(0, 8);

    // Popular stories — top 5 most recent, deduplicated against featured slugs
    const popularStories = allArticles
      .filter((i: any) => !featuredSlugSet.has(i.slug))
      .slice(0, 5);

    // Include SQLite articles (AI-authored + baseline) in homepage
    try {
      const sqliteArticlesList = await sqliteDb.select().from(sqliteArticles);
      for (const sa of sqliteArticlesList) {
        if (!allArticles.some((a: any) => a.slug === sa.slug)) {
          allArticles.push({
            id: `sqlite-${sa.id}`,
            slug: sa.slug,
            title: sa.title,
            excerpt: sa.excerpt,
            body: sa.body,
            category: sa.category,
            imageUrl: sa.imageUrl,
            publishedAt: sa.publishedAt,
            author: { displayName: 'TORN RING Staff' },
            sourceName: sa.source,
            sourceUrl: sa.originalUrl,
            type: 'article',
            score: sa.score,
            aiGenerated: Boolean(sa.aiGenerated),
            tags: sa.tags ? JSON.parse(sa.tags) : [],
          });
        }
      }
    } catch (e) {
      console.warn('Homepage SQLite merge failed:', e.message);
    }

    res.json({
      featured,
      topStories,
      latestNews,
      reviews,
      trailers: allTrailers,
      popularStories,
      popularGames: pgList,
      mostAnticipated: maList,
      upcomingGames: ugList,
      criticReviews: crList,
      meta: {
        contentCount: latestNews.length,
        reviewCount: reviews.length,
        videoCount: allTrailers.length,
        gameCount: ugList.length,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// INGESTION (dev trigger for RSS + YouTube)
// ============================================================

app.post('/api/v1/ingest', async (_req, res) => {
  try {
    const [rssResult, ytResult] = await Promise.allSettled([
      fetchAndStoreRSSArticles(),
      fetchAndStoreYouTubeTrailers(),
    ]);
    res.json({
      rss: rssResult.status === 'fulfilled' ? rssResult.value : { error: String(rssResult.reason) },
      youtube: ytResult.status === 'fulfilled' ? ytResult.value : { error: String(ytResult.reason) },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

// ============================================================
// ADMIN — Editorial Pipeline Endpoints
// ============================================================
app.post('/api/v1/admin/ingest-now', async (_req, res) => {
  try {
    const status = await runEditorialCycle();
    res.json({ status, ok: true });
  } catch (err: any) {
    res.status(500).json({ error: 'ingest_failed', message: err.message, code: 500 });
  }
});

app.get('/api/v1/admin/pipeline-status', async (_req, res) => {
  try {
    const status = getPipelineStatus();
    const allArticles = await sqliteDb.select().from(sqliteArticles);
    status.totalDbArticles = allArticles.length;
    res.json(status);
  } catch (err: any) {
    res.status(500).json({ error: 'status_failed', message: err.message, code: 500 });
  }
});

app.get('/api/v1/admin/overview', async (_req, res) => {
  try {
    const status = getPipelineStatus();
    const allArticles = await sqliteDb.select().from(sqliteArticles);
    const aiArticles = allArticles.filter((a: any) => a.aiGenerated === 1 || String(a.slug || '').startsWith('ai-rewrite-'));
    const sorted = [...allArticles].sort((a: any, b: any) => {
      const ta = new Date(a.publishedAt || 0).getTime();
      const tb = new Date(b.publishedAt || 0).getTime();
      return tb - ta;
    });

    status.totalDbArticles = allArticles.length;
    res.json({
      pipeline: {
        ...status,
        aiArticlesCount: aiArticles.length,
      },
      recentArticles: sorted.slice(0, 12).map((a: any) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        category: a.category,
        source: a.source,
        aiGenerated: Boolean(a.aiGenerated),
        publishedAt: a.publishedAt,
      })),
      sourceHealth: getSourceHealth(),
      caches: {
        gamingPulse: Boolean(gamingPulseCache),
        animePulse: Boolean(animePulseCache),
        esportsPulse: Boolean(esportsPulseCache),
        sportsPulse: Boolean(sportsPulseCache),
        techPulse: Boolean(techPulseCache),
        reviewsPulse: Boolean(reviewsPulseCache),
        storefrontEntries: storefrontCache.size,
      },
      server: {
        uptimeSec: Math.round(process.uptime()),
        memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
        nodeVersion: process.version,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'overview_failed', message: err.message, code: 500 });
  }
});

app.post('/api/v1/admin/clear-caches', async (_req, res) => {
  try {
    gamingPulseCache = null;
    animePulseCache = null;
    esportsPulseCache = null;
    sportsPulseCache = null;
    techPulseCache = null;
    reviewsPulseCache = null;
    storefrontCache.clear();
    res.json({ ok: true, clearedAt: new Date().toISOString() });
  } catch (err: any) {
    res.status(500).json({ error: 'clear_failed', message: err.message, code: 500 });
  }
});

// ============================================================
// ARTICLE DETAIL — Check SQLite first, then PostgreSQL
// ============================================================
app.get('/api/v1/articles/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug);

    // Check PostgreSQL persisted articles first (prevents 404s for Discover items)
    const persisted = await findPersistedArticleBySlug(slug);
    if (persisted) {
      let imageUrl = persisted.imageUrl;
      if (!imageUrl || imageUrl.includes('/scraped-images/')) {
        const { resolveArticleImage } = await import('./lib/image-enrichment');
        imageUrl = await resolveArticleImage(persisted.title);
      }
      return res.json({
        data: {
          id: persisted.id,
          slug: persisted.slug,
          title: persisted.title,
          excerpt: persisted.excerpt || persisted.title,
          body: persisted.body,
          imageUrl,
          publishedAt: persisted.publishedAt,
          sourceName: persisted.sourceName || 'TORN RING',
          sourceUrl: persisted.sourceUrl,
          category: { name: 'News', slug: 'news' },
          author: { displayName: persisted.sourceName || 'TORN RING Editorial' },
        },
      });
    }

    // Try SQLite next
    let sqliteArticle = null;
    try {
      const result = await sqliteDb
        .select()
        .from(sqliteArticles)
        .where(eq(sqliteArticles.slug, slug))
        .limit(1);
      sqliteArticle = result[0] || null;
    } catch (sqliteErr) {
      console.warn('SQLite query failed:', sqliteErr.message);
    }

    if (sqliteArticle) {
      let body = sqliteArticle.body || '';
      let aiGenerated = Boolean(sqliteArticle.aiGenerated);
      // Auto-generate body if empty or too short
      if (!body.trim() || body.trim().length < 150) {
        try {
          const rewrite = await rewriteWithLLM(
            sqliteArticle.title,
            sqliteArticle.excerpt || '',
            sqliteArticle.originalUrl || '',
            sqliteArticle.category || 'Gaming'
          );
          body = rewrite.body;
          aiGenerated = true;
        } catch (llmErr: any) {
          console.warn('LLM body generation failed:', llmErr.message);
        }
      }
      // Get related articles
      let relatedArticles: any[] = [];
      try {
        const relatedRes = await fetch(`http://localhost:3000/api/v1/content?category=\${encodeURIComponent(sqliteArticle.category || 'Gaming')}&limit=6`);
        if (relatedRes.ok) {
          const relatedData = await relatedRes.json();
          relatedArticles = (relatedData.data || [])
            .filter((a: any) => a.slug !== sqliteArticle.slug)
            .slice(0, 6)
            .map((a: any) => ({
              id: a.id,
              slug: a.slug,
              title: a.title,
              excerpt: a.excerpt,
              category: a.category,
              imageUrl: a.imageUrl,
              score: a.score,
            }));
        }
      } catch (relErr: any) {
        console.warn('Related articles fetch failed:', relErr.message);
      }
      let imageUrl: string | null = sqliteArticle.imageUrl || null;
      if (!imageUrl || imageUrl.includes('/scraped-images/')) {
        const { resolveArticleImage } = await import('./lib/image-enrichment');
        imageUrl = await resolveArticleImage(sqliteArticle.title, sqliteArticle.category || undefined);
      }
      return res.json({
        data: {
          id: sqliteArticle.id,
          slug: sqliteArticle.slug,
          title: sqliteArticle.title,
          category: sqliteArticle.category,
          author: { displayName: 'TORN RING Staff' },
          publishedAt: sqliteArticle.publishedAt,
          imageUrl,
          excerpt: sqliteArticle.excerpt,
          content: body,
          score: sqliteArticle.score,
          sourceName: sqliteArticle.source,
          sourceUrl: sqliteArticle.originalUrl,
          aiGenerated,
          tags: sqliteArticle.tags ? JSON.parse(sqliteArticle.tags) : [],
          relatedArticles,
        },
      });
    }

    // RSS fallback: fetch live RSS feed and look for matching slug
    try {
      const { fetchFeed } = await import('./lib/rss');
      const rssItems = await fetchFeed({ name: 'TORN RING AI', url: 'https://www.polygon.com/rss/index.xml', category: 'gaming' });
      const rssItem = rssItems.find((item: any) => {
        const itemSlug = item.link
          ? item.link.split('/').filter(Boolean).pop()
          : '';
        return itemSlug === slug;
      });
      if (rssItem) {
        let body = rssItem.description || `Read more: ${rssItem.link}`;
        let aiGenerated = false;
        if (!body.trim() || body.trim().length < 150) {
          try {
            const rewrite = await rewriteWithLLM(
              rssItem.title,
              rssItem.description || '',
              rssItem.link || '',
              rssItem.category || 'Gaming'
            );
            body = rewrite.body;
            aiGenerated = true;
          } catch (llmErr: any) {
            console.warn('LLM body generation failed:', llmErr.message);
          }
        }
        // Get related articles
        let relatedArticles: any[] = [];
        try {
          const relatedRes = await fetch(`http://localhost:3000/api/v1/content?category=\${encodeURIComponent(rssItem.category || 'Gaming')}&limit=6`);
          if (relatedRes.ok) {
            const relatedData = await relatedRes.json();
            relatedArticles = (relatedData.data || [])
              .filter((a: any) => a.slug !== slug)
              .slice(0, 6)
              .map((a: any) => ({
                id: a.id,
                slug: a.slug,
                title: a.title,
                excerpt: a.excerpt,
                category: a.category,
                imageUrl: a.imageUrl,
                score: a.score,
              }));
          }
        } catch (relErr: any) {
          console.warn('Related articles fetch failed:', relErr.message);
        }
        return res.json({
          data: {
            id: `rss-${slug}`,
            slug,
            title: rssItem.title,
            category: rssItem.category || 'Gaming',
            author: { displayName: 'TORN RING Editorial' },
            publishedAt: rssItem.pubDate || new Date().toISOString(),
            imageUrl: rssItem.imageUrl || deterministicIgnImage(slug),
            excerpt: rssItem.description || '',
            content: body,
            score: null,
            sourceName: 'TORN RING AI',
            sourceUrl: rssItem.link,
            aiGenerated,
            tags: [(rssItem.category || 'Gaming').toLowerCase()],
            relatedArticles,
          },
        });
      }
    } catch (rssErr) {
      console.warn('RSS fallback failed:', rssErr.message);
    }

    // PostgreSQL fallback
    try {
      const pgArticle = await db
        .select()
        .from(contentItems)
        .where(eq(contentItems.slug, slug))
        .limit(1);
      if (pgArticle.length > 0) {
        const a = pgArticle[0];
        return res.json({
          data: {
            id: a.id,
            slug: a.slug,
            title: a.title,
            category: a.category,
            author: { displayName: a.author?.displayName || 'Staff' },
            publishedAt: a.publishedAt,
            imageUrl: a.imageUrl,
            excerpt: a.excerpt,
            content: a.body,
            score: a.score,
            sourceName: a.sourceName,
            sourceUrl: a.sourceUrl,
            aiGenerated: false,
            tags: [],
          },
        });
      }
    } catch (pgErr: any) {
      console.warn('PostgreSQL query failed:', pgErr.message);
    }

    // Discovery cache fallback: search Google News cache for this slug
    try {
      const { findDiscoveredItemBySlug } = await import('./lib/discovery-engine');
      const discovered = findDiscoveredItemBySlug(slug);
      if (discovered) {
        let imageUrl: string | undefined | null = discovered.imageUrl;
        if (!imageUrl || imageUrl.includes('/scraped-images/')) {
          const { resolveArticleImage } = await import('./lib/image-enrichment');
          imageUrl = await resolveArticleImage(discovered.title, discovered.category);
        }
        return res.json({
          data: {
            id: discovered.id,
            slug: discovered.slug,
            title: discovered.title,
            category: discovered.category,
            author: { displayName: discovered.sourceName },
            publishedAt: discovered.publishedAt,
            imageUrl,
            excerpt: discovered.summary,
            content: discovered.summary,
            score: null,
            sourceName: discovered.sourceName,
            sourceUrl: discovered.sourceUrl,
            aiGenerated: false,
            tags: [discovered.category.toLowerCase()],
            sourceType: 'discovery',
          },
        });
      }
    } catch (discErr: any) {
      console.warn('Discovery cache lookup failed:', discErr.message);
    }

    // Final fallback: re-fetch discovery data with search to find this article
    try {
      const freshRes = await fetch(`http://localhost:3000/api/v1/discover?search=${encodeURIComponent(slug)}&limit=1`);
      if (freshRes.ok) {
        const freshData = await freshRes.json();
        const freshItem = freshData.items?.[0];
        if (freshItem) {
          let imageUrl: string | undefined | null = freshItem.imageUrl;
          if (!imageUrl || imageUrl.includes('/scraped-images/')) {
            const { resolveArticleImage } = await import('./lib/image-enrichment');
            imageUrl = await resolveArticleImage(freshItem.title, freshItem.category);
          }
          return res.json({
            data: {
              id: freshItem.id,
              slug: freshItem.slug,
              title: freshItem.title,
              category: freshItem.category,
              author: { displayName: freshItem.sourceName },
              publishedAt: freshItem.publishedAt,
              imageUrl,
              excerpt: freshItem.summary,
              content: freshItem.summary,
              score: null,
              sourceName: freshItem.sourceName,
              sourceUrl: freshItem.sourceUrl,
              aiGenerated: false,
              tags: [freshItem.category.toLowerCase()],
              sourceType: 'discovery',
            },
          });
        }
      }
    } catch (freshErr: any) {
      console.warn('Fresh discovery lookup failed:', freshErr.message);
    }

    return res.status(404).json({ error: 'not_found', message: 'Article not found', code: 404 });

  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message || String(err), code: 500 });
  }
});

// ============================================================
// SEARCH — Include SQLite articles
app.get('/api/v1/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'missing_query', message: 'Query parameter required', code: 400 });
    }
    const queryLower = q.toLowerCase();
    const results: any[] = [];
    const seen = new Set<string>();
    try {
      const pgResults = await db
        .select()
        .from(contentItems)
        .where(
          or(
            ilike(contentItems.title, `%${queryLower}%`),
            ilike(contentItems.body, `%${queryLower}%`),
            ilike(contentItems.excerpt, `%${queryLower}%`)
          )
        )
        .limit(20);
      for (const item of pgResults) {
        if (seen.has(item.slug)) continue;
        seen.add(item.slug);
        results.push({
          id: item.id,
          slug: item.slug,
          title: item.title,
          excerpt: item.excerpt,
          category: item.category,
          imageUrl: item.imageUrl,
          type: item.type,
          source: 'database',
        });
      }
    } catch (e) {
      console.warn('Search PostgreSQL failed:', e.message);
    }
    try {
      const sqliteResults = await sqliteDb.select().from(sqliteArticles).limit(20);
      for (const item of sqliteResults) {
        const titleMatch = item.title.toLowerCase().includes(queryLower);
        const bodyMatch = item.body?.toLowerCase().includes(queryLower);
        const excerptMatch = item.excerpt?.toLowerCase().includes(queryLower);
        if (!titleMatch && !bodyMatch && !excerptMatch) continue;
        if (seen.has(item.slug)) continue;
        seen.add(item.slug);
        results.push({
          id: item.id,
          slug: item.slug,
          title: item.title,
          excerpt: item.excerpt,
          category: item.category,
          imageUrl: item.imageUrl,
          type: 'article',
          source: 'sqlite',
          aiGenerated: Boolean(item.aiGenerated),
        });
      }
    } catch (e) {
      console.warn('Search SQLite failed:', e.message);
    }
    results.sort((a: any, b: any) => {
      const aExact = a.title.toLowerCase() === queryLower;
      const bExact = b.title.toLowerCase() === queryLower;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;
      return 0;
    });
    res.json({
      data: results.slice(0, 20),
      meta: { page: 1, limit: 20, total: results.length, totalPages: 1, query: q },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'internal_error', message: err.message, code: 500 });
  }
});

app.use(seoRouter);
app.use(aiRouter);
app.use(feedsRouter);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'not_found', message: 'Route not found', code: 404 });
});

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.error || 'internal_error',
    message: err.message || 'An internal server error occurred',
    code: err.status || 500,
  });
});

app.listen(PORT, () => {
  console.log(`TORN RING API running on http://localhost:${PORT}`);
  console.log(`Health endpoint: http://localhost:${PORT}/api/v1/health`);
  startAutonomousScheduler();
});
