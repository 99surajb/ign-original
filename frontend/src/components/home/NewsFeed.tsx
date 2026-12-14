import { Link } from 'react-router-dom';

const FALLBACK_IMAGE = '/scraped-images/img_01.jpg';

interface NewsFeedItemProps {
  item: {
    id: string | number;
    title: string;
    excerpt?: string;
    category?: { name?: string } | string;
    author?: { displayName?: string };
    publishedAt: string;
    imageUrl?: string;
    slug: string;
  };
}

export function NewsFeedItem({ item }: NewsFeedItemProps) {
  const categoryName = typeof item.category === 'string' ? item.category : item.category?.name;

  // Safe date formatting - never "Invalid Date"
  let dateStr = '';
  try {
    const d = new Date(item.publishedAt);
    if (!isNaN(d.getTime())) {
      dateStr = d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } else {
      dateStr = '';
    }
  } catch {
    dateStr = '';
  }

  // Relative timestamp (simple approximation)
  let relativeTime = dateStr;
  try {
    const d = new Date(item.publishedAt);
    if (!isNaN(d.getTime())) {
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);
      if (diffMins < 60) relativeTime = `${diffMins}m ago`;
      else if (diffHours < 24) relativeTime = `${diffHours}h ago`;
      else if (diffDays < 7) relativeTime = `${diffDays}d ago`;
      else relativeTime = dateStr;
    }
  } catch {
    relativeTime = dateStr;
  }

  return (
    <article
      className="news-feed-item"
      style={{
        display: 'flex',
        gap: 'var(--space-4)',
        alignItems: 'flex-start',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-xl)',
        overflow: 'hidden',
        padding: 'var(--space-3)',
        transition: 'all var(--transition-base)',
      }}
    >
      {/* 16:9 thumbnail left */}
      <div
        className="news-item-image"
        style={{ width: '240px', height: '135px', flexShrink: 0, overflow: 'hidden', borderRadius: 'var(--radius-md)' }}
      >
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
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
            alt={item.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {categoryName && (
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
            {categoryName}
          </span>
        )}
        <Link
          to={`/articles/${item.slug}`}
          style={{
            fontSize: 'var(--text-lg)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--text-primary)',
            textDecoration: 'none',
            marginBottom: 'var(--space-0.5)',
            lineHeight: 'var(--text-lg-line-height)',
            display: '-webkit-box',
            WebkitLineClamp: 1,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {item.title}
        </Link>
        <div style={{ display: 'flex', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-1)' }}>
          {item.author?.displayName && (
            <span>{item.author.displayName}</span>
          )}
          {item.author?.displayName && <span>•</span>}
          <span>{relativeTime}</span>
        </div>
        <p
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--text-secondary)',
            lineHeight: 'var(--text-sm-line-height)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            margin: 0,
          }}
        >
          {item.excerpt || ''}
        </p>
      </div>
    </article>
  );
}

NewsFeedItem.displayName = 'NewsFeedItem';

interface NewsFeedProps {
  items: NewsFeedItemProps['item'][];
  title?: string;
  subtitle?: string;
}

export function NewsFeed({ items, title = 'Latest News', subtitle = 'Chronological feed from our editorial team' }: NewsFeedProps) {
  return (
    <section className="news-feed" style={{ marginBottom: 'var(--space-10)' }}>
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
        className="news-feed-list"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
      >
        {items.map((item, index) => (
          <NewsFeedItem key={item.id || `news-${index}`} item={item} />
        ))}
        {items.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-6)' }}>
            No articles in this category.
          </div>
        )}
      </div>
    </section>
  );
}

NewsFeed.displayName = 'NewsFeed';
