const imageCache = new Map<string, { url: string | null; expiresAt: number }>();
const IMAGE_CACHE_TTL_MS = 2 * 60 * 60 * 1000;

const TMDB_IMG = 'https://image.tmdb.org/t/p/w780';

function cleanTitleForSearch(title: string): string {
  const spaced = !title.includes(' ') && title.includes('-') ? title.replace(/-/g, ' ') : title;
  return spaced
    .replace(/\s+[-|–—]\s+[^-|–—]{2,45}$/, '')
    .replace(/[‘’“”"'`!?()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractCandidateQueries(title: string): string[] {
  const cleaned = cleanTitleForSearch(title);
  const candidates: string[] = [];

  // 1. Multi-word capitalized proper noun phrases (e.g. "Robert Downey Jr.", "Avengers Doomsday", "GTA 6")
  const properMatches = cleaned.match(/\b([A-Z][a-zA-Z0-9.']+(?:\s+(?:of|the|and|for|in|on|Jr\.?|Sr\.?|II|III|IV|[A-Z][a-zA-Z0-9.']+)){1,4})/g);
  if (properMatches) {
    for (const m of properMatches) {
      const trimmed = m.trim().replace(/^(How|Why|What|When|Where|Who|Watch|Read|This|That|Here|Best|Top)\s+/i, '');
      if (trimmed.length >= 4) {
        candidates.push(trimmed);
      }
    }
  }

  // 2. Fallback: strip common lead-in words and take first 4 meaningful words
  const stripped = cleaned
    .replace(/^(How|Why|What|When|Where|Who|Watch|Is|Are|The|A|An)\s+/i, '')
    .split(/\s+/)
    .slice(0, 4)
    .join(' ');
  if (stripped.length >= 3) candidates.push(stripped);

  return [...new Set(candidates)].slice(0, 3);
}

function wordsOverlap(a: string, b: string): boolean {
  const wa = new Set(a.toLowerCase().split(/\W+/).filter((w) => w.length >= 3));
  const wb = b.toLowerCase().split(/\W+/).filter((w) => w.length >= 3);
  return wb.some((w) => wa.has(w));
}

async function fetchWikipediaImage(query: string): Promise<string | null> {
  try {
    const directRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.replace(/\s+/g, '_'))}`,
      {
        headers: { 'User-Agent': 'TornRingBot/1.0 (https://localhost:5173)' },
        signal: AbortSignal.timeout(3000),
      }
    );
    if (directRes.ok) {
      const j: any = await directRes.json();
      const img = j?.originalimage?.source || j?.thumbnail?.source;
      if (img && typeof img === 'string' && wordsOverlap(query, j?.title || query)) return img;
    }

    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=1`,
      {
        headers: { 'User-Agent': 'TornRingBot/1.0 (https://localhost:5173)' },
        signal: AbortSignal.timeout(3000),
      }
    );
    if (searchRes.ok) {
      const sj: any = await searchRes.json();
      const pageTitle = sj?.query?.search?.[0]?.title;
      if (pageTitle && wordsOverlap(query, pageTitle)) {
        const sumRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle.replace(/\s+/g, '_'))}`,
          {
            headers: { 'User-Agent': 'TornRingBot/1.0 (https://localhost:5173)' },
            signal: AbortSignal.timeout(3000),
          }
        );
        if (sumRes.ok) {
          const sumJson: any = await sumRes.json();
          const img = sumJson?.originalimage?.source || sumJson?.thumbnail?.source;
          if (img && typeof img === 'string') return img;
        }
      }
    }
  } catch {
    // Ignore Wikipedia timeouts
  }
  return null;
}

async function fetchTmdbImage(query: string): Promise<string | null> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://api.tmdb.org/3/search/multi?api_key=${apiKey}&query=${encodeURIComponent(query)}`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (!res.ok) return null;
    const j: any = await res.json();
    const hit = (j?.results || []).find(
      (r: any) =>
        (r.backdrop_path || r.poster_path || r.profile_path) &&
        wordsOverlap(query, r.title || r.name || '')
    );
    const path = hit?.backdrop_path || hit?.profile_path || hit?.poster_path;
    return path ? `${TMDB_IMG}${path}` : null;
  } catch {
    return null;
  }
}

async function fetchRawgImage(query: string): Promise<string | null> {
  const apiKey = process.env.RAWG_API_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://api.rawg.io/api/games?key=${apiKey}&search=${encodeURIComponent(query)}&page_size=1`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (!res.ok) return null;
    const j: any = await res.json();
    const hit = j?.results?.[0];
    if (hit?.background_image && wordsOverlap(query, hit?.name || '')) {
      return hit.background_image;
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchRedditImage(query: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&limit=5&sort=relevance`,
      {
        headers: { 'User-Agent': 'TornRingBot/1.0' },
        signal: AbortSignal.timeout(3500),
      }
    );
    if (!res.ok) return null;
    const j: any = await res.json();
    for (const child of j?.data?.children || []) {
      const p = child?.data;
      const preview = p?.preview?.images?.[0]?.source?.url?.replace(/&amp;/g, '&');
      if (preview && preview.startsWith('http')) return preview;
      if (p?.thumbnail && p.thumbnail.startsWith('http')) return p.thumbnail;
    }
  } catch {
    // Ignore Reddit errors
  }
  return null;
}

export async function resolveArticleImage(title: string, category?: string): Promise<string | null> {
  if (!title || title.trim().length < 3) return null;

  const cacheKey = `${(category || '').toLowerCase()}:${title.toLowerCase().trim()}`;
  const cached = imageCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const queries = extractCandidateQueries(title);
  const cat = (category || '').toLowerCase();
  const isGaming = ['gaming', 'games', 'reviews', 'guides', 'esports'].includes(cat);
  let found: string | null = null;

  for (const q of queries) {
    if (isGaming) {
      found = (await fetchTmdbImage(q)) || (await fetchRawgImage(q)) || (await fetchWikipediaImage(q));
    } else {
      found = (await fetchTmdbImage(q)) || (await fetchWikipediaImage(q));
    }
    if (found) break;
  }

  if (!found && queries[0]) {
    found = await fetchRedditImage(queries[0]);
  }

  if (found) {
    imageCache.set(cacheKey, { url: found, expiresAt: Date.now() + IMAGE_CACHE_TTL_MS });
  }
  return found;
}

export async function enrichItemsWithImages<
  T extends { title: string; imageUrl?: string | null; category?: string }
>(items: T[], maxLookups = 12): Promise<T[]> {
  const needsImage = items.filter((i) => !i.imageUrl || i.imageUrl.includes('/scraped-images/')).slice(0, maxLookups);
  if (needsImage.length === 0) return items;

  const concurrency = 4;
  for (let i = 0; i < needsImage.length; i += concurrency) {
    const batch = needsImage.slice(i, i + concurrency);
    await Promise.allSettled(
      batch.map(async (item) => {
        const resolved = await resolveArticleImage(item.title, item.category);
        if (resolved) {
          item.imageUrl = resolved;
        }
      })
    );
  }
  return items;
}
