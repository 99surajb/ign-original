import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';
import { api } from '@/lib/api';

interface SearchPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (query: string) => void;
}

interface SearchResult {
  id: string;
  type: 'article' | 'review' | 'game';
  title: string;
  slug: string;
  excerpt?: string;
  coverImageUrl?: string;
  rating?: number;
  category?: string;
}

export function SearchPanel({ isOpen, onClose, onSearch }: SearchPanelProps) {
  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [loading, setLoading] = React.useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!query || query.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    const timeoutId = setTimeout(async () => {
      try {
        const res = await api.search(query);
        const items = (res.data || []).map((item: any): SearchResult => {
          if (item.type === 'game') {
            return {
              id: item.id,
              type: 'game',
              title: item.title,
              slug: item.slug,
              excerpt: item.excerpt,
              coverImageUrl: item.coverImageUrl,
              rating: item.rating,
            };
          }
          return {
            id: item.id,
            type: 'article',
            title: item.title,
            slug: item.slug,
            excerpt: item.excerpt,
            category: item.category,
            coverImageUrl: item.imageUrl,
          };
        });
        setResults(items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [query]);

  const handleSelect = (item: SearchResult) => {
    onClose();
    onSearch(item.title);
    if (item.type === 'game') {
      navigate(`/games/${item.slug}`);
    } else {
      navigate(`/articles/${item.slug}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div
      className="search-panel"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--bg-secondary)',
        zIndex: 'var(--z-modal)',
        transform: isOpen ? 'translateY(0)' : 'translateY(-100%)',
        transition: 'transform var(--transition-base) ease-in-out',
        display: 'flex',
        flexDirection: 'column',
      }}
      onKeyDown={handleKeyDown}
    >
      <div style={{ padding: 'var(--space-6)', borderBottom: '1px solid var(--border-primary)' }}>
        <Button variant="ghost" size="sm" onClick={onClose} style={{ padding: 'var(--space-2)' }}>
          <span style={{ fontSize: 'var(--text-xl)' }}>{'←'}</span>
          <span className="visually-hidden">Close search</span>
        </Button>
      </div>
      <div style={{ padding: 'var(--space-6)' }}>
        <input
          type="search"
          placeholder="Search games, news, reviews..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
          style={{
            width: '100%',
            padding: 'var(--space-4)',
            fontSize: 'var(--text-xl)',
            fontFamily: 'inherit',
            backgroundColor: 'var(--bg-tertiary)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-xl)',
            color: 'var(--text-primary)',
          }}
        />
      </div>
      <div style={{ padding: '0 var(--space-6)', flex: 1, overflowY: 'auto' }}>
        {loading ? (
          <div style={{ padding: 'var(--space-6)', color: 'var(--text-muted)', textAlign: 'center' }}>
            Searching…
          </div>
        ) : query ? (
          results.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {results.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-4)',
                    padding: 'var(--space-3) var(--space-4)',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: 'var(--radius-lg)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  {item.coverImageUrl && (
                    <img
                      src={item.coverImageUrl}
                      alt={item.title}
                      style={{
                        width: '60px',
                        height: item.type === 'game' ? '80px' : '60px',
                        objectFit: 'cover',
                        borderRadius: 'var(--radius-md)',
                        flexShrink: 0,
                      }}
                      referrerPolicy="no-referrer"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/scraped-images/img_01.jpg'; }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 'var(--font-weight-bold)', color: 'var(--text-primary)', lineHeight: '1.2', marginBottom: 'var(--space-0.5)' }}>
                      {item.title}
                    </div>
                    {item.excerpt && (
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: '1.4', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {item.excerpt}
                      </div>
                    )}
                    {item.type === 'game' && item.rating && (
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-primary)', fontWeight: 'var(--font-weight-bold)', marginTop: 'var(--space-0.5)' }}>
                        {Math.round(item.rating)} / 100
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ padding: 'var(--space-6)', color: 'var(--text-muted)', textAlign: 'center' }}>
              No results found for “{query}”
            </div>
          )
        ) : (
          <div style={{ padding: 'var(--space-6)', color: 'var(--text-muted)', textAlign: 'center' }}>
            Enter a game title, news topic, or review to get started.
          </div>
        )}
      </div>
    </div>
  );
}

SearchPanel.displayName = 'SearchPanel';
