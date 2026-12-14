import { Link } from 'react-router-dom';

interface FeaturedArticleProps {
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

export function FeaturedArticle({
  title,
  excerpt,
  category,
  categoryColor,
  author,
  publishedAt,
  readingTimeMin,
  imageUrl,
  slug,
}: FeaturedArticleProps) {
  return (
    <article
      className="featured-article"
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: 'var(--space-6)',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-2xl)',
        overflow: 'hidden',
        marginBottom: 'var(--space-8)',
      }}
    >
      <div
        className="featured-image"
        style={{
          position: 'relative',
          width: '100%',
          height: '400px',
          overflow: 'hidden',
        }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }}
            loading="eager"
          />
        ) : (
          <div className="image-placeholder" style={{ height: '100%' }}>
            Featured Image
          </div>
        )}
        <div
          className="featured-kicker"
          style={{
            position: 'absolute',
            top: 'var(--space-4)',
            left: 'var(--space-4)',
            zIndex: 10,
            display: 'inline-block',
            fontSize: 'var(--text-xs)',
            fontWeight: 'var(--font-weight-bold)',
            color: categoryColor || 'var(--color-primary)',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            backgroundColor: 'rgba(10, 10, 15, 0.8)',
            padding: 'var(--space-1) var(--space-3)',
            borderRadius: 'var(--radius-full)',
            backdropFilter: 'blur(4px)',
          }}
        >
          {category}
        </div>
      </div>

      <div style={{ padding: 'var(--space-8)' }}>
        <Link
          to={`/article/${slug}`}
          style={{
            color: 'var(--text-primary)',
            textDecoration: 'none',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            fontSize: 'var(--text-5xl)',
            fontWeight: 'var(--font-weight-extrabold)',
            lineHeight: 'var(--text-5xl-line-height)',
            marginBottom: 'var(--space-4)',
            letterSpacing: '-0.02em',
          }}
        >
          {title}
        </Link>
        <p
          style={{
            fontSize: 'var(--text-lg)',
            color: 'var(--text-secondary)',
            lineHeight: 'var(--text-lg-line-height)',
            marginBottom: 'var(--space-6)',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {excerpt}
        </p>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-4)',
            fontSize: 'var(--text-sm)',
            color: 'var(--text-muted)',
          }}
        >
          <span>{author}</span>
          <span>{publishedAt}</span>
          {readingTimeMin && <span>{readingTimeMin} min read</span>}
        </div>
      </div>
    </article>
  );
}

FeaturedArticle.displayName = 'FeaturedArticle';
