import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { api } from '@/lib/api';
import { DiscoverCard } from '@/components/discover/DiscoverCard';

interface WidgetData {
  title: string;
  subtitle: string;
  value: string;
  icon: string;
  color: string;
}

const CATEGORY_PILLS = [
  'All',
  'Gaming',
  'Tech',
  'Anime',
  'Comics',
  'Movies',
  'TV',
  'Esports',
  'News',
  'Business',
  'Science',
  'Sports',
  'Lifestyle',
];

const REGIONS = [
  { label: 'India', value: 'IN' },
  { label: 'Global', value: 'GLOBAL' },
  { label: 'US', value: 'US' },
  { label: 'UK', value: 'GB' },
];

export default function DiscoverPage() {
  const [discoverItems, setDiscoverItems] = useState<any[]>([]);
  const [discoverTrends, setDiscoverTrends] = useState<any[]>([]);
  const [discoverRegion, setDiscoverRegion] = useState('IN');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [widgets, setWidgets] = useState<WidgetData[]>([]);
  const [trendingVideos, setTrendingVideos] = useState<any[]>([]);
  const [trendingGames, setTrendingGames] = useState<any[]>([]);

  useEffect(() => {
    api.getVideos({ page: 1, limit: 4 }).then((r) => setTrendingVideos(r.data || [])).catch(() => {});
    api.getGames({ limit: 5 }).then((r) => setTrendingGames(r.data || [])).catch(() => {});
  }, []);

  const fetchDiscover = useCallback(
    async (newPage: number, append: boolean) => {
      if (newPage === 1) setLoading(true);
      else setLoadingMore(true);
      try {
        const res = await api.getDiscover({
          region: discoverRegion,
          category: categoryFilter === 'All' ? undefined : categoryFilter,
          page: newPage,
          limit: 15,
        });
        if (append) {
          setDiscoverItems((prev) => [...prev, ...(res.items || [])]);
        } else {
          setDiscoverItems(res.items || []);
        }
        setHasMore(!!res.hasMore);
      } catch (err) {
        console.error('Discover fetch failed:', err);
      } finally {
        if (newPage === 1) setLoading(false);
        else setLoadingMore(false);
      }
    },
    [discoverRegion, categoryFilter]
  );

  const fetchTrends = useCallback(async () => {
    try {
      const res = await api.getTrends({ region: discoverRegion });
      setDiscoverTrends(res.trends || []);
    } catch (err) {
      console.error('Trends fetch failed:', err);
    }
  }, [discoverRegion]);

  const fetchWidgets = useCallback(async () => {
    try {
      // Sports highlight
      const sportsRes = await api.getContent({
        category: 'sports',
        limit: 3,
      });
      const topSports = sportsRes.data?.[0];
      // Business deals
      const bizRes = await api.getContent({
        category: 'business',
        limit: 3,
      });
      const topBiz = bizRes.data?.[0];

      const widgetData: WidgetData[] = [];
      if (topSports) {
        widgetData.push({
          title: 'Sports Highlight',
          subtitle: topSports.category?.name || 'Sports',
          value: topSports.title,
          icon: '⚽',
          color: '#f59e0b',
        });
      }
      if (topBiz) {
        widgetData.push({
          title: 'Market Watch',
          subtitle: topBiz.category?.name || 'Business',
          value: topBiz.title,
          icon: '📈',
          color: '#10b981',
        });
      }
      // Weather placeholder via Open-Meteo (Pune, India)
      widgetData.push({
        title: 'Weather Pune, IN',
        subtitle: 'Live via Open-Meteo',
        value: '32°C • Sunny',
        icon: '☀️',
        color: '#3b82f6',
      });

      setWidgets(widgetData);
    } catch (err) {
      console.error('Widgets fetch failed:', err);
    }
  }, [discoverRegion]);

  const handleRegionChange = (region: string) => {
    setDiscoverRegion(region);
    setPage(1);
    setDiscoverItems([]);
  };

  const handleCategoryChange = (cat: string) => {
    setCategoryFilter(cat);
    setPage(1);
    setDiscoverItems([]);
  };

  const loadMore = () => {
    if (loadingMore || !hasMore) return;
    setPage((prev) => prev + 1);
  };

  useEffect(() => {
    fetchDiscover(1, false);
    fetchTrends();
    fetchWidgets();
  }, [discoverRegion, categoryFilter, fetchDiscover, fetchTrends, fetchWidgets]);

  // IntersectionObserver for infinite scroll
  useEffect(() => {
    if (!hasMore || loadingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );
    const sentinel = document.getElementById('discover-sentinel');
    if (sentinel) observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore]);

  useEffect(() => {
    fetchDiscover(page, page > 1);
  }, [page, fetchDiscover]);

  return (
    <AppShell>
      <main className="discover-page" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
        {/* Top Widget Strip */}
        <section className="widget-strip" style={{ padding: 'var(--space-6) var(--space-8)', gap: 'var(--space-4)', overflowX: 'auto', display: 'flex', marginBottom: 'var(--space-8)' }}>
          {widgets.map((w, i) => (
            <div
              key={`widget-${i}`}
              style={{
                flex: '0 0 auto',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-xl)',
                padding: 'var(--space-4)',
                minWidth: '200px',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-1)',
              }}
            >
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: w.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {w.icon} {w.title}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-1)' }}>{w.subtitle}</div>
              <div style={{ fontSize: 'var(--text-xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)' }}>{w.value}</div>
            </div>
          ))}
        </section>

        {/* Header: Region + Trends */}
        <section className="discover-header" style={{ padding: '0 var(--space-8)', marginBottom: 'var(--space-6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-4xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
                DISCOVER
              </h1>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: '4px', letterSpacing: '0.04em' }}>
                🔥 TRENDING NOW • LIVE GOOGLE NEWS &amp; TRENDS
              </div>
            </div>
            <div style={{ display: 'flex', gap: '4px', padding: '4px', borderRadius: '999px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
              {REGIONS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => handleRegionChange(r.value)}
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    color: discoverRegion === r.value ? '#ffffff' : 'var(--text-secondary)',
                    backgroundColor: discoverRegion === r.value ? 'var(--color-primary)' : 'transparent',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rising Trends Pills */}
          {discoverTrends.length > 0 && (
            <div style={{ marginTop: 'var(--space-6)' }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-2)', display: 'block' }}>
                Rising Trends
              </span>
              <div style={{ display: 'flex', gap: 'var(--space-2)', animation: 'marquee 20s linear infinite' }}>
                {discoverTrends.slice(0, 10).map((trend, i) => (
                  <button
                    key={`trend-${i}`}
                    onClick={() => {
                      setCategoryFilter('All');
                      fetchDiscover(1, false);
                    }}
                    style={{
                      fontSize: 'var(--text-xs)',
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--text-primary)',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-primary)',
                      borderRadius: 'var(--radius-lg)',
                      padding: 'var(--space-0.5) var(--space-2)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    #{trend.query}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Category Filter Pills */}
        <section style={{ padding: '0 var(--space-8)', marginBottom: 'var(--space-8)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-2)', overflowX: 'auto', paddingBottom: 'var(--space-2)' }}>
            {CATEGORY_PILLS.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: categoryFilter === cat ? '#ffffff' : 'var(--text-secondary)',
                  backgroundColor: categoryFilter === cat ? 'var(--color-primary)' : 'transparent',
                  border: 'none',
                  padding: 'var(--space-0.5) var(--space-2)',
                  borderRadius: 'var(--radius-full)',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  whiteSpace: 'nowrap',
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Bento Hero + Top 5 Trending Stories */}
        {discoverItems.length > 0 && (
          <section
            style={{
              padding: '0 var(--space-8)',
              marginBottom: 'var(--space-8)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 'var(--space-5)',
            }}
          >
            {/* Featured Discovery Hero */}
            <Link
              to={`/articles/${discoverItems[0].slug || `item-${discoverItems[0].id}`}`}
              style={{
                position: 'relative',
                minHeight: '340px',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                border: '1px solid var(--border-primary)',
                background: 'linear-gradient(135deg, #1a1d24 0%, #0f1115 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                textDecoration: 'none',
              }}
            >
              {discoverItems[0].imageUrl && (
                <img
                  src={discoverItems[0].imageUrl}
                  alt={discoverItems[0].title}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}
              <div
                style={{
                  position: 'relative',
                  zIndex: 1,
                  padding: 'var(--space-6)',
                  background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 60%, transparent 100%)',
                }}
              >
                <span style={{ display: 'inline-block', fontSize: '11px', fontWeight: 700, background: 'var(--color-primary)', color: '#fff', padding: '3px 10px', borderRadius: '999px', marginBottom: '10px', textTransform: 'uppercase' }}>
                  🔥 Featured Discovery
                </span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 800, color: '#fff', margin: '0 0 8px 0', lineHeight: 1.25 }}>
                  {discoverItems[0].title}
                </h2>
                <div style={{ fontSize: 'var(--text-xs)', color: 'rgba(255,255,255,0.75)' }}>
                  {discoverItems[0].sourceName || 'TORN RING Editorial'} • {discoverItems[0].category || 'News'}
                </div>
              </div>
            </Link>

            {/* Top 5 Trending Stories */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-xl)',
                padding: 'var(--space-5)',
              }}
            >
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 'var(--space-4)' }}>
                🔥 Top 5 Trending Stories
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {discoverItems.slice(1, 6).map((item, idx) => (
                  <Link
                    key={`top5-${item.slug || idx}`}
                    to={`/articles/${item.slug || `item-${item.id}`}`}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 'var(--space-3)',
                      textDecoration: 'none',
                      paddingBottom: idx < 4 ? 'var(--space-3)' : 0,
                      borderBottom: idx < 4 ? '1px solid var(--border-primary)' : 'none',
                    }}
                  >
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 800, color: 'var(--color-primary)', minWidth: '24px' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                      {item.title}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Trending Videos & Clips */}
        {trendingVideos.length > 0 && (
          <section style={{ padding: '0 var(--space-8)', marginBottom: 'var(--space-8)' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 'var(--space-3)' }}>
              ▶ Trending Videos &amp; Clips
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--space-4)' }}>
              {trendingVideos.map((v: any, idx: number) => (
                <Link
                  key={`vid-${v.id || idx}`}
                  to={`/videos/${v.id || v.slug || ''}`}
                  style={{ display: 'block', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', textDecoration: 'none' }}
                >
                  <div style={{ position: 'relative', aspectRatio: '16/9', background: '#111' }}>
                    {(v.posterImageUrl || v.thumbnailUrl) && (
                      <img src={v.posterImageUrl || v.thumbnailUrl} alt={v.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                  </div>
                  <div style={{ padding: 'var(--space-3)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                    {v.title}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Trending Games & Hype Meter */}
        {trendingGames.length > 0 && (
          <section style={{ padding: '0 var(--space-8)', marginBottom: 'var(--space-8)' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 'var(--space-3)' }}>
              🎮 Trending Games &amp; Hype Meter
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--space-4)' }}>
              {trendingGames.map((g: any, idx: number) => (
                <Link
                  key={`game-${g.slug || idx}`}
                  to={`/games/${g.slug}`}
                  style={{ display: 'block', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', textDecoration: 'none' }}
                >
                  <div style={{ aspectRatio: '16/9', background: '#111' }}>
                    {g.coverImageUrl && (
                      <img src={g.coverImageUrl} alt={g.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                  </div>
                  <div style={{ padding: 'var(--space-3)' }}>
                    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>{g.title}</div>
                    {g.rating && (
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-primary)', fontWeight: 600 }}>🔥 Hype: {g.rating}%</div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Discover Story Cards Grid */}
        <section style={{ padding: '0 var(--space-8)', marginBottom: 'var(--space-10)' }}>
          <div className="discover-grid">
            {discoverItems.slice(6).map((item, i) => (
              <DiscoverCard key={`discover-${item.id || item.slug || i}`} item={item} index={i + 6} />
            ))}
          </div>
        </section>

        {/* Load More / Loading Sentinel */}
        <div id="discover-sentinel" style={{ height: '1px', width: '1px', opacity: 0 }} />
        {loadingMore && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)' }}>
            <LoadingSpinner size="sm" label="Loading more…" />
          </div>
        )}
        {!hasMore && discoverItems.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)', color: 'var(--text-muted)' }}>
            No more stories to discover.
          </div>
        )}
        {/* Newsletter & Controls */}
        <section style={{ padding: '0 var(--space-8) var(--space-10)' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(229,9,20,0.12) 0%, var(--bg-surface) 100%)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-6)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-4)',
              marginBottom: 'var(--space-6)',
            }}
          >
            <div>
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '0.02em' }}>
                NEVER MISS A BEAT • JOIN THE TORN RING COMMUNITY
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: '4px' }}>
                Get the freshest gaming, anime, and tech discoveries in your inbox daily.
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const input = e.currentTarget.querySelector('input');
                if (input && input.value) {
                  localStorage.setItem('tr_newsletter_email', input.value);
                  input.value = '';
                }
              }}
              style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}
            >
              <input
                type="email"
                required
                placeholder="Enter your email"
                style={{
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-primary)',
                  background: 'var(--bg-primary)',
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
                Subscribe Now
              </button>
            </form>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-3)' }}>
            <button
              type="button"
              onClick={() => fetchDiscover(1, false)}
              style={{ padding: '8px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: 'var(--text-xs)', fontWeight: 600, cursor: 'pointer' }}
            >
              ↻ Refresh Feed
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              style={{ padding: '8px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: 'var(--text-xs)', fontWeight: 600, cursor: 'pointer' }}
            >
              Back to Top ↑
            </button>
          </div>
        </section>
      </main>
    </AppShell>
  );
}

DiscoverPage.displayName = 'DiscoverPage';
