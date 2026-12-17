import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

function getTier(score: number | null): { label: string; color: string } {
  if (!score) return { label: 'RATED', color: '#6b7280' };
  if (score >= 90) return { label: 'MIGHTY', color: '#22c55e' };
  if (score >= 80) return { label: 'STRONG', color: '#84cc16' };
  if (score >= 70) return { label: 'FAIR', color: '#eab308' };
  return { label: 'WEAK', color: '#ef4444' };
}

export default function ReviewsPage() {
  const [games, setGames] = useState<any[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [gamesPage, setGamesPage] = useState(1);
  const [articlesPage, setArticlesPage] = useState(1);
  const [hasMoreGames, setHasMoreGames] = useState(true);
  const [hasMoreArticles, setHasMoreArticles] = useState(true);
  const [loadingMoreGames, setLoadingMoreGames] = useState(false);
  const [loadingMoreArticles, setLoadingMoreArticles] = useState(false);
  const [tab, setTab] = useState<'all' | 'games' | 'editorial'>('all');

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      fetch('/api/v1/games/top-rated?page=1&limit=12').then((r) => r.json()),
      fetch('/api/v1/discover?category=reviews&limit=8&page=1').then((r) => r.json()),
      fetch('/api/v1/feeds/deals').then((r) => r.json()),
    ])
      .then(([gRes, aRes, dRes]) => {
        if (gRes.status === 'fulfilled') {
          const list = Array.isArray(gRes.value?.data) ? gRes.value.data : [];
          setGames(list);
          setHasMoreGames(list.length >= 10);
        }
        if (aRes.status === 'fulfilled') {
          setArticles(Array.isArray(aRes.value?.items) ? aRes.value.items : []);
          setHasMoreArticles(Boolean(aRes.value?.hasMore));
        }
        if (dRes.status === 'fulfilled') setDeals(Array.isArray(dRes.value?.items) ? dRes.value.items : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const loadMoreGames = async () => {
    if (loadingMoreGames || !hasMoreGames) return;
    setLoadingMoreGames(true);
    const next = gamesPage + 1;
    try {
      const r = await fetch(`/api/v1/games/top-rated?page=${next}&limit=12`).then((res) => res.json());
      const list = Array.isArray(r?.data) ? r.data : [];
      setGames((prev) => [...prev, ...list]);
      setGamesPage(next);
      setHasMoreGames(list.length >= 10);
    } catch {
      setHasMoreGames(false);
    } finally {
      setLoadingMoreGames(false);
    }
  };

  const loadMoreArticles = async () => {
    if (loadingMoreArticles || !hasMoreArticles) return;
    setLoadingMoreArticles(true);
    const next = articlesPage + 1;
    try {
      const r = await fetch(`/api/v1/discover?category=reviews&limit=8&page=${next}`).then((res) => res.json());
      setArticles((prev) => [...prev, ...(Array.isArray(r?.items) ? r.items : [])]);
      setArticlesPage(next);
      setHasMoreArticles(Boolean(r?.hasMore));
    } catch {
      setHasMoreArticles(false);
    } finally {
      setLoadingMoreArticles(false);
    }
  };

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            TORN RING REVIEWS
          </h1>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Critic scores, tier ratings, top-rated games &amp; live PC deals via RAWG, OpenCritic &amp; CheapShark
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
          {[
            { id: 'all', label: 'All Reviews' },
            { id: 'games', label: 'Top-Rated Games' },
            { id: 'editorial', label: 'Critic Articles' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: tab === t.id ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: tab === t.id ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading critic reviews..." />
          </div>
        ) : (
          <>
            {(tab === 'all' || tab === 'games') && games.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Highest Rated Games
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '16px' }}>
                  {games.map((g: any, idx: number) => {
                    const score = g.metacriticScore || (g.rating ? Math.round(g.rating * 20) : null);
                    const tier = getTier(score);
                    return (
                      <Link
                        key={`${g.slug}-${idx}`}
                        to={`/games/${g.slug}`}
                        style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                      >
                        <div style={{ position: 'relative', aspectRatio: '16/9', background: '#111' }}>
                          {g.coverImageUrl && (
                            <img src={g.coverImageUrl} alt={g.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          )}
                          {score && (
                            <div style={{ position: 'absolute', bottom: '8px', left: '8px', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(10,10,15,0.9)', padding: '3px 9px', borderRadius: '999px', border: `1px solid ${tier.color}` }}>
                              <span style={{ fontSize: '12px', fontWeight: 900, color: tier.color }}>{score}</span>
                              <span style={{ fontSize: '10px', fontWeight: 800, color: '#fff' }}>{tier.label}</span>
                            </div>
                          )}
                        </div>
                        <div style={{ padding: '12px' }}>
                          <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {g.title}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>
                            {Array.isArray(g.genres) ? g.genres.slice(0, 2).join(' • ') : 'Game Review'}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
                {hasMoreGames && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                    <button
                      type="button"
                      onClick={loadMoreGames}
                      disabled={loadingMoreGames}
                      style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {loadingMoreGames ? 'Loading...' : 'Load More Rated Games'}
                    </button>
                  </div>
                )}
              </section>
            )}

            {(tab === 'all' || tab === 'editorial') && articles.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Latest Critic Reviews &amp; Articles
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {articles.map((a: any, idx: number) => (
                    <Link
                      key={`${a.slug}-${idx}`}
                      to={`/articles/${a.slug}`}
                      style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                    >
                      {a.imageUrl && (
                        <div style={{ aspectRatio: '16/9', background: '#111' }}>
                          <img src={a.imageUrl} alt={a.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {a.sourceName || 'Review'}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {a.title}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                {hasMoreArticles && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                    <button
                      type="button"
                      onClick={loadMoreArticles}
                      disabled={loadingMoreArticles}
                      style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {loadingMoreArticles ? 'Loading...' : 'Load More Critic Articles'}
                    </button>
                  </div>
                )}
              </section>
            )}

            {deals.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Top PC Game Deals Right Now
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                  {deals.map((d: any) => (
                    <a
                      key={d.id}
                      href={d.dealUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ textDecoration: 'none', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.title}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Was ${d.normalPrice}</div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 900, color: '#22c55e' }}>${d.salePrice}</div>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)' }}>-{d.savings}%</div>
                      </div>
                    </a>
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
