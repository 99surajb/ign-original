import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

const REGIONS = [
  { label: 'India', value: 'IN' },
  { label: 'Global', value: 'GLOBAL' },
  { label: 'US', value: 'US' },
  { label: 'UK', value: 'GB' },
];

export default function GamingPage() {
  const [region, setRegion] = useState('IN');
  const [news, setNews] = useState<any[]>([]);
  const [trailers, setTrailers] = useState<any[]>([]);
  const [streams, setStreams] = useState<any[]>([]);
  const [esports, setEsports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);

  const loadGamingNews = async (targetPage: number, append: boolean, rgn = region) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const res = await fetch(`/api/v1/discover?category=gaming&region=${rgn}&limit=12&page=${targetPage}`).then((r) => r.json());
      const items = Array.isArray(res?.items) ? res.items : [];
      setNews((prev) => (append ? [...prev, ...items] : items));
      setPage(targetPage);
      setHasMore(Boolean(res?.hasMore));
    } catch {
      if (!append) setNews([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadGamingNews(1, false, region);
  }, [region]);

  useEffect(() => {
    Promise.allSettled([
      fetch('/api/v1/feeds/videos?category=trailers&page=1').then((r) => r.json()),
      fetch('/api/v1/feeds/videos?category=gameplay&page=1').then((r) => r.json()),
      fetch('/api/v1/esports').then((r) => r.json()),
    ]).then(([tRes, gRes, eRes]) => {
      if (tRes.status === 'fulfilled') setTrailers((tRes.value?.data || []).slice(0, 6));
      if (gRes.status === 'fulfilled') setStreams((gRes.value?.data || []).slice(0, 6));
      if (eRes.status === 'fulfilled') setEsports((eRes.value?.data || []).slice(0, 6));
    });
  }, []);

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
              TORN RING GAMING
            </h1>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              Gaming industry news, trailers, top streamers &amp; live gaming broadcasts
            </p>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Region:</span>
            {REGIONS.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRegion(r.value)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-primary)',
                  background: region === r.value ? 'var(--color-primary)' : 'var(--bg-surface)',
                  color: region === r.value ? '#fff' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Gaming Streams & Trailers */}
        {(trailers.length > 0 || streams.length > 0) && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Trailers &amp; Top Gaming Streams
              </h2>
              <Link to="/games" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-primary)', textDecoration: 'none' }}>
                Open Games Storefront →
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
              {[...trailers.slice(0, 3), ...streams.slice(0, 3)].map((v: any, idx: number) => (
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
                  <div style={{ padding: '10px', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {v.title}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Live Pro Matches */}
        {esports.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-3)' }}>
              Live Pro Gaming &amp; Streamers
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
              {esports.map((m: any) => (
                <Link
                  key={m.id}
                  to={`/esports/${m.slug}`}
                  style={{ textDecoration: 'none', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)' }}
                >
                  <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    {m.game} • {m.status === 'running' ? '● LIVE' : 'UPCOMING'}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {m.team1} vs {m.team2}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Gaming Industry News */}
        <section>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
            Gaming Industry News ({region})
          </h2>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-12)' }}>
              <LoadingSpinner size="lg" label="Loading gaming news..." />
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
                {news.map((n: any, idx: number) => (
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
                        {n.sourceName || 'Gaming'}
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                        {n.title}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              {hasMore && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                  <button
                    type="button"
                    onClick={() => loadGamingNews(page + 1, true)}
                    disabled={loadingMore}
                    style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {loadingMore ? 'Loading...' : 'Load More Gaming News'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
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
