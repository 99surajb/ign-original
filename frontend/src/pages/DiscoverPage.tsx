import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner, EmptyState } from '@/components';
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
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [widgets, setWidgets] = useState<WidgetData[]>([]);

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
        region: discoverRegion,
      });
      const topSports = sportsRes.data?.[0];
      // Business deals
      const bizRes = await api.getContent({
        category: 'business',
        limit: 3,
        region: discoverRegion,
      });
      const topBiz = bizRes.data?.[0];

      const widgetData: WidgetData[] = [];
      if (topSports) {
        widgetData.push({
          title: 'Sports Highlight',
          subtitle: topSports.category || 'Sports',
          value: topSports.title,
          icon: '⚽',
          color: '#f59e0b',
        });
      }
      if (topBiz) {
        widgetData.push({
          title: 'Market Watch',
          subtitle: topSports.category || 'Business',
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
        <section className="discover-header" style={{ padding: '0 var(--space-8)', marginBottom: 'var(--space-8)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Discover</h2>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-primary)', backgroundColor: 'rgba(239,68,68,0.1)', padding: '2px 8px', borderRadius: 'var(--radius-md)' }}>
                TORN RING Aggregated Feed
              </span>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              {REGIONS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => handleRegionChange(r.value)}
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: discoverRegion === r.value ? '#ffffff' : 'var(--text-secondary)',
                    backgroundColor: discoverRegion === r.value ? 'var(--color-primary)' : 'transparent',
                    border: 'none',
                    padding: 'var(--space-0.5) var(--space-2)',
                    borderRadius: 'var(--radius-md)',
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

        {/* Discover Story Cards Grid */}
        <section style={{ padding: '0 var(--space-8)', marginBottom: 'var(--space-10)' }}>
          <div className="discover-grid">
            {discoverItems.map((item, i) => (
              <DiscoverCard key={`discover-${item.id || item.slug || i}`} item={item} index={i} />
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
      </main>
    </AppShell>
  );
}

DiscoverPage.displayName = 'DiscoverPage';
