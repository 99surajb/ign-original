import { useState } from 'react';
import { Link } from 'react-router-dom';
import { VideoModal } from '@/components/home/VideoModal';

const FALLBACK_IMAGE = '/scraped-images/img_01.jpg';

interface TrailersCarouselProps {
  videos: Array<{
    id: string | number;
    title: string;
    durationSec?: number;
    posterImageUrl?: string;
    slug: string;
    description?: string;
  }>;
  title?: string;
  subtitle?: string;
}

export function TrailersCarousel({ videos, title = 'Trailers', subtitle = 'Latest game trailers and gameplay' }: TrailersCarouselProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<{ videoId: string; title: string } | null>(null);

  const formatDuration = (sec?: number) => {
    if (!sec) return '';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const extractYouTubeId = (url?: string) => {
    if (!url) return '';
    const match = url.match(/(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : '';
  };

  return (
    <>
      <section className="trailers-carousel" style={{ marginBottom: 'var(--space-10)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
          <div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-2xl)',
                fontWeight: 'var(--font-weight-extrabold)',
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
                marginBottom: 'var(--space-1)',
                textTransform: 'uppercase',
              }}
            >
              {title}
            </h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>{subtitle}</p>
          </div>
        </div>

        <div
          className="trailers-strip"
          style={{
            display: 'flex',
            gap: 'var(--space-4)',
            overflowX: 'auto',
            paddingBottom: 'var(--space-4)',
            scrollbarWidth: 'none',
          }}
        >
          {videos.map((video) => {
            const duration = formatDuration(video.durationSec);
            const youtubeId = extractYouTubeId(video.posterImageUrl);
            return (
              <div
                key={video.id}
                className="trailer-item"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-2)',
                  width: '200px',
                  flexShrink: 0,
                }}
              >
                <div
                  className="trailer-thumb"
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '112px', // 16:9 for 200px width
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    setSelectedVideo({ videoId: youtubeId || video.id.toString(), title: video.title });
                    setModalOpen(true);
                  }}
                >
                  {video.posterImageUrl ? (
                    <img
                      src={video.posterImageUrl}
                      alt={video.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                      }}
                    />
                  ) : (
                    <img
                      src={FALLBACK_IMAGE}
                      alt={video.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                    />
                  )}
                  <div
                    className="play-overlay"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      backgroundColor: 'rgba(10, 10, 15, 0.6)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: 0,
                      transition: 'opacity var(--transition-fast)',
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        backgroundColor: 'var(--color-primary)',
                        borderRadius: 'var(--radius-full)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <svg
                        width={16}
                        height={16}
                        fill="white"
                        viewBox="0 0 24 24"
                        style={{ marginLeft: '4px' }}
                        dangerouslySetInnerHTML={{ __html: '<path d="M8 5v14l11-7z"/>' }}
                      />
                    </div>
                  </div>
                  {duration && (
                    <div
                      className="trailer-duration"
                      style={{
                        position: 'absolute',
                        bottom: 'var(--space-1)',
                        right: 'var(--space-1)',
                        backgroundColor: 'rgba(10, 10, 15, 0.85)',
                        color: '#ffffff',
                        fontSize: 'var(--text-xs)',
                        fontWeight: 'var(--font-weight-bold)',
                        padding: 'var(--space-0) var(--space-1.5)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-primary)',
                      }}
                    >
                      {duration}
                    </div>
                  )}
                </div>
                <Link
                  to={`/videos/${video.slug}`}
                  style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: 'var(--font-weight-semibold)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    marginBottom: 'var(--space-1)',
                    lineHeight: 'var(--text-sm-line-height)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {video.title}
                </Link>
              </div>
            );
          })}
          {videos.length === 0 && (
            <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-4)' }}>
              No trailers available.
            </div>
          )}
        </div>
      </section>

      <VideoModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelectedVideo(null);
        }}
        videoId={selectedVideo?.videoId || ''}
        title={selectedVideo?.title || ''}
      />
    </>
  );
}

TrailersCarousel.displayName = 'TrailersCarousel';
