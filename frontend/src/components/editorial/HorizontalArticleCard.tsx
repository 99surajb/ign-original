import { Link } from 'react-router-dom';

interface HorizontalArticleCardProps {
  title: string;
  excerpt: string;
  category: string;
  categoryColor?: string;
  author: string;
  publishedAt: string;
  readingTimeMin?: number;
  imageUrl?: string;
  slug: string;
}

export function HorizontalArticleCard({
  title,
  excerpt,
  category,
  categoryColor,
  author,
  publishedAt,
  readingTimeMin,
  imageUrl,
  slug,
}: HorizontalArticleCardProps) {
  return (
    <article
      className="horizontal-article-card"
      style={{
        display: 'flex',
        gap: 'var(--space-4)',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-xl)',
        overflow: 'hidden',
        alignItems: 'center',
      }}
    >
      <div
        className="horizontal-image"
        style={{
          width: '200px',
          height: '140px',
          flexShrink: 0,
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
            Image
          </div>
        )}
      </div>

      <div style={{ padding: 'var(--space-4)', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {category && (
          <span
            style={{
              display: 'inline-block',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-semibold)',
              color: categoryColor || 'var(--color-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: 'var(--space-2)',
            }}
          >
            {category}
          </span>
        )}
        <Link
          to={`/article/${slug}`}
          style={{
            color: 'var(--text-primary)',
            textDecoration: 'none',
            marginBottom: 'var(--space-2)',
            fontSize: 'var(--text-lg)',
            fontWeight: 'var(--font-weight-semibold)',
            lineHeight: 'var(--text-lg-line-height)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {title}
        </Link>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-4)',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-muted)',
          }}
        >
          <span>{author}</span>
          <span>{publishedAt}</span>
          {readingTimeMin && <span>{readingTimeMin} min read</span>}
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

HorizontalArticleCard.displayName = 'HorizontalArticleCard';
