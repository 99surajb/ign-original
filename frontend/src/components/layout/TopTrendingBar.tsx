import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface TickerItem {
  type: 'esports' | 'deal' | 'headline';
  text: string;
  data: any;
}

export function TopTrendingBar() {
  const [tickerItems, setTickerItems] = useState<TickerItem[]>([]);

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
          animation: tickerItems.length > 0 ? 'marquee 35s linear infinite' : 'none',
          animationPlayStyle: 'running',
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.animationPlayState = 'paused';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.animationPlayState = 'running';
        }}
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
          return (
            <span
              key={`ticker-${idx}`}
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
              }}
            >
              {iconMap[item.type]} {item.text}
            </span>
          );
        })}
      </div>
    </div>
  );
}
