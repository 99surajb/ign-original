import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

const SPORTS_TABS = ['All Sports', 'Football', 'Basketball', 'Cricket', 'Formula 1', 'Tennis'];

export default function SportsPage() {
  const [matches, setMatches] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sportFilter, setSportFilter] = useState('All Sports');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'completed'>('all');
  const [visibleMatches, setVisibleMatches] = useState(12);
  const [extraNews, setExtraNews] = useState<any[]>([]);
  const [newsPage, setNewsPage] = useState(1);
  const [hasMoreNews, setHasMoreNews] = useState(true);
  const [loadingMoreNews, setLoadingMoreNews] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      fetch('/api/v1/feeds/sports').then((r) => r.json()),
      fetch('/api/v1/feeds/videos?category=sports&page=1').then((r) => r.json()),
      fetch('/api/v1/discover?category=sports&limit=6&page=1').then((r) => r.json()),
    ])
      .then(([sRes, vRes, dRes]) => {
        if (sRes.status === 'fulfilled') {
          setMatches(Array.isArray(sRes.value?.matches) ? sRes.value.matches : []);
          setNews(Array.isArray(sRes.value?.news) ? sRes.value.news : []);
        }
        if (vRes.status === 'fulfilled') {
          setVideos(Array.isArray(vRes.value?.data) ? vRes.value.data : []);
        }
        if (dRes.status === 'fulfilled') {
          setExtraNews(Array.isArray(dRes.value?.items) ? dRes.value.items : []);
          setHasMoreNews(Boolean(dRes.value?.hasMore));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const loadMoreNews = async () => {
    if (loadingMoreNews || !hasMoreNews) return;
    setLoadingMoreNews(true);
    const next = newsPage + 1;
    try {
      const r = await fetch(`/api/v1/discover?category=sports&limit=6&page=${next}`).then((res) => res.json());
      setExtraNews((prev) => [...prev, ...(Array.isArray(r?.items) ? r.items : [])]);
      setNewsPage(next);
      setHasMoreNews(Boolean(r?.hasMore));
    } catch {
      setHasMoreNews(false);
    } finally {
      setLoadingMoreNews(false);
    }
  };

  const filteredMatches = matches.filter((m) => {
    const okSport = sportFilter === 'All Sports' || m.sport === sportFilter;
    const okStatus = statusFilter === 'all' || m.status === statusFilter;
    return okSport && okStatus;
  });

  const combinedNews = [
    ...news.filter((n) => sportFilter === 'All Sports' || n.sport === sportFilter),
    ...extraNews,
  ];

  const liveCount = matches.filter((m) => m.status === 'live').length;

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING GLOBAL SPORTS
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Live scoreboards, upcoming fixtures, highlights &amp; global sports news across Football, NBA, Cricket, F1 &amp; Tennis
            </p>
          </div>
          {liveCount > 0 && (
            <span style={{ padding: '6px 14px', borderRadius: '999px', background: 'rgba(229,9,20,0.16)', border: '1px solid var(--color-primary)', color: 'var(--color-primary)', fontSize: '12px', fontWeight: 800 }}>
              ● {liveCount} LIVE NOW
            </span>
          )}
        </div>

        {/* Sport + Status Filters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--space-6)' }}>
          {SPORTS_TABS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                setSportFilter(sp);
                setVisibleMatches(12);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: sportFilter === sp ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: sportFilter === sp ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {sp}
            </button>
          ))}
          <span style={{ width: '1px', height: '24px', background: 'var(--border-primary)', margin: '0 4px' }} />
          {(['all', 'live', 'upcoming', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setVisibleMatches(12);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: statusFilter === st ? 'var(--bg-tertiary)' : 'transparent',
                color: statusFilter === st ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {st}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading global sports..." />
          </div>
        ) : (
          <>
            {/* Scoreboard Grid */}
            {filteredMatches.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Global Match Center ({filteredMatches.length})
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
                  {filteredMatches.slice(0, visibleMatches).map((m) => {
                    const isLive = m.status === 'live';
                    return (
                      <div
                        key={m.id}
                        style={{
                          background: 'var(--bg-surface)',
                          border: `1px solid ${isLive ? 'var(--color-primary)' : 'var(--border-primary)'}`,
                          borderRadius: '12px',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                            {m.sport} • {m.league}
                          </span>
                          <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: isLive ? 'var(--color-primary)' : 'var(--bg-tertiary)', color: isLive ? '#fff' : 'var(--text-secondary)', textTransform: 'uppercase' }}>
                            {isLive ? '● LIVE' : m.statusDetail || m.status}
                          </span>
                        </div>

                        {m.sport === 'Formula 1' || m.sport === 'Tennis' ? (
                          <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)' }}>
                            {m.name}
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                              {m.logo1 && <img src={m.logo1} alt={m.team1} style={{ width: '24px', height: '24px', objectFit: 'contain' }} />}
                              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.team1}</span>
                            </div>
                            <div style={{ padding: '4px 10px', borderRadius: '6px', background: 'var(--bg-tertiary)', fontSize: '13px', fontWeight: 900, color: 'var(--text-primary)', flexShrink: 0 }}>
                              {m.score1 !== null && m.score2 !== null && m.status !== 'upcoming' ? `${m.score1} - ${m.score2}` : 'VS'}
                            </div>
                            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', minWidth: 0 }}>
                              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'right' }}>{m.team2}</span>
                              {m.logo2 && <img src={m.logo2} alt={m.team2} style={{ width: '24px', height: '24px', objectFit: 'contain' }} />}
                            </div>
                          </div>
                        )}

                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {m.venue ? `${m.venue} • ` : ''}
                          {m.date ? new Date(m.date).toLocaleString() : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {visibleMatches < filteredMatches.length && (
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                    <button
                      type="button"
                      onClick={() => setVisibleMatches((v) => v + 12)}
                      style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Load More Matches ({filteredMatches.length - visibleMatches} remaining)
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* Sports Highlights Videos */}
            {videos.length > 0 && (
              <section style={{ marginBottom: 'var(--space-10)' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Sports Highlights &amp; Clips
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '16px' }}>
                  {videos.slice(0, 8).map((v: any, idx: number) => (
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
              </section>
            )}

            {/* Global Sports News */}
            {combinedNews.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Latest Global Sports News
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {combinedNews.map((n: any, idx: number) => (
                    <Link
                      key={`${n.slug}-${idx}`}
                      to={`/articles/${n.slug}`}
                      style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                    >
                      {n.imageUrl && (
                        <div style={{ aspectRatio: '16/9', background: '#111' }}>
                          <img src={n.imageUrl} alt={n.title} loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {n.sourceName || 'Sports'}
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
                      {loadingMoreNews ? 'Loading...' : 'Load More Sports News'}
                    </button>
                  </div>
                )}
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
