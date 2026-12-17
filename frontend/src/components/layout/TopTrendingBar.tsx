import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface TickerItem {
  type: 'esports' | 'deal' | 'headline';
  text: string;
  data: any;
}

export function TopTrendingBar() {
  const [tickerItems, setTickerItems] = useState<TickerItem[]>([]);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadTicker() {
      try {
        const res = await fetch('/api/v1/trending-ticker');
        if (res.ok) {
          const data = await res.json();
          const items: TickerItem[] = (data.data || []).map((item: any) => ({
            type: item.type,
            text: item.text,
            data: item.data,
          }));
          if (mounted) setTickerItems(items);
        }
      } catch {
        // Ticker unavailable — show empty
      }
    }
    loadTicker();
    return () => {
      mounted = false;
    };
  }, []);

  // Resolve a click target for a ticker item
  const resolveTickerLink = (item: TickerItem): string | null => {
    const d = item.data || {};
    switch (item.type) {
      case 'esports':
        return '/esports';
      case 'deal':
        // Prefer the store URL, fallback to /games
        return d.storeUrl || d.url || '/games';
      case 'headline':
        return d.sourceUrl || `/articles/${d.slug || slugify(d.text)}` || null;
      default:
        return null;
    }
  };

  const slugify = (text: string): string =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 120);

  // Duplicate items for seamless infinite marquee
  const displayItems = tickerItems.length > 0 ? [...tickerItems, ...tickerItems] : [];

  return (
    <div
      className="top-trending-ticker"
      style={{
        width: '100%',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-primary)',
        borderRadius: 'var(--radius-lg)',
        marginBottom: 'var(--space-6)',
      }}
    >
      <div
        className="ticker-marquee"
        style={{
          display: 'flex',
          gap: 'var(--space-6)',
          padding: 'var(--space-3) var(--space-4)',
          animationName: tickerItems.length > 0 ? 'marquee' : 'none',
          animationDuration: '35s',
          animationTimingFunction: 'linear',
          animationIterationCount: 'infinite',
          animationPlayState: isPaused ? 'paused' : 'running',
        }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {displayItems.map((item, idx) => {
          const colorMap: Record<string, string> = {
            esports: '#f59e0b',
            deal: '#10b981',
            headline: '#ef4444',
          };
          const iconMap: Record<string, string> = {
            esports: '🎮',
            deal: '💰',
            headline: '📰',
          };
          const link = resolveTickerLink(item);
          const isExternal = link && link.startsWith('http');

          const pillContent = (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-1)',
                padding: `var(--space-1) var(--space-2)`,
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--font-weight-semibold)',
                color: colorMap[item.type] || 'var(--text-primary)',
                backgroundColor: 'var(--bg-tertiary)',
                border: `1px solid ${colorMap[item.type] || 'var(--border-primary)'}`,
                borderRadius: 'var(--radius-full)',
                whiteSpace: 'nowrap',
                cursor: link ? 'pointer' : 'default',
              }}
            >
              {iconMap[item.type]} {item.text}
            </span>
          );

          if (!link) return <span key={`ticker-${idx}`}>{pillContent}</span>;

          if (isExternal) {
            return (
              <a
                key={`ticker-${idx}`}
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none', display: 'contents' }}
              >
                {pillContent}
              </a>
            );
          }

          return (
            <Link
              key={`ticker-${idx}`}
              to={link}
              style={{ textDecoration: 'none', display: 'contents' }}
            >
              {pillContent}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
