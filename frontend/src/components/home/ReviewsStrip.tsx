import { Link } from 'react-router-dom';
import { ScoreHexagon } from '@/components/ui/ScoreHexagon';
import type { NormalizedGame } from '@/lib/types';

interface ReviewCardProps {
  game: NormalizedGame;
}

export function ReviewCardItem({ game }: ReviewCardProps) {
  const score = game.aggregatedRating ?? game.rating ?? 0;
  return (
    <article
      className="review-strip-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-xl)',
        overflow: 'hidden',
        width: '260px',
        flexShrink: 0,
        transition: 'all var(--transition-base)',
      }}
    >
      <div
        className="review-image"
        style={{ position: 'relative', width: '100%', height: '160px', overflow: 'hidden' }}
      >
        {game.coverImageUrl ? (
          <img
            src={game.coverImageUrl}
            alt={game.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            loading="lazy"
          />
        ) : (
          <div
            className="image-placeholder"
            style={{ height: '100%', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}
          >
            Cover Art
          </div>
        )}
        <ScoreHexagon score={Math.round(score)} size="md" />
        <div
          className="review-verdict"
          style={{
            position: 'absolute',
            bottom: 'var(--space-2)',
            left: 'var(--space-2)',
            zIndex: 10,
            fontSize: 'var(--text-xs)',
            fontWeight: 'var(--font-weight-bold)',
            color: '#ffffff',
            backgroundColor: 'rgba(10, 10, 15, 0.85)',
            padding: 'var(--space-0_5) var(--space-2)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-primary)',
            backdropFilter: 'blur(4px)',
            maxWidth: '120px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {score >= 9 ? 'Masterpiece' : score >= 8 ? 'Great' : score >= 7 ? 'Good' : score >= 6 ? 'Okay' : 'Skip'}
        </div>
      </div>
      <div style={{ padding: 'var(--space-3)', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {game.genres?.slice(0, 2) && (
          <div style={{ display: 'flex', gap: 'var(--space-1)', marginBottom: 'var(--space-1)', flexWrap: 'wrap' }}>
            {game.genres.slice(0, 2).map((genre) => (
              <span
                key={genre}
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: 'var(--color-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  backgroundColor: 'rgba(191, 19, 19, 0.1)',
                  padding: 'var(--space-0) var(--space-1.5)',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid rgba(191, 19, 19, 0.2)',
                }}
              >
                {genre}
              </span>
            ))}
          </div>
        )}
        <Link
          to={`/games/${game.slug}`}
          style={{
            fontSize: 'var(--text-base)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--text-primary)',
            textDecoration: 'none',
            marginBottom: 'var(--space-1)',
            lineHeight: 'var(--text-base-line-height)',
            display: '-webkit-box',
            WebkitLineClamp: 1,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {game.title}
        </Link>
        <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
          {game.platforms?.join(', ') || 'Multiplatform'}
        </div>
        <div style={{ marginTop: 'auto' }}>
          <ScoreHexagon score={Math.round(score)} size="sm" />
          <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Review
          </div>
        </div>
      </div>
    </article>
  );
}

ReviewCardItem.displayName = 'ReviewCardItem';

interface ReviewsStripProps {
  games: NormalizedGame[];
  title?: string;
  subtitle?: string;
}

export function ReviewsStrip({ games, title = 'Reviews', subtitle = 'In-depth analysis and scores' }: ReviewsStripProps) {
  return (
    <section className="reviews-strip" style={{ marginBottom: 'var(--space-10)' }}>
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
        className="reviews-strip-container"
        style={{
          display: 'flex',
          gap: 'var(--space-4)',
          overflowX: 'auto',
          paddingBottom: 'var(--space-2)',
          scrollbarWidth: 'none',
        }}
      >
        {games.map((game, index) => (
          <ReviewCardItem key={`review-${game.slug || index}`} game={game} />
        ))}
        {games.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-4)' }}>
            No reviews available.
          </div>
        )}
      </div>
    </section>
  );
}

ReviewsStrip.displayName = 'ReviewsStrip';
