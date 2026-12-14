import { Link } from 'react-router-dom';
import { ScoreHexagon } from '@/components/ui/ScoreHexagon';
import type { NormalizedGame } from '@/lib/types';

const FALLBACK_IMAGE = '/scraped-images/img_01.jpg';

interface TopStoriesHeroProps {
  featured: any | null;
  secondary: NormalizedGame[];
}

export function TopStoriesHero({ featured, secondary }: TopStoriesHeroProps) {
  return (
    <section className="top-stories-hero" style={{ marginBottom: 'var(--space-10)' }}>
      {/* Hero Grid: grid-cols-1 lg:grid-cols-12 gap-4 */}
      <article
        className="hero-lead hero-grid"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-primary)',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
          marginBottom: 'var(--space-8)',
          minHeight: '400px',
        }}
      >
        {/* Main feature card - lg:col-span-7 */}
        <div
          className="hero-main"
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {featured?.imageUrl ? (
            <img
              src={featured.imageUrl}
              alt={featured.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              loading="eager"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
              }}
            />
          ) : (
            <img
              src={FALLBACK_IMAGE}
              alt={featured?.title || 'Featured'}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              loading="eager"
              referrerPolicy="no-referrer"
            />
          )}
          {/* Bottom dark gradient overlay */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '45%',
              background: 'linear-gradient(to top, rgba(10, 10, 15, 0.95), rgba(10, 10, 15, 0.45) 40%, transparent)',
              display: 'flex',
              alignItems: 'flex-end',
              padding: 'var(--space-5)',
            }}
          >
            <div style={{ maxWidth: '90%' }}>
              {featured?.category && (
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: '#BF1313',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    marginBottom: 'var(--space-1)',
                    backgroundColor: 'rgba(10, 10, 15, 0.7)',
                    padding: 'var(--space-0.5) var(--space-2)',
                    borderRadius: 'var(--radius-full)',
                    backdropFilter: 'blur(4px)',
                    border: '1px solid rgba(191, 19, 19, 0.3)',
                  }}
                >
                  {featured.category}
                </span>
              )}
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'var(--text-3xl)',
                  fontWeight: 'var(--font-weight-extrabold)',
                  color: '#ffffff',
                  lineHeight: '1.15',
                  letterSpacing: '-0.02em',
                  margin: 0,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {featured?.title || 'Featured Story'}
              </h1>
            </div>
          </div>
        </div>

        {/* 3 stacked story cards on right - lg:col-span-5 */}
        <div
          className="hero-secondary"
          style={{
            display: 'grid',
            gridTemplateRows: 'repeat(3, 1fr)',
            gap: 'var(--space-4)',
          }}
        >
          {Array.isArray(secondary) && secondary.slice(0, 3).map((game, index) => (
            <article
              key={`secondary-game-${game.slug || index}`}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-xl)',
                overflow: 'hidden',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '112px',
                  overflow: 'hidden',
                  backgroundColor: 'var(--bg-tertiary)',
                }}
              >
                {game.coverImageUrl ? (
                  <img
                    src={game.coverImageUrl}
                    alt={game.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
                    }}
                  />
                ) : (
                  <img
                    src={FALLBACK_IMAGE}
                    alt={game.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                )}
                {game.rating && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 'var(--space-2)',
                      right: 'var(--space-2)',
                      zIndex: 10,
                    }}
                  >
                    <ScoreHexagon score={Math.round(game.rating)} size="sm" />
                  </div>
                )}
              </div>
              <div style={{ padding: 'var(--space-2) var(--space-3)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                {game.genres?.slice(0, 1) && (
                  <span
                    style={{
                      fontSize: 'var(--text-xs)',
                      fontWeight: 'var(--font-weight-semibold)',
                      color: 'var(--color-primary)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      marginBottom: 'var(--space-0.5)',
                      display: 'block',
                    }}
                  >
                    {game.genres[0]}
                  </span>
                )}
                <Link
                  to={`/games/${game.slug}`}
                  style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    marginBottom: 'var(--space-0.5)',
                    lineHeight: 'var(--text-sm-line-height)',
                    display: '-webkit-box',
                    WebkitLineClamp: 1,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {game.title}
                </Link>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', display: 'flex', gap: 'var(--space-2)' }}>
                  {game.platforms?.slice(0, 2).join(' • ') || 'Multiplatform'}
                </div>
              </div>
            </article>
          ))}
        </div>
      </article>
    </section>
  );
}

TopStoriesHero.displayName = 'TopStoriesHero';
