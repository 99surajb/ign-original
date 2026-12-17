import { Router } from 'express';

export const moviesRouter = Router();

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP = 'https://image.tmdb.org/t/p/w1280';

async function fetchTmdbJson(url: string, timeoutMs = 15000): Promise<any | null> {
  let lastErr: any;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`TMDB HTTP ${r.status}`);
      return await r.json();
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }
  throw lastErr;
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

function mapTmdbCard(m: any, mediaType?: 'movie' | 'tv') {
  const type = mediaType || (m.media_type === 'tv' || m.name ? 'tv' : 'movie');
  const title = m.title || m.name || 'Untitled';
  return {
    id: m.id,
    mediaType: type,
    slug: `${m.id}-${slugify(title)}`,
    title,
    overview: m.overview || '',
    posterUrl: m.poster_path ? `${TMDB_IMG}${m.poster_path}` : null,
    backdropUrl: m.backdrop_path ? `${TMDB_BACKDROP}${m.backdrop_path}` : null,
    releaseDate: m.release_date || m.first_air_date || '',
    rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
  };
}

let cachedSections: { data: any; expiresAt: number } | null = null;

moviesRouter.get('/api/v1/movies/sections', async (_req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return res.json({ data: null });
  if (cachedSections && Date.now() < cachedSections.expiresAt) {
    return res.json({ data: cachedSections.data });
  }

  const urls = {
    trendingDay: `https://api.tmdb.org/3/trending/all/day?api_key=${apiKey}`,
    trendingWeek: `https://api.tmdb.org/3/trending/all/week?api_key=${apiKey}`,
    popularMovies: `https://api.tmdb.org/3/movie/popular?api_key=${apiKey}`,
    popularTv: `https://api.tmdb.org/3/tv/popular?api_key=${apiKey}`,
    topRatedMovies: `https://api.tmdb.org/3/movie/top_rated?api_key=${apiKey}`,
    topRatedTv: `https://api.tmdb.org/3/tv/top_rated?api_key=${apiKey}`,
  };

  try {
    const entries = await Promise.allSettled(
      Object.entries(urls).map(async ([key, url]) => {
        const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!r.ok) return [key, []] as const;
        const json: any = await r.json();
        const typeHint = key.endsWith('Tv') ? 'tv' : key.endsWith('Movies') ? 'movie' : undefined;
        return [key, (json.results || []).map((m: any) => mapTmdbCard(m, typeHint))] as const;
      })
    );
    const data: Record<string, any[]> = {};
    for (const resItem of entries) {
      if (resItem.status === 'fulfilled') {
        const [k, v] = resItem.value;
        data[k] = v;
      }
    }
    if (Object.values(data).some((arr) => arr.length > 0)) {
      cachedSections = { data, expiresAt: Date.now() + 15 * 60 * 1000 };
    }
    return res.json({ data });
  } catch {
    return res.json({ data: {} });
  }
});

moviesRouter.get('/api/v1/movies/list', async (req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return res.json({ data: [], page: 1, totalPages: 1 });

  const type = String(req.query.type || 'popular');
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const q = String(req.query.q || '').trim();

  const allowedTypes = new Set(['popular', 'top_rated', 'upcoming', 'now_playing']);
  const endpoint = q
    ? `https://api.tmdb.org/3/search/multi?api_key=${apiKey}&query=${encodeURIComponent(q)}&page=${page}`
    : `https://api.tmdb.org/3/movie/${allowedTypes.has(type) ? type : 'popular'}?api_key=${apiKey}&page=${page}`;

  try {
    const r = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.json({ data: [], page, totalPages: 1 });
    const json: any = await r.json();
    const data = (json.results || [])
      .filter((m: any) => m.media_type !== 'person')
      .map((m: any) => mapTmdbCard(m, q ? undefined : 'movie'));
    return res.json({ data, page, totalPages: json.total_pages || 1 });
  } catch {
    return res.json({ data: [], page, totalPages: 1 });
  }
});

const detailCache = new Map<string, { data: any; expiresAt: number }>();

async function handleTmdbDetail(mediaType: 'movie' | 'tv', idOrSlug: string) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return null;

  const cacheKey = `${mediaType}:${idOrSlug}`;
  const cached = detailCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const idMatch = /^(\d+)/.exec(idOrSlug);
  let tmdbId = idMatch ? idMatch[1] : null;

  if (!tmdbId) {
    const searchJson = await fetchTmdbJson(
      `https://api.tmdb.org/3/search/${mediaType}?api_key=${apiKey}&query=${encodeURIComponent(idOrSlug.replace(/-/g, ' '))}`,
      12000
    );
    tmdbId = searchJson?.results?.[0]?.id ? String(searchJson.results[0].id) : null;
  }
  if (!tmdbId) return null;

  const m = await fetchTmdbJson(
    `https://api.tmdb.org/3/${mediaType}/${tmdbId}?api_key=${apiKey}&append_to_response=credits,videos,similar,recommendations`,
    20000
  );
  if (!m) return null;

  const videos = (m.videos?.results || [])
    .filter((v: any) => v.site === 'YouTube')
    .sort((a: any, b: any) => {
      const score = (v: any) => (v.official ? 2 : 0) + (v.type === 'Trailer' ? 3 : v.type === 'Teaser' ? 1 : 0);
      return score(b) - score(a);
    })
    .slice(0, 12)
    .map((v: any) => ({
      id: v.id,
      key: v.key,
      name: v.name,
      type: v.type,
      official: Boolean(v.official),
    }));

  const trailer = videos.find((v: any) => v.type === 'Trailer') || videos[0];

  const crew = m.credits?.crew || [];
  const directors = crew.filter((c: any) => c.job === 'Director').map((c: any) => c.name);
  const writers = crew
    .filter((c: any) => ['Writer', 'Screenplay', 'Story'].includes(c.job))
    .map((c: any) => c.name);

  const cast = (m.credits?.cast || []).map((c: any) => ({
    id: c.id,
    name: c.name,
    character: c.character,
    image: c.profile_path ? `${TMDB_IMG}${c.profile_path}` : null,
  }));

  const title = m.title || m.name || 'Untitled';
  const omdbKey = process.env.OMDB_API_KEY;
  let omdb: any = null;
  if (omdbKey) {
    try {
      const omdbParam = m.imdb_id ? `i=${encodeURIComponent(m.imdb_id)}` : `t=${encodeURIComponent(title)}`;
      const omdbRes = await fetch(`https://www.omdbapi.com/?apikey=${omdbKey}&${omdbParam}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (omdbRes.ok) {
        const oj: any = await omdbRes.json();
        if (oj?.Response === 'True') {
          const rt = (oj.Ratings || []).find((r: any) => r.Source === 'Rotten Tomatoes')?.Value || null;
          omdb = {
            imdbRating: oj.imdbRating && oj.imdbRating !== 'N/A' ? oj.imdbRating : null,
            rottenTomatoes: rt,
            metacritic: oj.Metascore && oj.Metascore !== 'N/A' ? oj.Metascore : null,
            awards: oj.Awards && oj.Awards !== 'N/A' ? oj.Awards : null,
            boxOffice: oj.BoxOffice && oj.BoxOffice !== 'N/A' ? oj.BoxOffice : null,
          };
        }
      }
    } catch {
      // Optional OMDb enrichment
    }
  }

  const result = {
    id: m.id,
    mediaType,
    category: mediaType === 'tv' ? 'TV' : 'Movies',
    slug: `${m.id}-${slugify(title)}`,
    title,
    tagline: m.tagline || '',
    status: m.status || 'Released',
    overview: m.overview || '',
    posterUrl: m.poster_path ? `${TMDB_IMG}${m.poster_path}` : null,
    backdropUrl: m.backdrop_path ? `${TMDB_BACKDROP}${m.backdrop_path}` : null,
    releaseDate: m.release_date || m.first_air_date || '',
    runtime: m.runtime || (Array.isArray(m.episode_run_time) ? m.episode_run_time[0] : null) || null,
    seasons: m.number_of_seasons || null,
    episodes: m.number_of_episodes || null,
    rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
    omdb,
    genres: (m.genres || []).map((g: any) => g.name),
    directors: [...new Set(directors)].slice(0, 3),
    writers: [...new Set(writers)].slice(0, 3),
    trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
    videos,
    cast,
    similar: (m.similar?.results || []).slice(0, 10).map((x: any) => mapTmdbCard(x, mediaType)),
    recommendations: (m.recommendations?.results || []).slice(0, 10).map((x: any) => mapTmdbCard(x, mediaType)),
  };
  detailCache.set(cacheKey, { data: result, expiresAt: Date.now() + 30 * 60 * 1000 });
  return result;
}

moviesRouter.get('/api/v1/movies/detail/:idOrSlug', async (req, res) => {
  try {
    const data = await handleTmdbDetail('movie', String(req.params.idOrSlug));
    if (!data) return res.status(404).json({ error: 'not_found' });
    return res.json({ data });
  } catch (err) {
    console.error('[movies/detail] error:', err);
    return res.status(500).json({ error: 'internal_error' });
  }
});

moviesRouter.get('/api/v1/tv/detail/:idOrSlug', async (req, res) => {
  try {
    const data = await handleTmdbDetail('tv', String(req.params.idOrSlug));
    if (!data) return res.status(404).json({ error: 'not_found' });
    return res.json({ data });
  } catch (err) {
    console.error('[tv/detail] error:', err);
    return res.status(500).json({ error: 'internal_error' });
  }
});

const personCache = new Map<string, { data: any; expiresAt: number }>();

moviesRouter.get('/api/v1/person/:id', async (req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return res.status(404).json({ error: 'not_found' });
  const id = String(req.params.id).replace(/[^0-9]/g, '');
  if (!id) return res.status(400).json({ error: 'bad_request' });

  const cached = personCache.get(id);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json({ data: cached.data });
  }

  try {
    const p = await fetchTmdbJson(
      `https://api.tmdb.org/3/person/${id}?api_key=${apiKey}&append_to_response=combined_credits,external_ids`,
      15000
    );
    if (!p) return res.status(404).json({ error: 'not_found' });

    const today = new Date().toISOString().slice(0, 10);
    const rawCast: any[] = p.combined_credits?.cast || [];
    const seenIds = new Set<number>();
    const uniqueCast = rawCast.filter((c: any) => {
      if (!c.id || seenIds.has(c.id)) return false;
      seenIds.add(c.id);
      return true;
    });

    const upcomingProjects = uniqueCast
      .filter((c: any) => {
        const d = c.release_date || c.first_air_date || '';
        return d && d > today;
      })
      .sort((a: any, b: any) => {
        const da = a.release_date || a.first_air_date || '9999';
        const db = b.release_date || b.first_air_date || '9999';
        return da.localeCompare(db);
      })
      .slice(0, 12)
      .map((c: any) => ({
        ...mapTmdbCard(c),
        character: c.character || '',
      }));

    const upcomingIds = new Set(upcomingProjects.map((u: any) => u.id));

    const credits = uniqueCast
      .filter((c: any) => c.poster_path && !upcomingIds.has(c.id))
      .sort((a: any, b: any) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 24)
      .map((c: any) => ({
        ...mapTmdbCard(c),
        character: c.character || '',
      }));

    const data = {
      id: p.id,
      name: p.name,
      biography: p.biography || '',
      birthday: p.birthday || null,
      deathday: p.deathday || null,
      placeOfBirth: p.place_of_birth || null,
      knownFor: p.known_for_department || 'Acting',
      totalCredits: uniqueCast.length,
      profileUrl: p.profile_path ? `${TMDB_IMG}${p.profile_path}` : null,
      externalIds: {
        imdb: p.external_ids?.imdb_id ? `https://www.imdb.com/name/${p.external_ids.imdb_id}` : null,
        instagram: p.external_ids?.instagram_id ? `https://instagram.com/${p.external_ids.instagram_id}` : null,
        twitter: p.external_ids?.twitter_id ? `https://x.com/${p.external_ids.twitter_id}` : null,
        facebook: p.external_ids?.facebook_id ? `https://facebook.com/${p.external_ids.facebook_id}` : null,
      },
      upcomingProjects,
      credits,
    };
    personCache.set(id, { data, expiresAt: Date.now() + 30 * 60 * 1000 });
    return res.json({ data });
  } catch (err) {
    console.error('[person/detail] error:', err);
    return res.status(500).json({ error: 'internal_error' });
  }
});

moviesRouter.get('/api/v1/tv/list', async (req, res) => {
  const page = Math.max(0, (parseInt(String(req.query.page || '1'), 10) || 1) - 1);
  const q = String(req.query.q || '').trim();
  try {
    const url = q
      ? `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`
      : `https://api.tvmaze.com/shows?page=${page}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.json({ data: [], page: page + 1 });
    const raw: any = await r.json();
    const list = Array.isArray(raw) ? raw.map((item: any) => item.show || item) : [];
    const data = list.slice(0, 40).map((s: any) => ({
      id: s.id,
      slug: `${s.id}-${slugify(s.name || 'show')}`,
      title: s.name,
      overview: (s.summary || '').replace(/<[^>]+>/g, ''),
      posterUrl: s.image?.medium || s.image?.original || null,
      releaseDate: s.premiered || '',
      rating: s.rating?.average || null,
      genres: s.genres || [],
    }));
    return res.json({ data, page: page + 1 });
  } catch {
    return res.json({ data: [], page: page + 1 });
  }
});
