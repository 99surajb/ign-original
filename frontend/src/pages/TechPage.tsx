import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

export default function TechPage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [hackerNews, setHackerNews] = useState<any[]>([]);
  const [discoverNews, setDiscoverNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'TECH' | 'SCIENCE'>('ALL');

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      fetch('/api/v1/feeds/tech').then((r) => r.json()),
      fetch('/api/v1/discover?category=tech&limit=6').then((r) => r.json()),
    ])
      .then(([techRes, discRes]) => {
        if (techRes.status === 'fulfilled') {
          setArticles(Array.isArray(techRes.value?.articles) ? techRes.value.articles : []);
          setHackerNews(Array.isArray(techRes.value?.hackerNews) ? techRes.value.hackerNews : []);
        }
        if (discRes.status === 'fulfilled') {
          setDiscoverNews(Array.isArray(discRes.value?.items) ? discRes.value.items : []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'ALL' ? articles : articles.filter((a) => a.category === filter);

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            TORN RING TECH &amp; SCIENCE
          </h1>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Developer deep-dives, space &amp; AI breakthroughs, and live Hacker News discussions
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
          {(['ALL', 'TECH', 'SCIENCE'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: filter === tab ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: filter === tab ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab === 'ALL' ? 'All Tech & Science' : tab === 'TECH' ? 'Dev & AI (Dev.to)' : 'Space & Science'}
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
            <div style={{ gridColumn: 'span 2', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
              {filtered.map((a, idx) => (
                <Link
                  key={a.id || idx}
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

            {/* Hacker News Sidebar */}
            <aside style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '12px', padding: '18px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
                🔥 Hacker News Top Discussions
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {hackerNews.map((hn, idx) => (
                  <a
                    key={hn.id || idx}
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
                    <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>{n.sourceName || 'Tech'}</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>{n.title}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
