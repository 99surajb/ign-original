import { Link } from 'react-router-dom';
import { User } from '@/types';

interface ArticleCardProps {
  title: string;
  excerpt: string;
  category: string;
  categoryColor?: string;
  author: User;
  publishedAt: string;
  readingTimeMin?: number;
  imageUrl?: string;
  slug: string;
  featured?: boolean;
}

export function ArticleCard({
  title,
  excerpt,
  category,
  categoryColor,
  author,
  publishedAt,
  readingTimeMin,
  imageUrl,
  slug,
  featured = false,
}: ArticleCardProps) {
  return (
    <article
      className="article-card"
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
          className="article-image"
          style={{
            position: 'relative',
            width: '100%',
            height: featured ? '240px' : '180px',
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
            className="article-category-badge"
            style={{
              position: 'absolute',
              top: 'var(--space-3)',
              left: 'var(--space-3)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-primary)',
              color: categoryColor || 'var(--text-primary)',
              padding: 'var(--space-1) var(--space-3)',
              borderRadius: 'var(--radius-full)',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-semibold)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            {category}
          </div>
        </div>
      )}

      <div style={{ padding: featured ? 'var(--space-6)' : 'var(--space-4)', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {category && !imageUrl && (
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
            marginBottom: 'var(--space-3)',
            display: '-webkit-box',
            WebkitLineClamp: featured ? 2 : 1,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            fontSize: featured ? 'var(--text-xl)' : 'var(--text-lg)',
            fontWeight: 'var(--font-weight-bold)',
            lineHeight: featured ? 'var(--text-xl-line-height)' : 'var(--text-lg-line-height)',
          }}
        >
          {title}
        </Link>
        <p
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--text-secondary)',
            lineHeight: 'var(--text-sm-line-height)',
            marginBottom: 'var(--space-3)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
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
            justifyContent: 'space-between',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-muted)',
          }}
        >
          <span>{(author?.displayName ?? "TORN RING")}</span>
          <span>{publishedAt}</span>
          {readingTimeMin && <span>{readingTimeMin} min read</span>}
        </div>
      </div>
    </article>
  );
}

ArticleCard.displayName = 'ArticleCard';
