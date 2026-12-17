import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

export default function TechPage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [hackerNews, setHackerNews] = useState<any[]>([]);
  const [discoverNews, setDiscoverNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMoreTech, setLoadingMoreTech] = useState(false);
  const [loadingMoreNews, setLoadingMoreNews] = useState(false);
  const [techPage, setTechPage] = useState(1);
  const [newsPage, setNewsPage] = useState(1);
  const [hasMoreTech, setHasMoreTech] = useState(true);
  const [hasMoreNews, setHasMoreNews] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'TECH' | 'SCIENCE' | 'AI' | 'SPACE' | 'EDUCATION'>('ALL');

  const loadTechFeed = async (targetPage: number, append: boolean, activeTab = filter) => {
    if (append) setLoadingMoreTech(true);
    else setLoading(true);
    try {
      if (activeTab === 'AI' || activeTab === 'SPACE' || activeTab === 'EDUCATION') {
        const res = await fetch(`/api/v1/feeds/topics?topic=${activeTab.toLowerCase()}&page=${targetPage}`).then((r) => r.json());
        const list = (Array.isArray(res?.items) ? res.items : []).map((i: any) => ({ ...i, excerpt: i.summary }));
        setArticles((prev) => (append ? [...prev, ...list] : list));
        setHasMoreTech(Boolean(res?.hasMore));
      } else {
        const res = await fetch(`/api/v1/feeds/tech?page=${targetPage}`).then((r) => r.json());
        const art = Array.isArray(res?.articles) ? res.articles : [];
        const hn = Array.isArray(res?.hackerNews) ? res.hackerNews : [];
        setArticles((prev) => (append ? [...prev, ...art] : art));
        setHackerNews((prev) => (append ? [...prev, ...hn] : hn));
        setHasMoreTech(Boolean(res?.hasMore));
      }
      setTechPage(targetPage);
    } catch {
      if (!append) setArticles([]);
      setHasMoreTech(false);
    } finally {
      setLoading(false);
      setLoadingMoreTech(false);
    }
  };

  useEffect(() => {
    loadTechFeed(1, false, filter);
  }, [filter]);

  useEffect(() => {
    fetch('/api/v1/discover?category=tech&limit=6&page=1')
      .then((r) => r.json())
      .then((d) => {
        setDiscoverNews(Array.isArray(d?.items) ? d.items : []);
        setHasMoreNews(Boolean(d?.hasMore));
      })
      .catch(() => {});
  }, []);

  const loadMoreHeadlines = async () => {
    if (loadingMoreNews || !hasMoreNews) return;
    setLoadingMoreNews(true);
    const next = newsPage + 1;
    try {
      const d = await fetch(`/api/v1/discover?category=tech&limit=6&page=${next}`).then((r) => r.json());
      const items = Array.isArray(d?.items) ? d.items : [];
      setDiscoverNews((prev) => [...prev, ...items]);
      setNewsPage(next);
      setHasMoreNews(Boolean(d?.hasMore));
    } catch {
      setHasMoreNews(false);
    } finally {
      setLoadingMoreNews(false);
    }
  };

  const filtered =
    filter === 'ALL' || filter === 'AI' || filter === 'SPACE' || filter === 'EDUCATION'
      ? articles
      : articles.filter((a) => a.category === filter);

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            TORN RING TECH, AI &amp; SPACE
          </h1>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Developer deep-dives, AI breakthroughs, space exploration, education &amp; live Hacker News
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
          {[
            { id: 'ALL', label: 'All Tech' },
            { id: 'AI', label: 'AI & LLMs' },
            { id: 'SPACE', label: 'Space & Astronomy' },
            { id: 'EDUCATION', label: 'Education & Learning' },
            { id: 'TECH', label: 'Dev.to' },
            { id: 'SCIENCE', label: 'Science' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as any)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: filter === tab.id ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: filter === tab.id ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading tech & science feeds..." />
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', alignItems: 'start' }}>
            {/* Main Visual Feed */}
            <div style={{ gridColumn: 'span 2' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
                {filtered.map((a, idx) => (
                  <Link
                    key={`${a.id}-${idx}`}
                    to={`/articles/${a.slug}`}
                    style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                  >
                    {a.imageUrl && (
                      <div style={{ aspectRatio: '16/9', background: '#111' }}>
                        <img src={a.imageUrl} alt={a.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    )}
                    <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                        {a.sourceName} {a.readingTime ? `• ${a.readingTime} min read` : ''}
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: '6px' }}>
                        {a.title}
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {a.excerpt}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>

              {hasMoreTech && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                  <button
                    type="button"
                    onClick={() => loadTechFeed(techPage + 1, true)}
                    disabled={loadingMoreTech}
                    style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {loadingMoreTech ? 'Loading...' : 'Load More Tech & Science'}
                  </button>
                </div>
              )}
            </div>

            {/* Hacker News Sidebar */}
            <aside style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', padding: '18px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
                🔥 Hacker News Top Discussions
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {hackerNews.map((hn, idx) => (
                  <a
                    key={`${hn.id}-${idx}`}
                    href={hn.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: 'none', paddingBottom: '10px', borderBottom: '1px solid var(--border-primary)' }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: '4px' }}>
                      {idx + 1}. {hn.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      ▲ {hn.score} points • 💬 {hn.comments} comments • by {hn.by}
                    </div>
                  </a>
                ))}
              </div>
            </aside>
          </div>
        )}

        {discoverNews.length > 0 && (
          <section style={{ marginTop: 'var(--space-10)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
              Latest Tech Headlines
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
              {discoverNews.map((n: any, idx: number) => (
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
                    <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>{n.sourceName || 'Tech'}</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>{n.title}</div>
                  </div>
                </Link>
              ))}
            </div>
            {hasMoreNews && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                <button
                  type="button"
                  onClick={loadMoreHeadlines}
                  disabled={loadingMoreNews}
                  style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {loadingMoreNews ? 'Loading...' : 'Load More Headlines'}
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}
