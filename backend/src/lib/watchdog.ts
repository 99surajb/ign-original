import { eq, isNull, or } from 'drizzle-orm';
import { db } from '../db/index';
import { contentItems } from '../db/schema';
import { resolveArticleImage } from './image-enrichment';

export interface ProviderCheck {
  name: string;
  status: 'OK' | 'DEGRADED';
  latencyMs: number;
  httpStatus?: number;
}

export interface WatchdogReport {
  running: boolean;
  lastRunAt: string | null;
  totalSweeps: number;
  imagesRepairedTotal: number;
  lastImagesRepaired: number;
  providers: ProviderCheck[];
}

const report: WatchdogReport = {
  running: false,
  lastRunAt: null,
  totalSweeps: 0,
  imagesRepairedTotal: 0,
  lastImagesRepaired: 0,
  providers: [],
};

async function probe(name: string, url: string, headers: Record<string, string> = {}): Promise<ProviderCheck> {
  const start = Date.now();
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
    return {
      name,
      status: r.ok ? 'OK' : 'DEGRADED',
      latencyMs: Date.now() - start,
      httpStatus: r.status,
    };
  } catch {
    return {
      name,
      status: 'DEGRADED',
      latencyMs: Date.now() - start,
    };
  }
}

export async function runWatchdogSweep(): Promise<WatchdogReport> {
  if (report.running) return report;
  report.running = true;

  try {
    const tmdbKey = process.env.TMDB_API_KEY || '';
    const rawgKey = process.env.RAWG_API_KEY || '';
    const pandaToken = process.env.PANDASCORE_API_TOKEN || '';
    const omdbKey = process.env.OMDB_API_KEY || '';

    const checks = await Promise.all([
      probe('TMDB', `https://api.tmdb.org/3/configuration?api_key=${tmdbKey}`),
      probe('RAWG', `https://api.rawg.io/api/games?key=${rawgKey}&page_size=1`),
      probe('PandaScore', 'https://api.pandascore.co/matches/running?per_page=1', {
        Authorization: `Bearer ${pandaToken}`,
      }),
      probe('jikan-edge', 'https://jikan.lucashdo.com/v1/top/anime'),
      probe('MangaDex', 'https://api.mangadex.org/manga?limit=1'),
      probe('CheapShark', 'https://www.cheapshark.com/api/1.0/deals?pageSize=1'),
      probe('Dev.to', 'https://dev.to/api/articles?per_page=1'),
      probe('Spaceflight News', 'https://api.spaceflightnewsapi.net/v4/articles/?limit=1'),
      probe('Hacker News', 'https://hacker-news.firebaseio.com/v0/topstories.json'),
      probe('ESPN', 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/news?limit=1'),
      probe('OMDb', `https://www.omdbapi.com/?apikey=${omdbKey}&i=tt1375666`),
    ]);

    // Repair missing images in PostgreSQL content_items (up to 8 per sweep)
    let repaired = 0;
    try {
      const missing = await db
        .select({ id: contentItems.id, title: contentItems.title })
        .from(contentItems)
        .where(or(isNull(contentItems.imageUrl), eq(contentItems.imageUrl, '')))
        .limit(8);

      for (const row of missing) {
        const img = await resolveArticleImage(row.title);
        if (img) {
          await db
            .update(contentItems)
            .set({ imageUrl: img })
            .where(eq(contentItems.id, row.id));
          repaired += 1;
        }
      }
    } catch {
      // Ignore if Postgres is temporarily unreachable
    }

    report.providers = checks;
    report.lastImagesRepaired = repaired;
    report.imagesRepairedTotal += repaired;
    report.totalSweeps += 1;
    report.lastRunAt = new Date().toISOString();
  } finally {
    report.running = false;
  }

  return report;
}

export function getWatchdogReport(): WatchdogReport {
  return report;
}

let watchdogStarted = false;
export function startWatchdogScheduler(): void {
  if (watchdogStarted) return;
  watchdogStarted = true;

  setTimeout(() => {
    void runWatchdogSweep();
  }, 12_000);

  setInterval(() => {
    void runWatchdogSweep();
  }, 10 * 60 * 1000);
}
