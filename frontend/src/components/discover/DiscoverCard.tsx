import { Link } from 'react-router-dom';

interface DiscoverCardProps {
  item: any;
  index?: number;
}

export function DiscoverCard({ item }: DiscoverCardProps) {
  const slug = item.slug || `item-${item.id}`;
  const imageUrl = item.imageUrl || item.coverImageUrl || item.thumbnail;
  const sourceDomain = item.sourceUrl
    ? new URL(item.sourceUrl).hostname.replace('www.', '')
    : item.sourceName || 'TORN RING';
  const relativeTime = item.publishedAt
    ? relativeTimeAgo(new Date(item.publishedAt))
    : '';

  const bookmarked = localStorage.getItem(`torn_ring_bookmark_${slug}`) === '1';

  const toggleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newVal = !bookmarked;
    if (newVal) {
      localStorage.setItem(`torn_ring_bookmark_${slug}`, '1');
    } else {
      localStorage.removeItem(`torn_ring_bookmark_${slug}`);
    }
  };

  const copyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${window.location.origin}/articles/${slug}`);
  };

  return (
    <article
      className="discover-card"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-xl)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        transition: 'all var(--transition-base)',
        cursor: 'pointer',
      }}
      onMouseEnter={(e: React.MouseEvent<HTMLElement>) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.borderColor = 'var(--color-primary)';
      }}
      onMouseLeave={(e: React.MouseEvent<HTMLElement>) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.borderColor = 'var(--border-primary)';
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 0,
          paddingBottom: '56.25%',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-tertiary)',
        }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.title}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              if (!img.dataset.proxied && imageUrl.startsWith('http')) {
                img.dataset.proxied = '1';
                img.src = `/api/v1/image-proxy?url=${encodeURIComponent(imageUrl)}&title=${encodeURIComponent(item.title || '')}`;
                return;
              }
              img.style.display = 'none';
            }}
          />
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #1a1d24 0%, #111318 100%)',
              color: 'var(--text-secondary)',
              fontSize: '0.85rem',
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            {item.sourceName || item.category || 'News'}
          </div>
        )}
        {item.isTrending && (
          <div
            style={{
              position: 'absolute',
              top: '8px',
              left: '8px',
              backgroundColor: '#BF1313',
              color: '#ffffff',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-bold)',
              padding: '2px 6px',
              borderRadius: '4px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            Trending
          </div>
        )}
        <div
          style={{
            position: 'absolute',
            bottom: '8px',
            right: '8px',
            backgroundColor: 'rgba(10,10,15,0.85)',
            color: '#ffffff',
            fontSize: 'var(--text-xs)',
            fontWeight: 'var(--font-weight-medium)',
            padding: '2px 6px',
            borderRadius: '4px',
            border: '1px solid var(--border-primary)',
            backdropFilter: 'blur(4px)',
          }}
        >
          {sourceDomain}
        </div>
      </div>
      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
          <span
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              display: 'block',
            }}
          >
            {item.category}
          </span>
          {item.isTrending && (
            <span
              style={{
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--font-weight-bold)',
                color: '#BF1313',
                border: '1px solid #BF1313',
                padding: '1px 6px',
                borderRadius: '4px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Trending
            </span>
          )}
        </div>
        <Link
          to={`/articles/${slug}`}
          style={{
            fontSize: 'var(--text-base)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--text-primary)',
            textDecoration: 'none',
            lineHeight: 'var(--text-base-line-height)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            marginBottom: 'var(--space-0.5)',
          }}
        >
          {item.title}
        </Link>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-1)' }}>
          {item.sourceName && <span>{item.sourceName}</span>}
          {item.sourceName && relativeTime && <span> • </span>}
          {relativeTime && <span>{relativeTime}</span>}
        </div>
        <p
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--text-secondary)',
            lineHeight: 'var(--text-sm-line-height)',
            margin: 0,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            flex: 1,
          }}
        >
          {item.summary || 'No summary available.'}
        </p>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 12px',
            borderTop: '1px solid var(--border-primary)',
            backgroundColor: 'var(--bg-tertiary)',
          }}
        >
          <button
            onClick={toggleBookmark}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              background: 'transparent',
              border: 'none',
              color: bookmarked ? 'var(--color-primary)' : 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-medium)',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)' }}>{bookmarked ? '★' : '☆'}</span>
            <span style={{ fontSize: 'var(--text-xs)' }}>{bookmarked ? 'Saved' : 'Save'}</span>
          </button>
          <button
            onClick={copyLink}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-medium)',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)' }}>🔗</span>
            <span style={{ fontSize: 'var(--text-xs)' }}>Share</span>
          </button>
          <a
            href={item.sourceUrl || `https://torning.dev/articles/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-weight-medium)',
              textDecoration: 'none',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)' }}>📖</span>
            <span style={{ fontSize: 'var(--text-xs)' }}>Source</span>
          </a>
        </div>
      </div>
    </article>
  );
}

function relativeTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
