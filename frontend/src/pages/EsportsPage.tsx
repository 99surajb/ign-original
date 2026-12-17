import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

interface MatchItem {
  id: string;
  slug: string;
  league: string;
  team1: string;
  team2: string;
  score1: number | null;
  score2: number | null;
  status: string;
  startTime: string;
  game: string;
}

export default function EsportsPage() {
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [visibleMatches, setVisibleMatches] = useState(18);
  const [news, setNews] = useState<any[]>([]);
  const [newsPage, setNewsPage] = useState(1);
  const [hasMoreNews, setHasMoreNews] = useState(true);
  const [loadingMoreNews, setLoadingMoreNews] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'running' | 'upcoming'>('all');
  const [gameFilter, setGameFilter] = useState('All');

  useEffect(() => {
    setLoading(true);
    fetch('/api/v1/esports')
      .then((r) => r.json())
      .then((j) => setMatches(Array.isArray(j?.data) ? j.data : []))
      .catch(() => setMatches([]))
      .finally(() => setLoading(false));

    fetch('/api/v1/discover?category=esports&limit=6&page=1')
      .then((r) => r.json())
      .then((d) => {
        setNews(Array.isArray(d?.items) ? d.items : []);
        setHasMoreNews(Boolean(d?.hasMore));
      })
      .catch(() => {});
  }, []);

  const loadMoreNews = async () => {
    if (loadingMoreNews || !hasMoreNews) return;
    setLoadingMoreNews(true);
    const next = newsPage + 1;
    try {
      const d = await fetch(`/api/v1/discover?category=esports&limit=6&page=${next}`).then((r) => r.json());
      setNews((prev) => [...prev, ...(Array.isArray(d?.items) ? d.items : [])]);
      setNewsPage(next);
      setHasMoreNews(Boolean(d?.hasMore));
    } catch {
      setHasMoreNews(false);
    } finally {
      setLoadingMoreNews(false);
    }
  };

  const games = ['All', ...Array.from(new Set(matches.map((m) => m.game).filter(Boolean)))];
  const filtered = matches.filter((m) => {
    const matchStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'running'
        ? m.status === 'running'
        : m.status !== 'running';
    const matchGame = gameFilter === 'All' ? true : m.game === gameFilter;
    return matchStatus && matchGame;
  });

  const liveCount = matches.filter((m) => m.status === 'running').length;

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING ESPORTS
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Live matches, tournament schedules &amp; scores powered by PandaScore
            </p>
          </div>
          {liveCount > 0 && (
            <span style={{ padding: '6px 14px', borderRadius: '999px', background: 'rgba(229,9,20,0.16)', border: '1px solid var(--color-primary)', color: 'var(--color-primary)', fontSize: '12px', fontWeight: 800 }}>
              ● {liveCount} LIVE NOW
            </span>
          )}
        </div>

        {/* Status + Game Filters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--space-6)' }}>
          {[
            { id: 'all', label: `All Matches (${matches.length})` },
            { id: 'running', label: `Live (${liveCount})` },
            { id: 'upcoming', label: `Upcoming (${matches.length - liveCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id as any);
                setVisibleMatches(18);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: statusFilter === tab.id ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: statusFilter === tab.id ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
          <span style={{ width: '1px', height: '24px', background: 'var(--border-primary)', margin: '0 4px' }} />
          {games.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGameFilter(g);
                setVisibleMatches(18);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: gameFilter === g ? 'var(--bg-tertiary)' : 'transparent',
                color: gameFilter === g ? 'var(--text-primary)' : 'var(--text-muted)',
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
            <LoadingSpinner size="lg" label="Loading live esports matches..." />
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px', marginBottom: 'var(--space-6)' }}>
              {filtered.slice(0, visibleMatches).map((m) => {
                const isLive = m.status === 'running';
                return (
                  <Link
                    key={m.id}
                    to={`/esports/${m.slug}`}
                    style={{
                      textDecoration: 'none',
                      background: 'var(--bg-surface)',
                      border: `1px solid ${isLive ? 'var(--color-primary)' : 'var(--border-primary)'}`,
                      borderRadius: '12px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                        {m.game} • {m.league}
                      </span>
                      <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: isLive ? 'var(--color-primary)' : 'var(--bg-tertiary)', color: isLive ? '#fff' : 'var(--text-secondary)' }}>
                        {isLive ? '● LIVE' : 'UPCOMING'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ flex: 1, fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {m.team1}
                      </div>
                      <div style={{ padding: '4px 10px', borderRadius: '6px', background: 'var(--bg-tertiary)', fontSize: '13px', fontWeight: 900, color: 'var(--text-primary)' }}>
                        {m.score1 !== null && m.score2 !== null ? `${m.score1} - ${m.score2}` : 'VS'}
                      </div>
                      <div style={{ flex: 1, textAlign: 'right', fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {m.team2}
                      </div>
                    </div>

                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {m.startTime ? new Date(m.startTime).toLocaleString() : 'Scheduled'}
                    </div>
                  </Link>
                );
              })}
            </div>

            {visibleMatches < filtered.length && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-10)' }}>
                <button
                  type="button"
                  onClick={() => setVisibleMatches((v) => v + 18)}
                  style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Load More Matches ({filtered.length - visibleMatches} remaining)
                </button>
              </div>
            )}

            {news.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Latest Esports News
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {news.map((n: any, idx: number) => (
                    <Link
                      key={`${n.slug}-${idx}`}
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
                          {n.sourceName || 'Esports'}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {n.title}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                {hasMoreNews && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                    <button
                      type="button"
                      onClick={loadMoreNews}
                      disabled={loadingMoreNews}
                      style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {loadingMoreNews ? 'Loading...' : 'Load More Esports News'}
                    </button>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
