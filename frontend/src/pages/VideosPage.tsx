import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { api } from '@/lib/api';
import { LoadingSpinner, ErrorState, Button } from '@/components';
import { VideoModal } from '@/components/home/VideoModal';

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

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.getVideos({ page: 1, limit: 20 });
        if (mounted) {
          setVideos(res.data || []);
          setHasMore(!!(res.meta?.hasMore));
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Failed to load videos');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, []);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await api.getVideos({ page: nextPage, limit: 20 });
      const newVideos = res.data || [];
      if (newVideos.length > 0) {
        setVideos((prev) => [...prev, ...newVideos]);
        setPage(nextPage);
        setHasMore(!!(res.meta?.hasMore));
      }
    } catch {
      // Ignore load more errors
    } finally {
      setLoadingMore(false);
    }
  };

  const openVideo = (videoId: string, title: string) => {
    setActiveVideo({ videoId, title });
    setModalOpen(true);
  };

  if (loading) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading videos..." />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <ErrorState title="Error loading videos" description={error} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="videos-page">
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
            Videos
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            Latest game trailers, gameplay, reviews, and editorial video content.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: 'var(--space-6)' }}>
          {['All', 'Trailers', 'Gameplay', 'Reviews', 'Esports'].map((cat) => (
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

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-6)' }}>
          {videos
            .filter((v) => {
              if (categoryFilter === 'All') return true;
              const hay = `${v.title || ''} ${v.category?.name || ''}`.toLowerCase();
              return hay.includes(categoryFilter.toLowerCase().replace(/s$/, ''));
            })
            .map((video) => (
            <article
              key={video.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                transition: 'all var(--transition-base)',
                cursor: 'pointer',
              }}
              onClick={() => {
                if (video.videoId) openVideo(video.videoId, video.title);
              }}
            >
              <div
                style={{ position: 'relative', width: '100%', height: '180px', overflow: 'hidden' }}
              >
                {video.posterImageUrl ? (
                  <img
                    src={video.posterImageUrl}
                    alt={video.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                  />
                ) : (
                  <div
                    className="image-placeholder"
                    style={{ height: '100%', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}
                  >
                    Video
                  </div>
                )}
                <div style={{ position: 'absolute', bottom: 'var(--space-2)', right: 'var(--space-2)', backgroundColor: 'rgba(10,10,15,0.85)', color: '#ffffff', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-bold)', padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-primary)' }}>
                  PLAY
                </div>
              </div>
              <div style={{ padding: 'var(--space-4)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div
                  style={{
                    fontSize: 'var(--text-lg)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    marginBottom: 'var(--space-2)',
                    lineHeight: 'var(--text-lg-line-height)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {video.title}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>
                  {video.category?.name || 'Gaming'}
                </div>
                <p
                  style={{
                    fontSize: 'var(--text-sm)',
                    color: 'var(--text-secondary)',
                    lineHeight: 'var(--text-sm-line-height)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    margin: 0,
                  }}
                >
                  {video.description || ''}
                </p>
              </div>
            </article>
          ))}
          {videos.length === 0 && (
            <div style={{ gridColumn: '1 / -1', color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-8)', textAlign: 'center' }}>
              No videos available.
            </div>
          )}
        </div>

        {/* Load More Button */}
        {hasMore && (
          <div style={{ marginTop: 'var(--space-10)', textAlign: 'center' }}>
            <Button
              onClick={loadMore}
              disabled={loadingMore}
              style={{ width: 'auto' }}
            >
              {loadingMore ? 'Loading more…' : 'Load More'}
            </Button>
          </div>
        )}
      </section>

      <VideoModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setActiveVideo(null); }}
        videoId={activeVideo?.videoId || ''}
        title={activeVideo?.title || ''}
      />
    </AppShell>
  );
}
