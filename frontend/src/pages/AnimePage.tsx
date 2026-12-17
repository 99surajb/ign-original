import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

interface AnimeItem {
  id: string;
  slug: string;
  title: string;
  description?: string;
  posterUrl?: string | null;
  imageUrl?: string | null;
  releaseDate?: string;
  score?: number | null;
  genres?: string[];
  malId?: number;
}

export default function AnimePage() {
  const [items, setItems] = useState<AnimeItem[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [sourceTab, setSourceTab] = useState<'all' | 'jikan'>('all');
  const [search, setSearch] = useState('');
  const [activeGenre, setActiveGenre] = useState('All');

  const loadAnime = async (targetPage: number, append: boolean, tab = sourceTab, q = search) => {
    if (append) setLoadingMore(true);
    else setLoading(true);

    try {
      const url =
        tab === 'jikan'
          ? `/api/v1/feeds/anime?page=${targetPage}${q ? `&q=${encodeURIComponent(q)}` : ''}`
          : `/api/v1/anime?page=${targetPage}&limit=20${q ? `&search=${encodeURIComponent(q)}` : ''}`;

      const res = await fetch(url);
      const json = await res.json();
      const raw: any[] = Array.isArray(json?.data) ? json.data : [];

      const mapped: AnimeItem[] = raw.map((a: any, idx: number) => ({
        id: a.id || `mal-${a.malId || idx}`,
        slug: a.slug || String(a.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        title: a.title || 'Untitled',
        description: a.description || '',
        posterUrl: a.posterUrl || a.imageUrl || a.coverUrl || null,
        releaseDate: a.releaseDate || '',
        score: a.score ?? null,
        genres: Array.isArray(a.genres) ? a.genres.filter(Boolean) : [],
      }));

      setItems((prev) => (append ? [...prev, ...mapped] : mapped));
      setPage(targetPage);
      setHasMore(tab === 'jikan' ? Boolean(json?.hasNextPage) : mapped.length >= 16);
    } catch {
      if (!append) setItems([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadAnime(1, false, sourceTab, search);
  }, [sourceTab]);

  useEffect(() => {
    fetch('/api/v1/discover?category=anime&limit=6')
      .then((r) => r.json())
      .then((d) => setNews(Array.isArray(d?.items) ? d.items : []))
      .catch(() => {});
  }, []);

  const genres = ['All', ...Array.from(new Set(items.flatMap((i) => i.genres || []))).slice(0, 8)];
  const filtered =
    activeGenre === 'All' ? items : items.filter((i) => (i.genres || []).includes(activeGenre));
  const hero = filtered[0];

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING ANIME
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Trending series, seasonal charts, scores &amp; anime news via AniList &amp; jikan-edge
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadAnime(1, false, sourceTab, search);
            }}
            style={{ display: 'flex', gap: '8px' }}
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search anime..."
              style={{ padding: '8px 14px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', minWidth: '200px' }}
            />
            <button
              type="submit"
              style={{ padding: '8px 16px', borderRadius: '999px', border: 'none', background: 'var(--color-primary)', color: '#fff', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
            >
              Search
            </button>
          </form>
        </div>

        {/* Source & Genre Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: 'var(--space-6)' }}>
          <button
            type="button"
            onClick={() => setSourceTab('all')}
            style={{
              padding: '6px 14px',
              borderRadius: '999px',
              border: '1px solid var(--border-primary)',
              background: sourceTab === 'all' ? 'var(--color-primary)' : 'var(--bg-surface)',
              color: sourceTab === 'all' ? '#fff' : 'var(--text-secondary)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Popular &amp; Trending
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('jikan')}
            style={{
              padding: '6px 14px',
              borderRadius: '999px',
              border: '1px solid var(--border-primary)',
              background: sourceTab === 'jikan' ? 'var(--color-primary)' : 'var(--bg-surface)',
              color: sourceTab === 'jikan' ? '#fff' : 'var(--text-secondary)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Top MAL Charts
          </button>
          <span style={{ width: '1px', height: '18px', background: 'var(--border-primary)', margin: '0 4px' }} />
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setActiveGenre(g)}
              style={{
                padding: '5px 12px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: activeGenre === g ? 'var(--bg-tertiary)' : 'transparent',
                color: activeGenre === g ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {g}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading anime catalog..." />
          </div>
        ) : (
          <>
            {/* Featured Hero */}
            {hero && (
              <Link
                to={`/anime/${hero.slug}`}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '24px',
                  padding: '24px',
                  borderRadius: 'var(--radius-xl)',
                  background: 'linear-gradient(135deg, rgba(191,19,19,0.14), rgba(15,15,22,0.96))',
                  border: '1px solid var(--border-primary)',
                  marginBottom: 'var(--space-8)',
                  textDecoration: 'none',
                }}
              >
                {hero.posterUrl && (
                  <div style={{ width: '180px', flex: '0 0 180px', aspectRatio: '2/3', borderRadius: '10px', overflow: 'hidden', background: '#111' }}>
                    <img src={hero.posterUrl} alt={hero.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
                <div style={{ flex: 1, minWidth: '240px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                    ★ Featured Anime {hero.score ? `• ${hero.score}` : ''}
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 10px 0' }}>
                    {hero.title}
                  </h2>
                  {hero.description && (
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 14px 0', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {hero.description.replace(/<[^>]+>/g, '')}
                    </p>
                  )}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {(hero.genres || []).slice(0, 4).map((g) => (
                      <span key={g} style={{ padding: '3px 10px', borderRadius: '999px', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 600 }}>
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            )}

            {/* Poster Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '18px', marginBottom: 'var(--space-8)' }}>
              {filtered.map((a) => (
                <Link
                  key={a.id}
                  to={`/anime/${a.slug}`}
                  style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden' }}
                >
                  <div style={{ position: 'relative', aspectRatio: '2/3', background: '#111' }}>
                    {a.posterUrl && (
                      <img src={a.posterUrl} alt={a.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                    {a.score && (
                      <span style={{ position: 'absolute', bottom: '8px', left: '8px', background: 'rgba(10,10,15,0.9)', border: '2px solid #22c55e', color: '#fff', fontSize: '11px', fontWeight: 800, padding: '2px 7px', borderRadius: '999px' }}>
                        {a.score}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: '10px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {a.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {(a.genres || []).slice(0, 2).join(' • ') || (a.releaseDate ? a.releaseDate.slice(0, 4) : 'Anime')}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {hasMore && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-10)' }}>
                <button
                  type="button"
                  onClick={() => loadAnime(page + 1, true)}
                  disabled={loadingMore}
                  style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {loadingMore ? 'Loading...' : 'Load More Anime'}
                </button>
              </div>
            )}

            {/* Latest Anime News */}
            {news.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Latest Anime News
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {news.map((n: any, idx: number) => (
                    <Link
                      key={n.slug || idx}
                      to={`/articles/${n.slug}`}
                      style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                    >
                      {n.imageUrl && (
                        <div style={{ aspectRatio: '16/9', background: '#111' }}>
                          <img src={n.imageUrl} alt={n.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {n.sourceName || 'Anime'}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {n.title}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
