import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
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
  type: 'anime' | 'movie' | 'tv' | 'esports' | 'game';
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
    if (path.includes('/games/')) return 'game';
    if (path.includes('/anime/')) return 'anime';
    if (path.includes('/movies/')) return 'movie';
    if (path.includes('/tv/')) return 'tv';
    if (path.includes('/esports/')) return 'esports';
    return 'anime';
  })();

  const API_ENDPOINTS: Record<string, string> = {
    game: `/api/v1/games/${slug}`,
    anime: `/api/v1/anime/${slug}`,
    movie: `/api/v1/movies/detail/${slug}`,
    tv: `/api/v1/tv/detail/${slug}`,
    esports: `/api/v1/esports/${slug}`,
  };

  const [relatedNews, setRelatedNews] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [aiBrief, setAiBrief] = useState<string[]>([]);
  const [aiBriefLoading, setAiBriefLoading] = useState(false);
  const [activeVideoKey, setActiveVideoKey] = useState<string | null>(null);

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
          const d = data.data;
          const normalized: MediaDetail = {
            ...d,
            category: d.category || (pathType === 'tv' ? 'TV' : pathType === 'movie' ? 'Movies' : pathType === 'game' ? 'Games' : pathType),
            excerpt: d.excerpt || d.overview || d.description || '',
            body: d.body || d.overview || d.description || '',
            imageUrl: d.imageUrl || d.posterUrl || d.coverImageUrl,
            backdropImageUrl: d.backdropImageUrl || d.backdropUrl || d.coverImageUrl,
            publishedAt: d.publishedAt || d.releaseDate,
            score: d.score ?? (d.rating ? Math.round(d.rating * 10) : d.metacriticScore ?? null),
            director: d.director || (Array.isArray(d.directors) ? d.directors.join(', ') : null),
            type: d.type || pathType,
            author: d.author || { displayName: 'TORN RING' },
            sourceName: d.sourceName || (pathType === 'game' ? 'RAWG' : 'TMDB'),
          };
          setMedia(normalized);
          setError(null);
          if (normalized.title) {
            const newsQuery = pathType === 'anime' ? `${normalized.title} anime` : normalized.title;
            fetch(`/api/v1/discover?search=${encodeURIComponent(newsQuery)}&limit=4`)
              .then((r) => r.json())
              .then((j) => setRelatedNews(Array.isArray(j?.items) ? j.items : []))
              .catch(() => {});

            if (pathType === 'game') {
              fetch(`/api/v1/deals?search=${encodeURIComponent(normalized.title)}&pageSize=4`)
                .then((r) => r.json())
                .then((j) => setDeals(Array.isArray(j?.data) ? j.data : []))
                .catch(() => {});
            }

            if (pathType === 'game' || pathType === 'anime') {
              setAiBriefLoading(true);
              fetch('/api/v1/ai/summarize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  title: `${normalized.title} (${pathType})`,
                  content: normalized.body || normalized.excerpt || normalized.title,
                  sourceName: normalized.sourceName || 'TORN RING',
                }),
              })
                .then((r) => r.json())
                .then((j) => setAiBrief(Array.isArray(j?.keyPoints) ? j.keyPoints : []))
                .catch(() => {})
                .finally(() => setAiBriefLoading(false));
            }
          }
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
                {(media.category || pathType).toUpperCase()}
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
            {(media as any).omdb && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                {(media as any).omdb.imdbRating && (
                  <span style={{ padding: '3px 10px', borderRadius: '999px', background: 'rgba(245, 197, 24, 0.16)', border: '1px solid #f5c518', color: '#f5c518', fontSize: '11px', fontWeight: 800 }}>
                    IMDb {(media as any).omdb.imdbRating}/10
                  </span>
                )}
                {(media as any).omdb.rottenTomatoes && (
                  <span style={{ padding: '3px 10px', borderRadius: '999px', background: 'rgba(239, 68, 68, 0.16)', border: '1px solid #ef4444', color: '#fca5a5', fontSize: '11px', fontWeight: 800 }}>
                    🍅 {(media as any).omdb.rottenTomatoes}
                  </span>
                )}
                {(media as any).omdb.metacritic && (
                  <span style={{ padding: '3px 10px', borderRadius: '999px', background: 'rgba(34, 197, 94, 0.16)', border: '1px solid #22c55e', color: '#86efac', fontSize: '11px', fontWeight: 800 }}>
                    Metacritic {(media as any).omdb.metacritic}
                  </span>
                )}
              </div>
            )}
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
                {(isMovie || isTv) && typeof media.cast === 'string' && media.cast && (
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

          {/* Top Cast (Full Grid, Clickable Actor Portraits → /person/:id) */}
          {Array.isArray((media as any).cast) && (media as any).cast.length > 0 && (
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                Top Cast ({(media as any).cast.length})
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '16px' }}>
                {(media as any).cast.map((actor: any) => (
                  <Link
                    key={actor.id}
                    to={`/person/${actor.id}`}
                    style={{ width: '120px', flex: '0 0 120px', textDecoration: 'none', textAlign: 'center' }}
                  >
                    <div style={{ width: '110px', height: '110px', margin: '0 auto 8px', borderRadius: '50%', overflow: 'hidden', border: '2px solid var(--border-primary)', background: '#1a1d24' }}>
                      {actor.image ? (
                        <img src={actor.image} alt={actor.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '20px', fontWeight: 700 }}>
                          {actor.name?.[0] || '?'}
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.25 }}>{actor.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{actor.character}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Official Videos */}
          {Array.isArray((media as any).videos) && (media as any).videos.length > 0 && (
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                Official Videos
              </h2>
              {activeVideoKey && (
                <div style={{ maxWidth: '640px', aspectRatio: '16/9', borderRadius: '10px', overflow: 'hidden', marginBottom: '16px', border: '1px solid var(--border-primary)' }}>
                  <iframe
                    src={`https://www.youtube.com/embed/${activeVideoKey}?autoplay=1`}
                    title="Official Video"
                    style={{ width: '100%', height: '100%', border: 0 }}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '14px' }}>
                {(media as any).videos.map((v: any) => (
                  <button
                    key={v.id || v.key}
                    type="button"
                    onClick={() => setActiveVideoKey(v.key)}
                    style={{ width: '220px', flex: '0 0 220px', textAlign: 'left', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', padding: 0, cursor: 'pointer' }}
                  >
                    <div style={{ position: 'relative', aspectRatio: '16/9', background: '#000' }}>
                      <img src={`https://img.youtube.com/vi/${v.key}/hqdefault.jpg`} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '26px', background: 'rgba(0,0,0,0.35)' }}>▶</span>
                    </div>
                    <div style={{ padding: '8px', fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{v.name}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Similar & Recommendations */}
          {[
            { label: 'Similar Titles', list: (media as any).similar },
            { label: 'Recommendations', list: (media as any).recommendations },
          ].map(
            (sec) =>
              Array.isArray(sec.list) &&
              sec.list.length > 0 && (
                <section key={sec.label} style={{ marginBottom: 'var(--space-8)' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                    {sec.label}
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '14px' }}>
                    {sec.list.map((item: any) => (
                      <Link
                        key={item.id}
                        to={`/${item.mediaType === 'tv' ? 'tv' : 'movies'}/${item.slug}`}
                        style={{ width: '145px', flex: '0 0 145px', textDecoration: 'none' }}
                      >
                        <div style={{ aspectRatio: '2/3', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-primary)', background: '#111', marginBottom: '6px' }}>
                          {item.posterUrl && <img src={item.posterUrl} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                      </Link>
                    ))}
                  </div>
                </section>
              )
          )}

          {/* Related Articles & Latest News */}
          {relatedNews.length > 0 && (
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                Related Articles &amp; Latest News
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
                {relatedNews.map((n: any, idx: number) => (
                  <Link
                    key={n.slug || idx}
                    to={`/articles/${n.slug}`}
                    style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', textDecoration: 'none' }}
                  >
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>{n.sourceName || 'News'}</div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>{n.title}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* AI Summary for Games & Anime */}
          {(pathType === 'game' || pathType === 'anime') && (aiBriefLoading || aiBrief.length > 0) && (
            <section style={{ marginBottom: 'var(--space-8)', padding: '18px', borderRadius: '14px', border: '1px solid rgba(229,9,20,0.4)', background: 'linear-gradient(135deg, rgba(229,9,20,0.1) 0%, var(--bg-surface) 100%)' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#ff5a5a', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                ✦ TORN RING AI Summary &amp; Highlights
              </div>
              {aiBriefLoading ? (
                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Generating AI summary...</div>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', color: 'var(--text-primary)', fontSize: '13px', lineHeight: 1.55 }}>
                  {aiBrief.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Store Links (Steam, Xbox, PlayStation, Epic, GOG) */}
          {Array.isArray((media as any).stores) && (media as any).stores.length > 0 && (
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                Where to Buy &amp; Official Stores
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {(media as any).stores.map((s: any, idx: number) => (
                  <a
                    key={idx}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ padding: '10px 18px', borderRadius: '999px', background: 'var(--color-primary)', color: '#fff', fontSize: '13px', fontWeight: 700, textDecoration: 'none' }}
                  >
                    {s.name} ↗
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Screenshots */}
          {Array.isArray((media as any).screenshots) && (media as any).screenshots.length > 0 && (
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                Screenshots
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
                {(media as any).screenshots.map((src: string, idx: number) => (
                  <div key={idx} style={{ aspectRatio: '16/9', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-primary)', background: '#111' }}>
                    <img src={src} alt={`${media.title} screenshot ${idx + 1}`} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* PC Store Deals (CheapShark for games) */}
          {deals.length > 0 && (
            <section style={{ marginBottom: 'var(--space-8)' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-extrabold)', color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 'var(--space-4)' }}>
                Best Current PC Store Deals
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                {deals.map((deal: any, idx: number) => (
                  <a
                    key={deal.id || idx}
                    href={deal.dealUrl || `https://www.cheapshark.com/redirect?dealID=${deal.dealID}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: 'none', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{deal.title}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Was ${deal.normalPrice}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '15px', fontWeight: 900, color: '#22c55e' }}>${deal.salePrice}</div>
                      {Number(deal.savings) > 0 && (
                        <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-primary)' }}>-{Math.round(Number(deal.savings))}%</div>
                      )}
                    </div>
                  </a>
                ))}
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
