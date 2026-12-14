import { Link } from 'react-router-dom';

interface TrendingArticleCardProps {
  rank: number;
  title: string;
  category: string;
  imageUrl?: string;
  slug: string;
}

export function TrendingArticleCard({
  rank,
  title,
  category,
  imageUrl,
  slug,
}: TrendingArticleCardProps) {
  return (
    <article
      className="trending-article-card"
      style={{
        display: 'flex',
        gap: 'var(--space-4)',
        alignItems: 'center',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        padding: 'var(--space-4)',
        transition: 'all var(--transition-base)',
      }}
    >
      <div
        className="trending-rank"
        style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-weight-extrabold)',
          color: 'var(--text-muted)',
          width: '2.5rem',
          flexShrink: 0,
        }}
      >
        #{rank}
      </div>
      <div
        className="trending-image"
        style={{
          width: '80px',
          height: '60px',
          flexShrink: 0,
          overflow: 'hidden',
          borderRadius: 'var(--radius-md)',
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
            Img
          </div>
        )}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        <span
          style={{
            fontSize: 'var(--text-xs)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--color-primary)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {category}
        </span>
        <Link
          to={`/article/${slug}`}
          style={{
            color: 'var(--text-primary)',
            textDecoration: 'none',
            fontSize: 'var(--text-base)',
            fontWeight: 'var(--font-weight-semibold)',
            lineHeight: 'var(--text-base-line-height)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {title}
        </Link>
      </div>
    </article>
  );
}

TrendingArticleCard.displayName = 'TrendingArticleCard';
