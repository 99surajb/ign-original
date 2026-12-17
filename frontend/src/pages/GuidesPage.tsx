import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

export default function GuidesPage() {
  const [guides, setGuides] = useState<any[]>([]);
  const [popularGames, setPopularGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [guidesPage, setGuidesPage] = useState(1);
  const [hasMoreGuides, setHasMoreGuides] = useState(true);
  const [loadingMoreGuides, setLoadingMoreGuides] = useState(false);
  const [guideQuery, setGuideQuery] = useState('');
  const [aiTips, setAiTips] = useState<string[]>([]);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      fetch('/api/v1/discover?category=guides&limit=12&page=1').then((r) => r.json()),
      fetch('/api/v1/games/popular?limit=8').then((r) => r.json()),
    ])
      .then(([gRes, pRes]) => {
        if (gRes.status === 'fulfilled') {
          setGuides(Array.isArray(gRes.value?.items) ? gRes.value.items : []);
          setHasMoreGuides(Boolean(gRes.value?.hasMore));
        }
        if (pRes.status === 'fulfilled') setPopularGames(Array.isArray(pRes.value?.data) ? pRes.value.data : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const loadMoreGuides = async () => {
    if (loadingMoreGuides || !hasMoreGuides) return;
    setLoadingMoreGuides(true);
    const next = guidesPage + 1;
    try {
      const r = await fetch(`/api/v1/discover?category=guides&limit=12&page=${next}`).then((res) => res.json());
      setGuides((prev) => [...prev, ...(Array.isArray(r?.items) ? r.items : [])]);
      setGuidesPage(next);
      setHasMoreGuides(Boolean(r?.hasMore));
    } catch {
      setHasMoreGuides(false);
    } finally {
      setLoadingMoreGuides(false);
    }
  };

  const handleQuickGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = guideQuery.trim();
    if (!q) return;
    setAiLoading(true);
    setAiTips([]);
    setVideoId(null);
    try {
      const [sumRes, ytRes] = await Promise.all([
        fetch('/api/v1/ai/summarize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: `Game Guide & Walkthrough: ${q}`,
            content: `Give 4 practical gameplay tips, build advice, or walkthrough steps for: ${q}`,
            sourceName: 'TORN RING Guides',
          }),
        }).then((r) => r.json()),
        fetch(`/api/v1/ai/youtube?q=${encodeURIComponent(`${q} guide walkthrough`)}`).then((r) => r.json()),
      ]);
      setAiTips(Array.isArray(sumRes?.keyPoints) ? sumRes.keyPoints : []);
      setVideoId(ytRes?.videoId || null);
    } catch {
      setAiTips([`Search tips and walkthroughs for "${q}".`]);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            TORN RING GUIDES &amp; WALKTHROUGHS
          </h1>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Boss strategies, quest walkthroughs &amp; instant AI + YouTube guide lookup
          </p>
        </div>

        {/* AI Quick Guide Finder */}
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-xl)', padding: '20px', marginBottom: 'var(--space-8)' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
            ✦ Instant AI Walkthrough &amp; Video Guide
          </div>
          <form onSubmit={handleQuickGuide} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <input
              type="text"
              value={guideQuery}
              onChange={(e) => setGuideQuery(e.target.value)}
              placeholder="Ask for a guide (e.g. Elden Ring Malenia boss, GTA 6 money guide)..."
              style={{ flex: 1, minWidth: '220px', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-primary)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '13px' }}
            />
            <button
              type="submit"
              disabled={aiLoading}
              style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: 'var(--color-primary)', color: '#fff', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
            >
              {aiLoading ? 'Finding...' : 'Get Guide'}
            </button>
          </form>

          {(aiTips.length > 0 || videoId) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginTop: '18px' }}>
              {aiTips.length > 0 && (
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Key Tips</div>
                  <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.5 }}>
                    {aiTips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
              {videoId && (
                <div style={{ aspectRatio: '16/9', borderRadius: '10px', overflow: 'hidden', background: '#000' }}>
                  <iframe
                    src={`https://www.youtube.com/embed/${videoId}?rel=0`}
                    title={guideQuery}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    style={{ width: '100%', height: '100%', border: 'none' }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading guides..." />
          </div>
        ) : (
          <>
            {popularGames.length > 0 && (
              <section style={{ marginBottom: 'var(--space-8)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                    Popular Games Hub
                  </h2>
                  <Link to="/games" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'none' }}>
                    See All Games →
                  </Link>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '14px' }}>
                  {popularGames.map((g: any, idx: number) => (
                    <Link
                      key={g.slug || idx}
                      to={`/games/${g.slug}`}
                      style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden' }}
                    >
                      <div style={{ aspectRatio: '16/9', background: '#111' }}>
                        {g.coverImageUrl && (
                          <img src={g.coverImageUrl} alt={g.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        )}
                      </div>
                      <div style={{ padding: '10px', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {g.title}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {guides.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Latest Guides &amp; Tips
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {guides.map((g: any, idx: number) => (
                    <Link
                      key={`${g.slug}-${idx}`}
                      to={`/articles/${g.slug}`}
                      style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                    >
                      {g.imageUrl && (
                        <div style={{ aspectRatio: '16/9', background: '#111' }}>
                          <img src={g.imageUrl} alt={g.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {g.sourceName || 'Guide'}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {g.title}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                {hasMoreGuides && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                    <button
                      type="button"
                      onClick={loadMoreGuides}
                      disabled={loadingMoreGuides}
                      style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {loadingMoreGuides ? 'Loading...' : 'Load More Guides'}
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
