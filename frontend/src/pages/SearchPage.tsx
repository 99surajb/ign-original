import { useState } from 'react';
import {
  SearchBar,
  EmptyState,
  LoadingSpinner,
  SectionHeader,
} from '@/components';
import { api } from '@/lib/api';
import { ScoreHexagon } from '@/components/ui/ScoreHexagon';
import { Link } from 'react-router-dom';

const FALLBACK_IMAGE = '/scraped-images/img_01.jpg';

interface SearchResultItem {
  id: string | number;
  title: string;
  slug: string;
  type: 'article' | 'review' | 'guide' | 'game';
  excerpt?: string;
  imageUrl?: string;
  coverImageUrl?: string;
  rating?: number;
  category?: { name?: string } | string;
  publishedAt?: string;
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (q: string) => {
    setQuery(q);
    setLoading(true);
    setError(null);
    try {
      const res = await api.search(q);

      const items: SearchResultItem[] = res.data.map((item: any) => {
        const isGame = item.type === 'game' || item.externalId || item.rating !== undefined;
        return {
          id: item.id,
          title: item.title,
          slug: item.slug,
          type: isGame ? 'game' : (item.type as SearchResultItem['type'] || 'article'),
          excerpt: item.excerpt || item.summary,
          imageUrl: item.imageUrl || item.coverImageUrl,
          coverImageUrl: item.coverImageUrl || item.imageUrl,
          rating: item.rating || item.aggregated_rating || item.aggregatedRating,
          category: item.category,
          publishedAt: item.publishedAt || item.releaseDate?.toISOString(),
        };
      });

      setResults(items);
    } catch (err: any) {
      setError(err.message || 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="search-page">
      <div style={{ maxWidth: 'var(--container-lg)', margin: '0 auto', padding: 'var(--space-8) var(--space-4)' }}>
        <section style={{ marginBottom: 'var(--space-8)' }}>
          <h1
            style={{
              fontSize: 'var(--text-4xl)',
              fontWeight: 'var(--font-weight-extrabold)',
              color: 'var(--text-primary)',
              marginBottom: 'var(--space-3)',
              letterSpacing: '-0.02em',
            }}
          >
            Search
          </h1>
          <p style={{ fontSize: 'var(--text-lg)', color: 'var(--text-secondary)' }}>
            Find games, news, reviews, and guides across TORN RING.
          </p>
        </section>

        <section style={{ marginBottom: 'var(--space-8)' }}>
          <SearchBar
            placeholder="Search games, news, reviews..."
            value={query}
            onChange={setQuery}
            onSubmit={handleSearch}
          />
        </section>

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)' }}>
            <LoadingSpinner size="lg" label="Searching..." />
          </div>
        )}

        {!loading && error && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)' }}>
            <EmptyState title="Search error" description={error} />
          </div>
        )}

        {!loading && !error && query && results.length === 0 && (
          <EmptyState
            title="No results found"
            description={`No results found for "${query}". Try a different search term.`}
            action={
              <button
                type="button"
                onClick={() => setQuery('')}
                className="btn btn-ghost"
              >
                Clear Search
              </button>
            }
          />
        )}

        {!loading && !error && query && results.length > 0 && (
          <section>
            <SectionHeader
              title={`Results for "${query}"`}
              subtitle={`${results.length} result${results.length !== 1 ? 's' : ''} found`}
            />
            <div
              className="search-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 'var(--space-4)',
              }}
            >
              {results.map((item) => {
                const displayImage = item.coverImageUrl || item.imageUrl;
                const isGame = item.type === 'game';
                return (
                  <article
                    key={`${item.type}-${item.id}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-primary)',
                      borderRadius: 'var(--radius-xl)',
                      overflow: 'hidden',
                      height: '100%',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '200px',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-tertiary)',
                      }}
                    >
                      {displayImage ? (
                        <img
                          src={displayImage}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                          }}
                        />
                      ) : (
                        <img
                          src={FALLBACK_IMAGE}
                          alt={item.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          loading="lazy"
                        />
                      )}
                      {isGame && item.rating && (
                        <div
                          style={{
                            position: 'absolute',
                            bottom: 'var(--space-2)',
                            right: 'var(--space-2)',
                            zIndex: 10,
                          }}
                        >
                          <ScoreHexagon score={Math.round(item.rating)} size="sm" />
                        </div>
                      )}
                      {!isGame && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 'var(--space-2)',
                            left: 'var(--space-2)',
                            zIndex: 10,
                            fontSize: 'var(--text-xs)',
                            fontWeight: 'var(--font-weight-semibold)',
                            color: '#ffffff',
                            backgroundColor: 'rgba(10, 10, 15, 0.85)',
                            padding: 'var(--space-0) var(--space-1.5)',
                            borderRadius: 'var(--radius-md)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                          }}
                        >
                          {item.type}
                        </span>
                      )}
                    </div>
                    <div style={{ padding: 'var(--space-2) var(--space-3)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      {item.category && (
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
                          {typeof item.category === 'string' ? item.category : item.category?.name}
                        </span>
                      )}
                      <Link
                        to={isGame ? `/games/${item.slug}` : `/articles/${item.slug}`}
                        style={{
                          fontSize: 'var(--text-sm)',
                          fontWeight: 'var(--font-weight-bold)',
                          color: 'var(--text-primary)',
                          textDecoration: 'none',
                          marginBottom: 'var(--space-0.5)',
                          lineHeight: 'var(--text-sm-line-height)',
                          display: '-webkit-box',
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {item.title}
                      </Link>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'auto' }}>
                        {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {!loading && !error && !query && (
          <EmptyState
            title="Search"
            description="Enter a game title, news topic, or review to get started."
          />
        )}
      </div>
    </div>
  );
}
