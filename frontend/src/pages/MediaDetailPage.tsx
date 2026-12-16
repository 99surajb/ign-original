import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner, EmptyState, ErrorState } from '@/components';

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match =
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/.exec(url);
  return match ? `https://www.youtube.com/embed/${match[1]}?autoplay=1&mute=1&rel=0` : null;
}

interface MediaDetail {
  id: string | number;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  imageUrl?: string;
  backdropImageUrl?: string;
  publishedAt?: string;
  author: { displayName: string };
  sourceName: string;
  sourceUrl?: string;
  type: 'anime' | 'movie' | 'tv' | 'esports';
  score: number | null;
  genres?: string[];
  studios?: string[];
  episodes?: number | null;
  status?: string;
  trailerUrl?: string;
  runtime?: string | null;
  director?: string | null;
  cast?: string | null;
  seasons?: number | null;
  league?: string;
  team1?: string;
  team2?: string;
  startTime?: string;
  related: any[];
}

export default function MediaDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [media, setMedia] = useState<MediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Determine which API endpoint to call based on the route
  // We detect the type from the URL path
  const pathType = (() => {
    const path = window.location.pathname;
    if (path.includes('/anime/')) return 'anime';
    if (path.includes('/movies/')) return 'movie';
    if (path.includes('/tv/')) return 'tv';
    if (path.includes('/esports/')) return 'esports';
    return 'anime';
  })();

  const API_ENDPOINTS: Record<string, string> = {
    anime: `/api/v1/anime/${slug}`,
    movie: `/api/v1/movies/${slug}`,
    tv: `/api/v1/tv/${slug}`,
    esports: `/api/v1/esports/${slug}`,
  };

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    async function loadMedia() {
      try {
        setLoading(true);
        const res = await fetch(API_ENDPOINTS[pathType]);
        if (!res.ok) {
          if (res.status === 404) {
            setError('Media not found');
          } else {
            setError('Failed to load media details');
          }
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (mounted && data.data) {
          setMedia(data.data);
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Failed to load media details');
          setMedia(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadMedia();
    return () => {
      mounted = false;
    };
  }, [slug, pathType]);

  if (loading) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading media details..." />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <ErrorState title="Media Not Found" description={error} />
      </AppShell>
    );
  }

  if (!media) {
    return (
      <AppShell>
        <EmptyState title="No media" description="No media details available" />
      </AppShell>
    );
  }

  const isEsports = media.type === 'esports';
  const isAnime = media.type === 'anime';
  const isMovie = media.type === 'movie';
  const isTv = media.type === 'tv';

  const scoreText = media.score ? (media.score > 10 ? `${media.score} / 100` : `${media.score} / 10`) : 'TBA';

  return (
    <AppShell>
      <main style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
        {/* Back button + header */}
        <div style={{ padding: 'var(--space-6) var(--space-8)', marginBottom: 'var(--space-6)' }}>
          <button
            onClick={() => navigate(-1)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: 'var(--text-sm)',
              fontWeight: 'var(--font-weight-medium)',
            }}
          >
            <span>←</span> Back
          </button>
        </div>

        {/* Hero banner */}
        <section
          style={{
            position: 'relative',
            width: '100%',
            height: 0,
            paddingBottom: '45%',
            overflow: 'hidden',
            backgroundColor: 'var(--bg-tertiary)',
            borderRadius: 'var(--radius-xl)',
          }}
        >
          {media.backdropImageUrl || media.imageUrl ? (
            <img
              src={media.backdropImageUrl || media.imageUrl}
              alt={media.title}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
              loading="eager"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <div style={{ width: '100%', height: '100%', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No artwork available
            </div>
          )}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: 'linear-gradient(to top, rgba(10,10,15,0.95), transparent)',
              padding: 'var(--space-8)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
              <span
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  backgroundColor: 'rgba(239,68,68,0.15)',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                {media.category.toUpperCase()}
              </span>
              {media.score && (
                <span
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: '#ffffff',
                    backgroundColor: 'rgba(191,19,19,0.9)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  {scoreText}
                </span>
              )}
            </div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-4xl)',
                fontWeight: 'var(--font-weight-extrabold)',
                color: '#ffffff',
                letterSpacing: '-0.02em',
                margin: 0,
                lineHeight: '1.1',
              }}
            >
              {media.title}
            </h1>
            <div style={{ marginTop: 'var(--space-2)', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
              {media.author.displayName} • {media.publishedAt ? new Date(media.publishedAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : ''}
              {media.sourceName && <span> • {media.sourceName}</span>}
            </div>
          </div>
        </section>

        <div style={{ padding: '0 var(--space-8)' }}>
          {/* Meta info grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-8)' }}>
            {isEsports && (
              <>
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>League</div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.league}</div>
                </div>
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Teams</div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-bold)' }}>
                    {media.team1} vs {media.team2}
                  </div>
                </div>
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Status</div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.status}</div>
                </div>
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Start Time</div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.startTime ? new Date(media.startTime).toLocaleString() : 'TBA'}</div>
                </div>
              </>
            )}
            {!isEsports && (
              <>
                {media.genres && media.genres.length > 0 && (
                  <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Genres</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.genres.join(', ')}</div>
                  </div>
                )}
                {isAnime && media.studios && media.studios.length > 0 && (
                  <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Studios</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.studios.join(', ')}</div>
                  </div>
                )}
                {isAnime && media.episodes && (
                  <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Episodes</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.episodes}</div>
                  </div>
                )}
                {isTv && media.seasons && (
                  <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Seasons</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.seasons}</div>
                  </div>
                )}
                {(isMovie || isTv) && media.runtime && (
                  <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Runtime</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.runtime}</div>
                  </div>
                )}
                {(isMovie || isTv) && media.director && (
                  <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Director</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.director}</div>
                  </div>
                )}
                {(isMovie || isTv) && media.cast && (
                  <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Cast</div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.cast}</div>
                  </div>
                )}
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>Status</div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>{media.status || 'Released'}</div>
                </div>
              </>
            )}
          </div>

          {/* Auto-playing muted YouTube trailer */}
          {getYouTubeEmbedUrl(media.trailerUrl) && (
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-xl)',
                  fontWeight: 'var(--font-weight-extrabold)',
                  color: 'var(--text-primary)',
                  marginBottom: 'var(--space-3)',
                }}
              >
                Official Trailer
              </h2>
              <div
                style={{
                  maxWidth: '560px',
                  aspectRatio: '16 / 9',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  border: '1px solid var(--border-primary)',
                  backgroundColor: '#000',
                }}
              >
                <iframe
                  src={getYouTubeEmbedUrl(media.trailerUrl)!}
                  title={`${media.title} Trailer`}
                  style={{ width: '100%', height: '100%', border: 0 }}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </section>
          )}

          {/* Synopsis */}
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-2xl)',
                fontWeight: 'var(--font-weight-extrabold)',
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
                marginBottom: 'var(--space-4)',
              }}
            >
              About
            </h2>
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-xl)',
                padding: 'var(--space-6)',
                lineHeight: 'var(--text-base-line-height)',
                color: 'var(--text-secondary)',
                whiteSpace: 'pre-line',
              }}
            >
              {media.body || media.excerpt || 'No description available.'}
            </div>
          </section>

          {/* Source link */}
          {media.sourceUrl && (
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <a
                href={media.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                  backgroundColor: 'var(--color-primary)',
                  color: '#ffffff',
                  textDecoration: 'none',
                  padding: 'var(--space-3) var(--space-6)',
                  borderRadius: 'var(--radius-lg)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 'var(--font-weight-bold)',
                }}
              >
                <span>📖</span>
                Read at {media.sourceName}
              </a>
            </section>
          )}

          {/* Related */}
          {media.related && media.related.length > 0 && (
            <section>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-xl)',
                  fontWeight: 'var(--font-weight-extrabold)',
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em',
                  marginBottom: 'var(--space-4)',
                }}
              >
                Related
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
                {media.related.map((item: any, i: number) => (
                  <article
                    key={`related-${i}`}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-primary)',
                      borderRadius: 'var(--radius-lg)',
                      overflow: 'hidden',
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      if (item.slug) navigate(`/articles/${item.slug}`);
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: 0,
                        paddingBottom: '56.25%',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-tertiary)',
                      }}
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                        />
                      ) : (
                        <div style={{ width: '100%', height: '100%', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>
                          No image
                        </div>
                      )}
                    </div>
                    <div style={{ padding: 'var(--space-3)' }}>
                      <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-0.5)' }}>
                        {item.category || media.category}
                      </div>
                      <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', lineHeight: '1.3', marginBottom: 'var(--space-1)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {item.title}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </AppShell>
  );
}
