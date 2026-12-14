import { Link } from 'react-router-dom';

interface ReviewCardProps {
  title: string;
  excerpt: string;
  score: number;
  platform: string;
  category: string;
  author: string;
  publishedAt: string;
  imageUrl?: string;
  slug: string;
}

export function ReviewCard({
  title,
  excerpt,
  score,
  platform,
  category,
  author,
  publishedAt,
  imageUrl,
  slug,
}: ReviewCardProps) {
  const scoreColor = score >= 8 ? 'var(--text-primary)' : score >= 6 ? 'var(--text-secondary)' : 'var(--text-muted)';

  return (
    <article
      className="review-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-xl)',
        overflow: 'hidden',
        transition: 'all var(--transition-base)',
        height: '100%',
      }}
    >
      {imageUrl && (
        <div
          className="review-image"
          style={{
            position: 'relative',
            width: '100%',
            height: '200px',
            overflow: 'hidden',
          }}
        >
          <img
            src={imageUrl}
            alt={title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }}
            loading="lazy"
          />
          <div
            className="review-score"
            style={{
              position: 'absolute',
              bottom: 'var(--space-3)',
              right: 'var(--space-3)',
              backgroundColor: 'rgba(10, 10, 15, 0.85)',
              border: '1px solid var(--border-primary)',
              color: scoreColor,
              padding: 'var(--space-3)',
              borderRadius: 'var(--radius-lg)',
              fontSize: 'var(--text-2xl)',
              fontWeight: 'var(--font-weight-extrabold)',
              minWidth: '3.5rem',
              textAlign: 'center',
              backdropFilter: 'blur(4px)',
            }}
          >
            {score}
          </div>
        </div>
      )}

      <div style={{ padding: 'var(--space-4)', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {category && (
          <span
            style={{
              display: 'inline-block',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: 'var(--space-2)',
            }}
          >
            {category}
          </span>
        )}
        <Link
          to={`/review/${slug}`}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
          <span>{platform}</span>
          <span>{author}</span>
          <span>{publishedAt}</span>
        </div>
        <p
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--text-secondary)',
            lineHeight: 'var(--text-sm-line-height)',
            marginTop: 'var(--space-2)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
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

ReviewCard.displayName = 'ReviewCard';
