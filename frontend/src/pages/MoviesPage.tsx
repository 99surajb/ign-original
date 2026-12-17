import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

const MOVIE_TABS = [
  { key: 'popular', label: 'Popular' },
  { key: 'top_rated', label: 'Top Rated' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'now_playing', label: 'Now Playing' },
];

export default function MoviesPage() {
  const { pathname } = useLocation();
  const isTV = pathname.startsWith('/tv');

  const [tab, setTab] = useState('popular');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadItems = async (targetPage: number, append: boolean, query = search, activeTab = tab) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const url = isTV
        ? `/api/v1/tv/list?page=${targetPage}&q=${encodeURIComponent(query)}`
        : `/api/v1/movies/list?type=${activeTab}&page=${targetPage}&q=${encodeURIComponent(query)}`;

      const res = await fetch(url);
      const json = await res.json();
      const next = Array.isArray(json?.data) ? json.data : [];
      setItems((prev) => (append ? [...prev, ...next] : next));
      setPage(targetPage);
    } catch {
      if (!append) setItems([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadItems(1, false, '', tab);
  }, [isTV, tab]);

  const hero = items[0];

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        {/* Header & Search */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {isTV ? 'TORN RING TV' : 'TORN RING MOVIES'}
            </h1>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: '4px' }}>
              {isTV ? 'Live TV & Streaming Directory powered by TVmaze' : 'Movies, Ratings, Cast & Trailers powered by TMDB'}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadItems(1, false, search, tab);
            }}
            style={{ display: 'flex', gap: '8px' }}
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isTV ? 'Search TV shows...' : 'Search movies...'}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-primary)',
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: 'var(--text-xs)',
                minWidth: '220px',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '8px 16px',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: 'var(--color-primary)',
                color: '#fff',
                fontSize: 'var(--text-xs)',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Search
            </button>
          </form>
        </div>

        {/* Tabs for Movies */}
        {!isTV && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
            {MOVIE_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-primary)',
                  background: tab === t.key ? 'var(--color-primary)' : 'var(--bg-surface)',
                  color: tab === t.key ? '#fff' : 'var(--text-secondary)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Featured Hero */}
        {!loading && hero && (
          <Link
            to={`/${isTV ? 'tv' : 'movies'}/${hero.slug}`}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'flex-end',
              minHeight: '300px',
              borderRadius: 'var(--radius-xl)',
              overflow: 'hidden',
              border: '1px solid var(--border-primary)',
              marginBottom: 'var(--space-8)',
              textDecoration: 'none',
              background: '#111',
            }}
          >
            {(hero.backdropUrl || hero.posterUrl) && (
              <img
                src={hero.backdropUrl || hero.posterUrl}
                alt={hero.title}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}
            <div style={{ position: 'relative', zIndex: 1, width: '100%', padding: 'var(--space-6)', background: 'linear-gradient(to top, rgba(0,0,0,0.92), rgba(0,0,0,0.4), transparent)' }}>
              {hero.rating && (
                <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: '999px', background: 'var(--color-primary)', color: '#fff', fontSize: '11px', fontWeight: 800, marginBottom: '8px' }}>
                  ★ {hero.rating}
                </span>
              )}
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 800, color: '#fff', margin: '0 0 6px 0' }}>
                {hero.title}
              </h2>
              <p style={{ fontSize: 'var(--text-xs)', color: 'rgba(255,255,255,0.8)', maxWidth: '720px', margin: 0 }}>
                {hero.overview?.slice(0, 180)}
              </p>
            </div>
          </Link>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-10)' }}>
            <LoadingSpinner size="base" label={isTV ? 'Loading TV shows...' : 'Loading movies...'} />
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 'var(--space-4)' }}>
              {items.map((item, idx) => (
                <Link
                  key={`${item.id}-${idx}`}
                  to={`/${isTV ? 'tv' : 'movies'}/${item.slug}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                    border: '1px solid var(--border-primary)',
                    background: 'var(--bg-surface)',
                    textDecoration: 'none',
                  }}
                >
                  <div style={{ position: 'relative', aspectRatio: '2/3', background: '#111' }}>
                    {item.posterUrl && (
                      <img src={item.posterUrl} alt={item.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                    {item.rating && (
                      <span style={{ position: 'absolute', top: '8px', right: '8px', padding: '2px 8px', borderRadius: '999px', background: 'rgba(0,0,0,0.8)', color: '#fbbf24', fontSize: '11px', fontWeight: 700 }}>
                        ★ {item.rating}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: 'var(--space-3)' }}>
                    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: '4px' }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      {item.releaseDate ? item.releaseDate.slice(0, 4) : ''}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-8)' }}>
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadItems(page + 1, true, search, tab)}
                style={{
                  padding: '10px 24px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-primary)',
                  background: 'rgba(229,9,20,0.12)',
                  color: 'var(--text-primary)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
