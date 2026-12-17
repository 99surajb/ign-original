import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { api } from '@/lib/api';
import { DiscoverCard } from '@/components/discover/DiscoverCard';
import { getTopInterests, recordInterest } from '@/lib/personalization';

interface WidgetData {
  title: string;
  subtitle: string;
  value: string;
  icon: string;
  color: string;
  to?: string;
}

const CATEGORY_PILLS = [
  'All',
  'Saved',
  'Gaming',
  'AI',
  'Tech',
  'Space',
  'Anime',
  'Comics',
  'Movies',
  'TV',
  'Esports',
  'Sports',
  'Science',
  'Education',
  'World',
  'Business',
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
  const [refreshing, setRefreshing] = useState(false);
  const [widgets, setWidgets] = useState<WidgetData[]>([]);
  const [dailyBriefing, setDailyBriefing] = useState<string[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [trendingVideos, setTrendingVideos] = useState<any[]>([]);
  const [trendingGames, setTrendingGames] = useState<any[]>([]);
  const [topInterests] = useState<string[]>(() => getTopInterests(3));

  useEffect(() => {
    api.getVideos({ page: 1, limit: 4 }).then((r) => setTrendingVideos(r.data || [])).catch(() => {});
    api.getGames({ limit: 5 }).then((r) => setTrendingGames(r.data || [])).catch(() => {});
  }, []);

  const fetchDiscover = useCallback(
    async (newPage: number, append: boolean, forceRefresh = false) => {
      if (categoryFilter === 'Saved') {
        setLoading(false);
        setLoadingMore(false);
        setHasMore(false);
        return;
      }
      if (newPage === 1) setLoading(true);
      else setLoadingMore(true);
      try {
        recordInterest(categoryFilter);
        const catLower = categoryFilter.toLowerCase();
        if (['space', 'ai', 'education', 'world'].includes(catLower)) {
          const tRes = await fetch(`/api/v1/feeds/topics?topic=${catLower}&page=${newPage}`).then((r) => r.json());
          const tItems = Array.isArray(tRes?.items) ? tRes.items : [];
          setDiscoverItems((prev) => (append ? [...prev, ...tItems] : tItems));
          setHasMore(Boolean(tRes?.hasMore));
          return;
        }
        const params = new URLSearchParams({
          region: discoverRegion,
          page: String(newPage),
          limit: '15',
        });
        if (categoryFilter !== 'All') params.set('category', categoryFilter);
        if (forceRefresh) params.set('refresh', '1');

        const res = await fetch(`/api/v1/discover?${params.toString()}`).then((r) => r.json());
        const items = Array.isArray(res?.items) ? res.items : [];
        if (append) {
          setDiscoverItems((prev) => {
            const seen = new Set(prev.map((x) => x.slug));
            const next = items.filter((x: any) => x.slug && !seen.has(x.slug));
            return [...prev, ...next];
          });
        } else {
          setDiscoverItems(items);
          if (items.length > 0) {
            setDailyBriefing(items.slice(0, 3).map((x: any) => x.title));
          }
        }
        setHasMore(Boolean(res?.hasMore));
      } catch (err) {
        console.error('Discover fetch failed:', err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [discoverRegion, categoryFilter]
  );

  const fetchTrends = useCallback(async () => {
    try {
      const res = await api.getTrends({ region: discoverRegion });
      setDiscoverTrends(res.trends || []);
    } catch {
      // Non-fatal
    }
  }, [discoverRegion]);

  const fetchWidgets = useCallback(async () => {
    try {
      const [sportsRes, bizRes, weatherRes] = await Promise.allSettled([
        fetch('/api/v1/feeds/sports').then((r) => r.json()),
        api.getContent({ category: 'business', limit: 2 }),
        fetch('https://api.open-meteo.com/v1/forecast?latitude=18.52&longitude=73.85&current_weather=true').then((r) => r.json()),
      ]);

      const widgetData: WidgetData[] = [];
      if (sportsRes.status === 'fulfilled') {
        const matches: any[] = Array.isArray(sportsRes.value?.matches) ? sportsRes.value.matches : [];
        const cricket = matches.find((m) => m.sport === 'Cricket');
        const footballOrNba = matches.find((m) => m.sport === 'Football' || m.sport === 'Basketball');

        widgetData.push({
          title: cricket ? `LIVE CRICKET • ${cricket.league}` : 'LIVE CRICKET',
          subtitle: cricket ? `${cricket.team1} vs ${cricket.team2}` : 'Global Cricket Center',
          value: cricket ? (cricket.statusDetail || cricket.name) : 'Scores & Fixtures →',
          icon: '🏏',
          color: '#f59e0b',
          to: '/sports',
        });

        widgetData.push({
          title: footballOrNba ? `${footballOrNba.sport.toUpperCase()} • ${footballOrNba.league}` : 'FOOTBALL & NBA',
          subtitle: footballOrNba ? `${footballOrNba.team1} vs ${footballOrNba.team2}` : 'Live Global Scores',
          value:
            footballOrNba && footballOrNba.score1 !== null && footballOrNba.score2 !== null && footballOrNba.status !== 'upcoming'
              ? `${footballOrNba.score1} - ${footballOrNba.score2} (${footballOrNba.statusDetail || 'LIVE'})`
              : footballOrNba?.statusDetail || 'Match Center →',
          icon: '⚽',
          color: '#22c55e',
          to: '/sports',
        });
      }

      if (bizRes.status === 'fulfilled' && bizRes.value?.data?.[0]) {
        widgetData.push({
          title: 'MARKET WATCH',
          subtitle: 'Business & Tech',
          value: bizRes.value.data[0].title,
          icon: '📈',
          color: '#10b981',
          to: `/articles/${bizRes.value.data[0].slug}`,
        });
      }

      if (weatherRes.status === 'fulfilled' && weatherRes.value?.current_weather) {
        const temp = weatherRes.value.current_weather.temperature;
        const code = weatherRes.value.current_weather.weathercode;
        const condition = code === 0 ? 'Clear' : code < 4 ? 'Partly Cloudy' : code < 60 ? 'Foggy' : 'Rain';
        widgetData.push({
          title: `WEATHER ${discoverRegion}`,
          subtitle: 'Live via Open-Meteo',
          value: `${temp}°C • ${condition}`,
          icon: '☀️',
          color: '#38bdf8',
        });
      }

      setWidgets(widgetData);
    } catch {
      // Non-fatal
    }
  }, [discoverRegion]);

  useEffect(() => {
    setPage(1);
    void fetchDiscover(1, false, false);
    void fetchTrends();
    void fetchWidgets();
  }, [discoverRegion, categoryFilter, fetchDiscover, fetchTrends, fetchWidgets]);

  const handleRefresh = () => {
    setRefreshing(true);
    setPage(1);
    void fetchDiscover(1, false, true);
    void fetchTrends();
    void fetchWidgets();
  };

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    const next = page + 1;
    setPage(next);
    void fetchDiscover(next, true, false);
  };

  const toggleAudioBriefing = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || dailyBriefing.length === 0) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(`TORN RING Daily Briefing. ${dailyBriefing.join('. ')}`);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  };

  const displayedItems =
    categoryFilter === 'Saved'
      ? discoverItems.filter((it) => localStorage.getItem(`torn_ring_bookmark_${it.slug || `item-${it.id}`}`) === '1')
      : discoverItems;

  const leadItem = displayedItems[0];
  const gridItems = displayedItems.slice(1);

  return (
    <AppShell>
      <main className="discover-page" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', paddingBottom: 'var(--space-10)' }}>
        {/* 1. Live Pulse Bar (Cricket, Football/NBA, Market, Weather) */}
        <section style={{ padding: 'var(--space-5) var(--space-4) 0', maxWidth: 'var(--container-xl)', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: 'var(--space-6)' }}>
            {widgets.map((w, i) => {
              const cardContent = (
                <div
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    height: '100%',
                  }}
                >
                  <div style={{ fontSize: '10px', fontWeight: 800, color: w.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {w.icon} {w.title}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {w.subtitle}
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {w.value}
                  </div>
                </div>
              );
              return w.to ? (
                <Link key={i} to={w.to} style={{ textDecoration: 'none' }}>
                  {cardContent}
                </Link>
              ) : (
                <div key={i}>{cardContent}</div>
              );
            })}
          </div>

          {/* 2. Header: Region + Top Refresh Feed + For You */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-4xl)', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
                DISCOVER
              </h1>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: '4px', letterSpacing: '0.04em' }}>
                🔥 TRENDING NOW • LIVE NEWS, SPORTS &amp; AI BRIEFINGS
              </div>
              {topInterests.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', letterSpacing: '0.06em' }}>
                    ✦ FOR YOU:
                  </span>
                  {topInterests.map((interest) => (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => setCategoryFilter(interest.charAt(0).toUpperCase() + interest.slice(1))}
                      style={{
                        padding: '2px 10px',
                        borderRadius: '999px',
                        border: '1px solid var(--border-primary)',
                        background: 'var(--bg-tertiary)',
                        color: 'var(--text-primary)',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textTransform: 'capitalize',
                      }}
                    >
                      {interest}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                style={{
                  padding: '8px 16px',
                  borderRadius: '999px',
                  border: '1px solid var(--color-primary)',
                  background: 'rgba(191,19,19,0.14)',
                  color: '#fff',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {refreshing ? 'Refreshing...' : '↻ Refresh Feed'}
              </button>

              <div style={{ display: 'flex', gap: '4px', padding: '4px', borderRadius: '999px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)' }}>
                {REGIONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setDiscoverRegion(r.value)}
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      color: discoverRegion === r.value ? '#ffffff' : 'var(--text-secondary)',
                      backgroundColor: discoverRegion === r.value ? 'var(--color-primary)' : 'transparent',
                      border: 'none',
                      padding: '5px 12px',
                      borderRadius: '999px',
                      cursor: 'pointer',
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Rising Trends Pills */}
          {discoverTrends.length > 0 && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                RISING TRENDS
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {discoverTrends.slice(0, 10).map((t: any, idx: number) => (
                  <span
                    key={idx}
                    style={{ fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '999px', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', color: 'var(--text-secondary)' }}
                  >
                    #{t.query}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Category Pills + Saved */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
            {CATEGORY_PILLS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-primary)',
                  background: categoryFilter === cat ? 'var(--color-primary)' : 'var(--bg-surface)',
                  color: categoryFilter === cat ? '#fff' : 'var(--text-secondary)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {cat === 'Saved' ? '★ Saved' : cat}
              </button>
            ))}
          </div>

          {/* 3. AI Daily Briefing Card */}
          {dailyBriefing.length > 0 && (
            <div
              style={{
                marginBottom: 'var(--space-6)',
                padding: '16px 20px',
                borderRadius: '14px',
                border: '1px solid rgba(229,9,20,0.4)',
                background: 'linear-gradient(135deg, rgba(229,9,20,0.12) 0%, var(--bg-surface) 100%)',
                boxShadow: '0 0 24px rgba(229,9,20,0.1)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 900, color: '#ff5a5a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  ✦ AI Daily Briefing • Top {dailyBriefing.length} Takeaways
                </span>
                <button
                  type="button"
                  onClick={toggleAudioBriefing}
                  style={{ padding: '4px 12px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {speaking ? '⏹ Stop Audio' : '🔊 Listen to Briefing'}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                {dailyBriefing.map((line, i) => (
                  <div key={i} style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45, display: 'flex', gap: '8px' }}>
                    <span style={{ color: 'var(--color-primary)', fontWeight: 900 }}>0{i + 1}</span>
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Trending Videos & Games Mini Strips */}
          {trendingVideos.length > 0 && (
            <div style={{ marginBottom: 'var(--space-6)' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                ▶ Trending Videos &amp; Clips
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                {trendingVideos.slice(0, 4).map((v: any, i: number) => (
                  <Link
                    key={v.id || i}
                    to="/videos"
                    style={{ textDecoration: 'none', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)' }}
                  >
                    <div style={{ aspectRatio: '16/9', background: '#111' }}>
                      {v.posterImageUrl && <img src={v.posterImageUrl} alt={v.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                    <div style={{ padding: '8px 10px', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {v.title}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {trendingGames.length > 0 && (
            <div style={{ marginBottom: 'var(--space-8)' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                🎮 Trending Games &amp; Hype Meter
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
                {trendingGames.slice(0, 5).map((g: any, i: number) => (
                  <Link
                    key={g.slug || i}
                    to={`/games/${g.slug}`}
                    style={{ textDecoration: 'none', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)' }}
                  >
                    <div style={{ aspectRatio: '16/9', background: '#111' }}>
                      {g.coverImageUrl && <img src={g.coverImageUrl} alt={g.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                    <div style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {g.title}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--color-primary)', fontWeight: 700, marginTop: '2px' }}>
                        🔥 Hype: {g.metacriticScore || (g.rating ? Math.round(g.rating * 20) : 82)}%
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* 5. Magazine Lead Story + 3-Column Discover Grid */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-12)' }}>
              <LoadingSpinner size="lg" label="Loading Discover feed..." />
            </div>
          ) : displayedItems.length === 0 ? (
            <div style={{ padding: 'var(--space-10)', textAlign: 'center', color: 'var(--text-muted)' }}>
              {categoryFilter === 'Saved'
                ? 'No saved stories yet. Click ☆ Save on any card to bookmark it here.'
                : 'No stories found for this filter. Try Refresh Feed or switch region.'}
            </div>
          ) : (
            <>
              {leadItem && (
                <div style={{ marginBottom: 'var(--space-6)' }}>
                  <DiscoverCard item={leadItem} index={0} />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-6)' }}>
                {gridItems.map((item, idx) => (
                  <DiscoverCard key={`${item.slug || item.id}-${idx}`} item={item} index={idx + 1} />
                ))}
              </div>
            </>
          )}

          {/* 6. Load More + Bottom Controls */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: 'var(--space-8)' }}>
            {hasMore && categoryFilter !== 'Saved' && (
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                style={{ padding: '10px 24px', borderRadius: '999px', border: 'none', background: 'var(--color-primary)', color: '#fff', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
              >
                {loadingMore ? 'Loading more...' : 'Load More Stories'}
              </button>
            )}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              style={{ padding: '10px 20px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              {refreshing ? 'Refreshing...' : '↻ Refresh Feed'}
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              style={{ padding: '10px 20px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              Back to Top ↑
            </button>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
