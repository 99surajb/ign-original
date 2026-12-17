import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner, ErrorState, Button } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

const VIDEO_CATEGORIES = [
  'All',
  'Trailers',
  'Gameplay',
  'Reviews',
  'Esports',
  'Tech',
  'AI',
  'Research',
  'Business',
  'Comics',
  'Movies',
  'Anime',
  'Sports',
];

export default function VideosPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<{ videoId: string; title: string } | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('All');

  const fetchVideos = async (targetPage: number, append: boolean, cat = categoryFilter) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const res = await fetch(`/api/v1/feeds/videos?category=${encodeURIComponent(cat.toLowerCase())}&page=${targetPage}`);
      const json = await res.json();
      const list = Array.isArray(json?.data) ? json.data : [];
      setVideos((prev) => (append ? [...prev, ...list] : list));
      setPage(targetPage);
      setHasMore(Boolean(json?.meta?.hasMore));
      setError(null);
    } catch (err: any) {
      if (!append) setError(err?.message || 'Failed to load videos');
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void fetchVideos(1, false, categoryFilter);
  }, [categoryFilter]);

  const openVideo = (videoId: string, title: string) => {
    setActiveVideo({ videoId, title });
    setModalOpen(true);
  };

  return (
    <AppShell>
      <section className="videos-page" style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-3xl)',
              fontWeight: 'var(--font-weight-extrabold)',
              color: 'var(--text-primary)',
              letterSpacing: '-0.02em',
              textTransform: 'uppercase',
              marginBottom: 'var(--space-1)',
            }}
          >
            TORN RING VIDEOS
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            Trailers, critic reviews, esports highlights, tech, AI, research &amp; sports on YouTube.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
          {VIDEO_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--border-primary)',
                background: categoryFilter === cat ? 'var(--color-primary)' : 'var(--bg-surface)',
                color: categoryFilter === cat ? '#fff' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label={`Loading ${categoryFilter} videos...`} />
          </div>
        ) : error ? (
          <ErrorState title="Error loading videos" description={error} />
        ) : videos.length === 0 ? (
          <div style={{ padding: 'var(--space-10)', textAlign: 'center', color: 'var(--text-muted)' }}>
            No videos found for {categoryFilter}. Try another category.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-6)' }}>
            {videos.map((video, idx) => (
              <article
                key={`${video.videoId || video.id}-${idx}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: 'var(--radius-xl)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                }}
                onClick={() => {
                  if (video.videoId) openVideo(video.videoId, video.title);
                }}
              >
                <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', overflow: 'hidden', background: '#111' }}>
                  {video.posterImageUrl && (
                    <img
                      src={video.posterImageUrl}
                      alt={video.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                    />
                  )}
                  <div style={{ position: 'absolute', bottom: '8px', right: '8px', backgroundColor: 'rgba(10,10,15,0.88)', color: '#ffffff', fontSize: '11px', fontWeight: 800, padding: '4px 9px', borderRadius: '6px', border: '1px solid var(--border-primary)' }}>
                    ▶ PLAY
                  </div>
                </div>
                <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                    {video.category?.name || categoryFilter}
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {video.title}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {hasMore && !loading && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-8)' }}>
            <Button variant="secondary" size="base" onClick={() => fetchVideos(page + 1, true)} disabled={loadingMore}>
              {loadingMore ? 'Loading more…' : 'Load More Videos'}
            </Button>
          </div>
        )}
      </section>

      {modalOpen && activeVideo && (
        <VideoModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          videoId={activeVideo.videoId}
          title={activeVideo.title}
        />
      )}
    </AppShell>
  );
}
