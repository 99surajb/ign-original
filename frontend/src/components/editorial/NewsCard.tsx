import { Link } from 'react-router-dom';

interface NewsCardProps {
  title: string;
  category: string;
  author: string;
  publishedAt: string;
  slug: string;
}

export function NewsCard({
  title,
  category,
  author,
  publishedAt,
  slug,
}: NewsCardProps) {
  return (
    <article
      className="news-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
      }}
    >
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
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-muted)',
        }}
      >
        <span>{author}</span>
        <span>•</span>
        <span>{publishedAt}</span>
      </div>
    </article>
  );
}

NewsCard.displayName = 'NewsCard';
