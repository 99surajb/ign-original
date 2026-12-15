import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ScoreHexagon } from '@/components/ui/ScoreHexagon';
import { api } from '@/lib/api';
import type { NormalizedGame } from '@/lib/types';
import { LoadingSpinner, EmptyState, ErrorState } from '@/components';

const FALLBACK_IMAGE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYGAAAYkAACHx1G0LAAAAAElFTkSuQmCC';

export default function GameDetailPage() {
  const { slug } = useParams();
  const [game, setGame] = useState<NormalizedGame | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.getGameBySlug(slug || '');
        if (mounted) {
          setGame(res.data);
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Game not found');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading game..." />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <ErrorState title="Game not found" description={error} />
      </AppShell>
    );
  }

  if (!game) {
    return (
      <AppShell>
        <EmptyState title="No game data" description="Unable to load game details." />
      </AppShell>
    );
  }

  const score = game.aggregatedRating ?? game.rating ?? 0;
  const screenshots = game.screenshotImageUrls?.slice(0, 6) || [];
  const heroImage = game.backdropImageUrl || screenshots[0] || game.coverImageUrl || FALLBACK_IMAGE;

  return (
    <AppShell>
      <section className="game-detail" style={{ marginBottom: 'var(--space-10)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 'var(--space-8)', alignItems: 'start' }}>
          <div className="game-detail-main">
            <div
              className="game-cover"
              style={{
                position: 'relative',
                width: '100%',
                height: '400px',
                backgroundColor: 'var(--bg-tertiary)',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                marginBottom: 'var(--space-6)',
              }}
            >
              {heroImage ? (
                <img
                  src={heroImage}
                  alt={game.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                  }}
                />
              ) : (
                <img
                  src={FALLBACK_IMAGE}
                  alt={game.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}
              {score > 0 && (
                <div style={{ position: 'absolute', bottom: 'var(--space-4)', left: 'var(--space-4)', zIndex: 10 }}>
                  <ScoreHexagon score={Math.round(score)} size="lg" />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-4)', marginBottom: 'var(--space-2)' }}>
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-5xl)',
                  fontWeight: 'var(--font-weight-extrabold)',
                  color: 'var(--text-primary)',
                  lineHeight: 'var(--text-5xl-line-height)',
                  letterSpacing: '-0.02em',
                  margin: 0,
                }}
              >
                {game.title}
              </h1>
              {score > 0 && (
                <ScoreHexagon score={Math.round(score)} size="md" />
              )}
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-6)' }}>
              <span>{game.genres?.join(' • ') || '—'}</span>
              <span>•</span>
              <span>{game.platforms?.join(' • ') || 'Multiplatform'}</span>
              {game.releaseDate && (
                <>
                  <span>•</span>
                  <span>{String(game.releaseDate)}</span>
                </>
              )}
            </div>

            <p
              style={{
                fontSize: 'var(--text-lg)',
                color: 'var(--text-secondary)',
                lineHeight: 'var(--text-lg-line-height)',
                marginBottom: 'var(--space-8)',
              }}
            >
              {game.excerpt || 'No summary available.'}
            </p>

            {score > 0 && (
              <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-8)' }}>
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-primary)' }}>
                  Critic Score
                </span>
                <ScoreHexagon score={Math.round(score)} size="md" />
                {game.aggregatedRating && (
                  <>
                    <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-primary)' }}>
                      User Score
                    </span>
                    <ScoreHexagon score={Math.round(game.rating || score)} size="md" />
                  </>
                )}
              </div>
            )}
          </div>

          <aside className="game-detail-sidebar">
            {/* Portrait cover image in sidebar */}
            <div style={{ marginBottom: 'var(--space-6)' }}>
              <div
                style={{
                  width: '100%',
                  aspectRatio: '3/4',
                  backgroundColor: 'var(--bg-tertiary)',
                  borderRadius: 'var(--radius-xl)',
                  overflow: 'hidden',
                  border: '1px solid var(--border-primary)',
                }}
              >
                {game.coverImageUrl ? (
                  <img
                    src={game.coverImageUrl}
                    alt={game.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                    }}
                  />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>
                    No cover art
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginBottom: 'var(--space-6)' }}>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 'var(--font-weight-extrabold)',
                  color: 'var(--color-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  marginBottom: 'var(--space-4)',
                }}
              >
                Screenshots
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--space-3)' }}>
                {screenshots.map((url, i) => (
                  <div
                    key={i}
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '150px',
                      backgroundColor: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-primary)',
                      borderRadius: 'var(--radius-md)',
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={url}
                      alt={`Screenshot ${i + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                      }}
                    />
                  </div>
                ))}
                {screenshots.length === 0 && (
                  <div
                    className="image-placeholder"
                    style={{ gridColumn: '1 / -1', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}
                  >
                    No screenshots available
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 'var(--font-weight-extrabold)',
                  color: 'var(--color-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  marginBottom: 'var(--space-4)',
                }}
              >
                Details
              </h3>
              <dl style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {game.genres && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)' }}>
                    <dt style={{ color: 'var(--text-muted)' }}>Genres</dt>
                    <dd style={{ color: 'var(--text-primary)' }}>{game.genres.join(', ')}</dd>
                  </div>
                )}
                {game.platforms && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)' }}>
                    <dt style={{ color: 'var(--text-muted)' }}>Platforms</dt>
                    <dd style={{ color: 'var(--text-primary)' }}>{game.platforms.join(', ')}</dd>
                  </div>
                )}
                {game.releaseDate && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)' }}>
                    <dt style={{ color: 'var(--text-muted)' }}>Release Date</dt>
                    <dd style={{ color: 'var(--text-primary)' }}>{String(game.releaseDate)}</dd>
                  </div>
                )}
              </dl>
            </div>
          </aside>
        </div>
      </section>
    </AppShell>
  );
}
