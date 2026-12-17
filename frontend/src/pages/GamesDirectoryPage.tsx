import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { api } from '@/lib/api';
import type { NormalizedGame } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner, ErrorState } from '@/components';

const PLATFORMS = ['PC', 'PlayStation 5', 'Xbox Series X|S', 'Nintendo Switch', 'PlayStation 4', 'Xbox One'];
const GENRES = ['Action', 'Adventure', 'RPG', 'Shooter', 'Strategy', 'Sports', 'Racing', 'Indie'];

interface GamesDirectoryPageProps {
  searchParams?: { [key: string]: string | string[] | undefined };
}

export default function GamesDirectoryPage({ searchParams }: GamesDirectoryPageProps) {
  const [games, setGames] = useState<NormalizedGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [genreFilter, setGenreFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const q = typeof searchParams?.q === 'string' ? searchParams.q : '';

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const initialQ = q || searchQuery;
        const res = await api.getGames({
          search: initialQ || undefined,
          page: 1,
          limit: 24,
        });
        if (mounted) {
          setGames(res.data || []);
          setHasMore(!!(res.meta?.hasMore));
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Failed to load games');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, [q, searchQuery, platformFilter, genreFilter]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const initialQ = q || searchQuery;
      const res = await api.getGames({
        search: initialQ || undefined,
        page: nextPage,
        limit: 24,
      });
      const newGames = res.data || [];
      if (newGames.length > 0) {
        setGames((prev) => [...prev, ...newGames]);
        setPage(nextPage);
        setHasMore(!!(res.meta?.hasMore));
      }
    } catch {
      // Ignore load more errors
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredGames = games.filter((game) => {
    const matchesSearch = !searchQuery ||
      game.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = platformFilter === 'all' ||
      (game.platforms && game.platforms.some((p) => p.toLowerCase().includes(platformFilter.toLowerCase())));
    const matchesGenre = genreFilter === 'all' ||
      (game.genres && game.genres.some((g) => g.toLowerCase().includes(genreFilter.toLowerCase())));
    return matchesSearch && matchesPlatform && matchesGenre;
  });

  if (loading) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading games..." />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <ErrorState title="Error loading games" description={error} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="games-directory" style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)', marginBottom: 'var(--space-10)' }}>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            TORN RING GAMES STOREFRONT
          </h1>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 12px 0' }}>
            Browse games, compare platforms, and jump straight to Steam, Xbox, PlayStation, Epic &amp; GOG
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {[
              { name: 'Steam Store', url: 'https://store.steampowered.com' },
              { name: 'Xbox Store', url: 'https://www.xbox.com/games' },
              { name: 'PlayStation Store', url: 'https://store.playstation.com' },
              { name: 'Epic Games Store', url: 'https://store.epicgames.com' },
              { name: 'GOG.com', url: 'https://www.gog.com' },
              { name: 'PC Game Deals', url: 'https://www.cheapshark.com' },
            ].map((st) => (
              <a
                key={st.name}
                href={st.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ padding: '6px 12px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 700, textDecoration: 'none' }}
              >
                {st.name} ↗
              </a>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <input
              type="text"
              placeholder="Search games…"
              defaultValue={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                padding: 'var(--space-3) var(--space-4)',
                fontSize: 'var(--text-base)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-lg)',
                color: 'var(--text-primary)',
              }}
            />
            <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
              Clear
            </Button>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
            <label style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginRight: 'var(--space-2)' }}>
              Platform
            </label>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                fontSize: 'var(--text-sm)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">All Platforms</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <label style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginLeft: 'var(--space-4)', marginRight: 'var(--space-2)' }}>
              Genre
            </label>
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                fontSize: 'var(--text-sm)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">All Genres</option>
              {GENRES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            {filteredGames.length} games found
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
          {filteredGames.map((game, index) => (
            <article
              key={`game-${game.slug || index}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                height: '100%',
                transition: 'all var(--transition-base)',
              }}
            >
              <div
                className="game-cover"
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '260px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {game.coverImageUrl ? (
                  <img
                    src={game.coverImageUrl}
                    alt={game.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', textAlign: 'center', background: 'linear-gradient(135deg, #1a1a24, #0d0d14)', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 700 }}>
                    {game.title}
                  </div>
                )}
              </div>
              <div style={{ padding: 'var(--space-3)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                {game.genres?.slice(0, 1) && (
                  <span
                    style={{
                      fontSize: 'var(--text-xs)',
                      fontWeight: 'var(--font-weight-semibold)',
                      color: 'var(--color-primary)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      marginBottom: 'var(--space-1)',
                      display: 'block',
                    }}
                  >
                    {game.genres[0]}
                  </span>
                )}
                <Link
                  to={`/games/${game.slug}`}
                  style={{
                    fontSize: 'var(--text-base)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    marginBottom: 'var(--space-1)',
                    lineHeight: 'var(--text-base-line-height)',
                    display: '-webkit-box',
                    WebkitLineClamp: 1,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {game.title}
                </Link>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>
                  {game.platforms?.join(' • ') || 'Multiplatform'}
                </div>
                <div style={{ marginTop: 'auto', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-secondary)' }}>
                  {game.rating ? game.rating.toFixed(1) : 'TBA'}
                </div>
              </div>
            </article>
          ))}
          {filteredGames.length === 0 && (
            <div style={{ gridColumn: '1 / -1', color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-8)', textAlign: 'center' }}>
              No games found matching your criteria.
            </div>
          )}
        </div>

        {/* Load More Button */}
        {hasMore && (
          <div style={{ marginTop: 'var(--space-10)', textAlign: 'center' }}>
            <Button
              onClick={loadMore}
              disabled={loadingMore}
              style={{ width: 'auto' }}
            >
              {loadingMore ? 'Loading more…' : 'Load More Games'}
            </Button>
          </div>
        )}
      </section>
    </AppShell>
  );
}
