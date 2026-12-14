import { Link } from 'react-router-dom';

interface GameCardProps {
  title: string;
  excerpt: string;
  platform: string;
  releaseDate: string;
  imageUrl?: string;
  slug: string;
}

export function GameCard({
  title,
  excerpt,
  platform,
  releaseDate,
  imageUrl,
  slug,
}: GameCardProps) {
  return (
    <article
      className="game-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-xl)',
        overflow: 'hidden',
        height: '100%',
      }}
    >
      <div
        className="game-image"
        style={{
          position: 'relative',
          width: '100%',
          height: '220px',
          overflow: 'hidden',
        }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }}
            loading="lazy"
          />
        ) : (
          <div className="image-placeholder" style={{ height: '100%', fontSize: 'var(--text-xs)' }}>
            Game Art
          </div>
        )}
      </div>

      <div style={{ padding: 'var(--space-4)', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Link
          to={`/game/${slug}`}
          style={{
            color: 'var(--text-primary)',
            textDecoration: 'none',
            marginBottom: 'var(--space-2)',
            fontSize: 'var(--text-lg)',
            fontWeight: 'var(--font-weight-bold)',
            lineHeight: 'var(--text-lg-line-height)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {title}
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>
          <span>{platform}</span>
          <span>•</span>
          <span>{releaseDate}</span>
        </div>
        <p
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--text-secondary)',
            lineHeight: 'var(--text-sm-line-height)',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {excerpt}
        </p>
      </div>
    </article>
  );
}

GameCard.displayName = 'GameCard';
