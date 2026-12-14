/**
 * Zero-cost YouTube channel RSS fetcher for gaming trailers.
 * Uses youtube.com/feeds/videos.xml?channel_id=CHANNEL_ID (no API key required).
 * Parses Atom XML with regex and inserts trailers into the videos table.
 */

import { db } from './db';
import { videos, categories } from '../db/schema';
import { eq } from 'drizzle-orm';

const ADMIN_USER_ID = '11111111-1111-1111-1111-111111111111';

export interface YouTubeVideo {
  videoId: string;
  title: string;
  description?: string;
  publishedAt?: string;
  thumbnailUrl?: string;
}

export interface YouTubeChannel {
  name: string;
  channelId: string;
  url: string;
}

/**
 * IGN's official YouTube channel (no API key required).
 */
export const YOUTUBE_CHANNELS: YouTubeChannel[] = [
  {
    name: 'IGN',
    channelId: 'UCKy1dAqELo0zrOtPkf0eTMw',
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCKy1dAqELo0zrOtPkf0eTMw',
  },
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

function parseDate(dateStr?: string): Date {
  if (!dateStr) return new Date();
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date() : d;
}

function extractTag(xml: string, tag: string): string | undefined {
  // Handle namespaced tags like <yt:videoId> and <media:thumbnail>
  const regex = new RegExp(`<(?:\\w+:)?${tag}\\b[^>]*>([\\s\\S]*?)<\\/\\w+:?${tag}>`, 'i');
  const match = regex.exec(xml);
  if (!match) return undefined;
  return stripHtml(match[1]);
}

function extractAttr(xml: string, tag: string, attr: string): string | undefined {
  const regex = new RegExp(`<(?:\\w+:)?${tag}\\b[^>]*\\s${attr}=[\"']([^\"']*)[\"']`, 'i');
  const match = regex.exec(xml);
  return match ? match[1] : undefined;
}

async function fetchYouTubeChannel(channel: YouTubeChannel): Promise<YouTubeVideo[]> {
  try {
    const res = await fetch(channel.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TORN RING YouTube fetcher/1.0)',
        Accept: 'application/atom+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      console.warn(`YouTube ${channel.name}: HTTP ${res.status}`);
      return [];
    }
    const xml = await res.text();

    const entries: string[] = [];
    const entryRegex = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
    let match: RegExpExecArray | null;
    while ((match = entryRegex.exec(xml)) !== null) {
      entries.push(match[1]);
    }

    return entries.map((entry) => {
      const videoId = extractTag(entry, 'videoId') || '';
      let title = stripHtml(extractTag(entry, 'title') || '');
      let description =
        stripHtml(extractTag(entry, 'description') || extractTag(entry, 'summary') || '');
      const publishedAt = extractTag(entry, 'published');
      // YouTube Atom feed provides media:thumbnail with url attribute
      const thumbnailUrl =
        extractAttr(entry, 'thumbnail', 'url') ||
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

      // YouTube RSS titles sometimes include channel metadata on extra lines.
      // Take the first non-empty line, trim, and strip known noise patterns.
      title = title
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
        .find((l) => !l.startsWith('http') && !l.startsWith('IGN') && !l.match(/^\d{4}-\d{2}-\d{2}/)) || title.trim();

      // Description may also contain channel boilerplate — keep only the first paragraph.
      description = description
        .split('\n\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0)[0] || description.trim();

      return {
        videoId,
        title,
        description,
        publishedAt,
        thumbnailUrl: thumbnailUrl.startsWith('http')
          ? thumbnailUrl
          : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      };
    }).filter((v) => v.videoId && v.title);
  } catch (err: any) {
    console.warn(`YouTube ${channel.name} failed: ${err.message}`);
    return [];
  }
}

export async function fetchAndStoreYouTubeTrailers(): Promise<{
  fetched: number;
  inserted: number;
  skipped: number;
  errors: string[];
}> {
  let fetched = 0;
  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];

  // Ensure the videos category exists
  let [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, 'videos'))
    .limit(1);
  if (!category) {
    const [newCat] = await db
      .insert(categories)
      .values({ slug: 'videos', name: 'Videos', sortOrder: 6 })
      .returning();
    category = newCat;
  }

  const videosCatId = category.id;

  for (const channel of YOUTUBE_CHANNELS) {
    const videosList = await fetchYouTubeChannel(channel);
    fetched += videosList.length;

    for (const video of videosList) {
      // Deduplicate by slug using YouTube video ID
      const slug = `youtube-${video.videoId}`;
      const existing = await db
        .select()
        .from(videos)
        .where(eq(videos.slug, slug))
        .limit(1);

      if (existing.length > 0) {
        skipped++;
        continue;
      }

      const publishedAt = parseDate(video.publishedAt);

      try {
        await db.insert(videos).values({
          slug,
          title: video.title,
          description: video.description || `Watch on YouTube: ${video.title}`,
          durationSec: undefined,
          hlsManifestUrl: undefined,
          mp4FallbackUrl: `https://www.youtube.com/watch?v=${video.videoId}`,
          posterImageUrl: video.thumbnailUrl,
          authorId: ADMIN_USER_ID,
          categoryId: videosCatId,
          status: 'published',
          publishedAt,
          featured: false,
        });
        inserted++;
      } catch (err: any) {
        errors.push(`${channel.name}: ${err.message}`);
      }
    }
  }

  return { fetched, inserted, skipped, errors };
}
