import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

function getTier(score: number | null): { label: string; color: string } {
  if (!score) return { label: 'RATED', color: '#6b7280' };
  if (score >= 90) return { label: 'MIGHTY', color: '#22c55e' };
  if (score >= 80) return { label: 'STRONG', color: '#84cc16' };
  if (score >= 70) return { label: 'FAIR', color: '#eab308' };
  return { label: 'WEAK', color: '#ef4444' };
}

function dedupeBySlug<T extends { slug?: string; title?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((it) => {
    const key = (it.slug || it.title || '').toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export default function ReviewsPage() {
  const [games, setGames] = useState<any[]>([]);
  const [articles, setArticles] = useState<any[]>([]);
  const [worldIssues, setWorldIssues] = useState<any[]>([]);
  const [criticVideos, setCriticVideos] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [gamesPage, setGamesPage] = useState(1);
  const [articlesPage, setArticlesPage] = useState(1);
  const [worldPage, setWorldPage] = useState(1);
  const [videosPage, setVideosPage] = useState(1);
  const [hasMoreGames, setHasMoreGames] = useState(true);
  const [hasMoreArticles, setHasMoreArticles] = useState(true);
  const [hasMoreWorld, setHasMoreWorld] = useState(true);
  const [hasMoreVideos, setHasMoreVideos] = useState(true);
  const [loadingMoreGames, setLoadingMoreGames] = useState(false);
  const [loadingMoreArticles, setLoadingMoreArticles] = useState(false);
  const [loadingMoreWorld, setLoadingMoreWorld] = useState(false);
  const [loadingMoreVideos, setLoadingMoreVideos] = useState(false);
  const [tab, setTab] = useState<'all' | 'games' | 'world' | 'editorial' | 'videos'>('all');
  const [aiVerdict, setAiVerdict] = useState<{ title: string; points: string[] } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      fetch('/api/v1/games/top-rated?page=1&limit=12').then((r) => r.json()),
      fetch('/api/v1/discover?category=reviews&limit=8&page=1').then((r) => r.json()),
      fetch('/api/v1/feeds/topics?topic=world&page=1').then((r) => r.json()),
      fetch('/api/v1/feeds/videos?category=reviews&page=1').then((r) => r.json()),
      fetch('/api/v1/feeds/deals').then((r) => r.json()),
    ])
      .then(([gRes, aRes, wRes, vRes, dRes]) => {
        if (gRes.status === 'fulfilled') {
          const list = Array.isArray(gRes.value?.data) ? gRes.value.data : [];
          setGames(dedupeBySlug(list));
          setHasMoreGames(Boolean(gRes.value?.meta?.hasMore ?? list.length >= 10));
        }
        if (aRes.status === 'fulfilled') {
          setArticles(dedupeBySlug(Array.isArray(aRes.value?.items) ? aRes.value.items : []));
          setHasMoreArticles(Boolean(aRes.value?.hasMore));
        }
        if (wRes.status === 'fulfilled') {
          setWorldIssues(dedupeBySlug(Array.isArray(wRes.value?.items) ? wRes.value.items : []));
          setHasMoreWorld(Boolean(wRes.value?.hasMore));
        }
        if (vRes.status === 'fulfilled') {
          setCriticVideos(Array.isArray(vRes.value?.data) ? vRes.value.data : []);
          setHasMoreVideos(Boolean(vRes.value?.meta?.hasMore));
        }
        if (dRes.status === 'fulfilled') setDeals(Array.isArray(dRes.value?.items) ? dRes.value.items : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const generateStaffBrief = async (title: string, context: string) => {
    setAiLoading(true);
    setAiVerdict({ title, points: [] });
    try {
      const res = await fetch('/api/v1/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `TORN RING Staff Review: ${title}`,
          content: context || title,
          sourceName: 'TORN RING Editorial',
        }),
      });
      const data = await res.json();
      setAiVerdict({ title, points: Array.isArray(data?.keyPoints) ? data.keyPoints : [title] });
    } catch {
      setAiVerdict({ title, points: ['Could not generate editorial brief right now.'] });
    } finally {
      setAiLoading(false);
    }
  };

  const loadMoreGames = async () => {
    if (loadingMoreGames || !hasMoreGames) return;
    setLoadingMoreGames(true);
    const next = gamesPage + 1;
    try {
      const r = await fetch(`/api/v1/games/top-rated?page=${next}&limit=12`).then((res) => res.json());
      const list = Array.isArray(r?.data) ? r.data : [];
      setGames((prev) => dedupeBySlug([...prev, ...list]));
      setGamesPage(next);
      setHasMoreGames(Boolean(r?.meta?.hasMore ?? list.length >= 10));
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
      setArticles((prev) => dedupeBySlug([...prev, ...(Array.isArray(r?.items) ? r.items : [])]));
      setArticlesPage(next);
      setHasMoreArticles(Boolean(r?.hasMore));
    } catch {
      setHasMoreArticles(false);
    } finally {
      setLoadingMoreArticles(false);
    }
  };

  const loadMoreWorld = async () => {
    if (loadingMoreWorld || !hasMoreWorld) return;
    setLoadingMoreWorld(true);
    const next = worldPage + 1;
    try {
      const r = await fetch(`/api/v1/feeds/topics?topic=world&page=${next}`).then((res) => res.json());
      setWorldIssues((prev) => dedupeBySlug([...prev, ...(Array.isArray(r?.items) ? r.items : [])]));
      setWorldPage(next);
      setHasMoreWorld(Boolean(r?.hasMore));
    } catch {
      setHasMoreWorld(false);
    } finally {
      setLoadingMoreWorld(false);
    }
  };

  const loadMoreVideos = async () => {
    if (loadingMoreVideos || !hasMoreVideos) return;
    setLoadingMoreVideos(true);
    const next = videosPage + 1;
    try {
      const r = await fetch(`/api/v1/feeds/videos?category=reviews&page=${next}`).then((res) => res.json());
      setCriticVideos((prev) => [...prev, ...(Array.isArray(r?.data) ? r.data : [])]);
      setVideosPage(next);
      setHasMoreVideos(Boolean(r?.meta?.hasMore));
    } catch {
      setHasMoreVideos(false);
    } finally {
      setLoadingMoreVideos(false);
    }
  };

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            TORN RING REVIEWS &amp; CRITICS
          </h1>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Top-rated games, world &amp; tech issues, AI-rewritten TORN RING Staff briefs &amp; critic video channels
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
          {[
            { id: 'all', label: 'All Reviews' },
            { id: 'games', label: 'Top-Rated Games' },
            { id: 'world', label: 'World & Top Issues' },
            { id: 'editorial', label: 'Critic Articles' },
            { id: 'videos', label: 'Critic YouTube Reviews' },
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

        {/* AI Staff Review Verdict Modal/Banner */}
        {aiVerdict && (
          <div style={{ marginBottom: 'var(--space-6)', padding: '18px', borderRadius: '14px', border: '1px solid rgba(229,9,20,0.45)', background: 'linear-gradient(135deg, rgba(229,9,20,0.12) 0%, var(--bg-surface) 100%)', boxShadow: '0 0 24px rgba(229,9,20,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#ff5a5a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                ✦ TORN RING Staff AI Verdict — {aiVerdict.title}
              </span>
              <button type="button" onClick={() => setAiVerdict(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '14px' }}>✕</button>
            </div>
            {aiLoading ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Writing TORN RING Staff review summary...</div>
            ) : (
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', color: 'var(--text-primary)', fontSize: '13px', lineHeight: 1.5 }}>
                {aiVerdict.points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            )}
          </div>
        )}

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
                      <div key={`${g.slug}-${idx}`} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                        <Link to={`/games/${g.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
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
                          <div style={{ padding: '12px 12px 6px' }}>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {g.title}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>
                              {Array.isArray(g.genres) ? g.genres.slice(0, 2).join(' • ') : 'Game Review'}
                            </div>
                          </div>
                        </Link>
                        <div style={{ padding: '0 12px 12px', marginTop: 'auto' }}>
                          <button
                            type="button"
                            onClick={() => generateStaffBrief(g.title, `Game: ${g.title}. Genres: ${(g.genres || []).join(', ')}. Metacritic: ${score || 'N/A'}.`)}
                            style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(229,9,20,0.4)', background: 'rgba(229,9,20,0.08)', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                          >
                            ✦ TORN RING AI Brief
                          </button>
                        </div>
                      </div>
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

            {(tab === 'all' || tab === 'videos') && criticVideos.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Critic YouTube Video Reviews
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {criticVideos.map((v: any, idx: number) => (
                    <button
                      key={`${v.videoId}-${idx}`}
                      type="button"
                      onClick={() => setActiveVideo({ videoId: v.videoId, title: v.title })}
                      style={{ textAlign: 'left', padding: 0, cursor: 'pointer', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                    >
                      <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#111' }}>
                        <img src={v.posterImageUrl} alt={v.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <span style={{ position: 'absolute', bottom: '6px', right: '6px', background: 'rgba(0,0,0,0.85)', color: '#fff', fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px' }}>▶ WATCH</span>
                      </div>
                      <div style={{ padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                        {v.title}
                      </div>
                    </button>
                  ))}
                </div>
                {hasMoreVideos && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                    <button
                      type="button"
                      onClick={loadMoreVideos}
                      disabled={loadingMoreVideos}
                      style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {loadingMoreVideos ? 'Loading...' : 'Load More Video Reviews'}
                    </button>
                  </div>
                )}
              </section>
            )}

            {(tab === 'all' || tab === 'world') && worldIssues.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Top World &amp; Industry Issues Today
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {worldIssues.map((w: any, idx: number) => (
                    <Link
                      key={`${w.slug}-${idx}`}
                      to={`/articles/${w.slug}`}
                      style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                    >
                      {w.imageUrl && (
                        <div style={{ aspectRatio: '16/9', background: '#111' }}>
                          <img src={w.imageUrl} alt={w.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {w.sourceName || 'World'}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {w.title}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                {hasMoreWorld && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                    <button
                      type="button"
                      onClick={loadMoreWorld}
                      disabled={loadingMoreWorld}
                      style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {loadingMoreWorld ? 'Loading...' : 'Load More World Issues'}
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

      {activeVideo && (
        <VideoModal
          isOpen={Boolean(activeVideo)}
          onClose={() => setActiveVideo(null)}
          videoId={activeVideo.videoId}
          title={activeVideo.title}
        />
      )}
    </AppShell>
  );
}
