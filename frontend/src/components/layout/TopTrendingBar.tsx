import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';

interface TrendingTopic {
  id: string;
  label: string;
  count?: number;
  active?: boolean;
}

const DEFAULT_TOPICS: TrendingTopic[] = [
  { id: 'gta-6', label: 'GTA 6', active: true },
  { id: 'marvel', label: 'Marvel', count: 12 },
  { id: 'switch-2', label: 'Switch 2', count: 8 },
  { id: 'game-awards', label: 'Game Awards', count: 5 },
  { id: 'mcu', label: 'MCU', count: 7 },
  { id: 'indie', label: 'Indie', count: 9 },
  { id: 'rpgs', label: 'RPGs', count: 6 },
];

// Map each trending topic pill to a real search URL that loads content.
const TOPIC_SEARCH_URL: Record<string, string> = {
  'gta-6': '/games/search?q=gta%206',
  marvel: '/games/search?q=marvel',
  'switch-2': '/games/search?q=switch%202',
  'game-awards': '/games/search?q=game%20awards',
  mcu: '/games/search?q=mcu',
  indie: '/games/search?q=indie',
  rpgs: '/games/search?q=rpg',
};

export function TopTrendingBar({ topics = DEFAULT_TOPICS }: { topics?: TrendingTopic[] }) {
  const [activeId, setActiveId] = useState<string>(
    topics.find((t) => t.active)?.id || topics[0]?.id || '',
  );
  const [searchParams] = useSearchParams();

  // If a search query is already active, highlight the matching pill
  const urlQuery = searchParams.get('q') || '';
  const activeFromUrl = topics.find((t) => urlQuery.toLowerCase().includes(t.id.replace(/-/g, ' ')))?.id;
  const isPillActive = (id: string) => id === activeId || id === activeFromUrl;

  const handlePillClick = (id: string) => {
    setActiveId(id);
  };

  return (
    <div
      className="top-trending-bar"
      style={{
        width: '100%',
        overflowX: 'auto',
        padding: `0 0 var(--space-6) 0`,
        marginBottom: 'var(--space-6)',
        borderBottom: '1px solid var(--border-primary)',
        scrollbarWidth: 'none',
      }}
    >
      <div
        className="top-trending-container"
        style={{
          display: 'flex',
          gap: 'var(--space-2)',
          paddingLeft: 'var(--space-4)',
          animation: 'none',
        }}
      >
        {topics.map((topic) => {
          const isActive = isPillActive(topic.id);
          const href = TOPIC_SEARCH_URL[topic.id] || `/#topic/${topic.id}`;
          return (
            <button
              key={topic.id}
              className="trending-pill"
              onClick={() => handlePillClick(topic.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-1)',
                padding: `var(--space-1) var(--space-3)`,
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--font-weight-semibold)',
                color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'rgba(191, 19, 19, 0.1)' : 'transparent',
                border: isActive ? '1px solid var(--color-primary)' : '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-full)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                transition: 'all var(--transition-fast)',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--color-primary)';
                  (e.currentTarget as HTMLElement).style.color = 'var(--color-primary)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-primary)';
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
                }
              }}
            >
              {topic.count && (
                <span
                  style={{
                    fontSize: 'var(--text-xs)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: isActive ? 'var(--color-primary-hover)' : 'var(--text-muted)',
                    backgroundColor: isActive ? 'transparent' : 'var(--bg-tertiary)',
                    padding: 'var(--space-0) var(--space-1)',
                    borderRadius: 'var(--radius-full)',
                  }}
                >
                  {topic.count}
                </span>
              )}
              <Link
                to={href}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                {topic.label}
              </Link>
            </button>
          );
        })}
      </div>
    </div>
  );
}

TopTrendingBar.displayName = 'TopTrendingBar';
