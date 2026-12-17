import { Router } from 'express';

export const moviesRouter = Router();

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP = 'https://image.tmdb.org/t/p/w1280';

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

moviesRouter.get('/api/v1/movies/list', async (req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return res.json({ data: [], page: 1, totalPages: 1 });

  const type = String(req.query.type || 'popular');
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const q = String(req.query.q || '').trim();

  const allowedTypes = new Set(['popular', 'top_rated', 'upcoming', 'now_playing']);
  const endpoint = q
    ? `https://api.themoviedb.org/3/search/movie?api_key=${apiKey}&query=${encodeURIComponent(q)}&page=${page}`
    : `https://api.themoviedb.org/3/movie/${allowedTypes.has(type) ? type : 'popular'}?api_key=${apiKey}&page=${page}`;

  try {
    const r = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.json({ data: [], page, totalPages: 1 });
    const json: any = await r.json();
    const data = (json.results || []).map((m: any) => ({
      id: m.id,
      slug: `${m.id}-${slugify(m.title || 'movie')}`,
      title: m.title,
      overview: m.overview || '',
      posterUrl: m.poster_path ? `${TMDB_IMG}${m.poster_path}` : null,
      backdropUrl: m.backdrop_path ? `${TMDB_BACKDROP}${m.backdrop_path}` : null,
      releaseDate: m.release_date || '',
      rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
    }));
    return res.json({ data, page, totalPages: json.total_pages || 1 });
  } catch {
    return res.json({ data: [], page, totalPages: 1 });
  }
});

moviesRouter.get('/api/v1/movies/detail/:idOrSlug', async (req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return res.status(404).json({ error: 'not_found' });

  const raw = String(req.params.idOrSlug);
  const idMatch = /^(\d+)/.exec(raw);
  let tmdbId = idMatch ? idMatch[1] : null;

  try {
    if (!tmdbId) {
      const searchRes = await fetch(
        `https://api.themoviedb.org/3/search/movie?api_key=${apiKey}&query=${encodeURIComponent(raw.replace(/-/g, ' '))}`,
        { signal: AbortSignal.timeout(6000) }
      );
      const searchJson: any = await searchRes.json();
      tmdbId = searchJson?.results?.[0]?.id ? String(searchJson.results[0].id) : null;
    }
    if (!tmdbId) return res.status(404).json({ error: 'not_found' });

    const r = await fetch(
      `https://api.themoviedb.org/3/movie/${tmdbId}?api_key=${apiKey}&append_to_response=credits,videos`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!r.ok) return res.status(404).json({ error: 'not_found' });
    const m: any = await r.json();

    const trailer = (m.videos?.results || []).find(
      (v: any) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
    );
    const cast = (m.credits?.cast || []).slice(0, 12).map((c: any) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      image: c.profile_path ? `${TMDB_IMG}${c.profile_path}` : null,
    }));

    return res.json({
      data: {
        id: m.id,
        slug: `${m.id}-${slugify(m.title || 'movie')}`,
        title: m.title,
        overview: m.overview || '',
        posterUrl: m.poster_path ? `${TMDB_IMG}${m.poster_path}` : null,
        backdropUrl: m.backdrop_path ? `${TMDB_BACKDROP}${m.backdrop_path}` : null,
        releaseDate: m.release_date || '',
        runtime: m.runtime || null,
        rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
        genres: (m.genres || []).map((g: any) => g.name),
        trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
        cast,
      },
    });
  } catch {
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
