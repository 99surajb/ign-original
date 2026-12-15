import { useEffect, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import {
  CategoryHeader,
  SectionHeader,
  FeaturedArticle,
  ArticleCard,
  LoadingSpinner,
  ErrorState,
  ScoreHexagon,
  Button,
} from '@/components';
import { api } from '@/lib/api';
import type { NormalizedGame } from '@/lib/types';
import { DiscoverCard } from '@/components/discover/DiscoverCard';

export default function CategoryFeedPage() {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  const categorySlug = slug || pathname.replace(/^\/|/, '').split('/')[0] || '';
  const [category, setCategory] = useState<any>(null);
  const [content, setContent] = useState<any[]>([]);
  const [games, setGames] = useState<NormalizedGame[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState('all');
  const [sort, setSort] = useState('newest');
  const [region, setRegion] = useState('IN');

  // Discover infinite feed state
  const [discoverItems, setDiscoverItems] = useState<any[]>([]);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [discoverHasMore, setDiscoverHasMore] = useState(true);
  const [discoverLoading, setDiscoverLoading] = useState(false);

  const REGIONS = [
    { label: 'India', value: 'IN' },
    { label: 'Global', value: 'GLOBAL' },
    { label: 'US', value: 'US' },
    { label: 'UK', value: 'GB' },
  ];

  useEffect(() => {
    if (!categorySlug) return;
    let mounted = true;
    async function loadData() {
      setLoading(true);
      setError(null);
      const hardTimeout = setTimeout(() => {
        if (mounted && loading) {
          setError('Category took too long to load. Please try again.');
          setLoading(false);
        }
      }, 10000);

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const [categoriesRes, contentRes] = await Promise.all([
          api.getCategories({ signal: controller.signal }),
          api.getContent(
            {
              category: categorySlug,
              page: String(1),
              limit: '20',
              search: searchQuery || undefined,
              dateRange,
              sort,
              region,
            },
            { signal: controller.signal },
          ),
        ]);
        clearTimeout(timeoutId);
        clearTimeout(hardTimeout);

        const cat =
          categoriesRes.data.find((c: any) => c.slug === categorySlug) ||
          { name: categorySlug, description: '', color: '#6b7280' };

        let items: any[] = [];
        const cr: any = contentRes;
        if (Array.isArray(cr)) {
          items = cr;
        } else if (cr && cr.items) {
          items = cr.items;
        } else if (cr && cr.data && Array.isArray(cr.data)) {
          items = cr.data;
        } else if (cr && cr.articles) {
          items = cr.articles;
        } else if (cr && cr.data && !Array.isArray(cr.data)) {
          items = [];
        } else {
          items = [];
        }

        if (mounted) {
          setCategory(cat);
          setContent(items);
          setHasMore(!!(cr?.meta?.hasMore));
          setPage(1);
        }

        if (categorySlug === 'gaming') {
          try {
            const gamesRes = await api.getGames({ limit: 8 });
            if (mounted) setGames(gamesRes.data || []);
          } catch {
            // IGDB unavailable — games section stays empty
          }
        }

        // Load discover feed for this category
        if (mounted) {
          setDiscoverPage(1);
          setDiscoverItems([]);
          setDiscoverHasMore(true);
          loadDiscoverMore();
        }
      } catch (err: any) {
        clearTimeout(hardTimeout);
        if (mounted) {
          setError(err.message || 'Failed to load category');
          setLoading(false);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, [categorySlug, searchQuery, dateRange, sort, region]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await api.getContent({
        category: categorySlug,
        page: String(nextPage),
        limit: '20',
        search: searchQuery || undefined,
        dateRange,
        sort,
        region,
      });
      let items: any[] = [];
      const cr: any = res;
      if (Array.isArray(cr)) {
        items = cr;
      } else if (cr && cr.items) {
        items = cr.items;
      } else if (cr && cr.data && Array.isArray(cr.data)) {
        items = cr.data;
      } else {
        items = [];
      }
      if (items.length > 0) {
        setContent((prev) => [...prev, ...items]);
        setPage(nextPage);
        setHasMore(!!(cr?.meta?.hasMore));
      }
    } catch {
      // Ignore load more errors
    } finally {
      setLoadingMore(false);
    }
  };

  const loadDiscoverMore = async () => {
    if (discoverLoading || !discoverHasMore) return;
    setDiscoverLoading(true);
    try {
      const res = await api.getDiscover({
        region,
        category: categorySlug,
        page: discoverPage,
        limit: 15,
      });
      if (discoverPage === 1) {
        setDiscoverItems(res.items || []);
      } else {
        setDiscoverItems((prev) => [...prev, ...(res.items || [])]);
      }
      setDiscoverHasMore(!!res.hasMore);
      setDiscoverPage(discoverPage + 1);
    } catch {
      // Ignore discover load errors
    } finally {
      setDiscoverLoading(false);
    }
  };

  // IntersectionObserver for discover infinite scroll on category page
  useEffect(() => {
    if (!discoverHasMore || discoverLoading) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadDiscoverMore();
        }
      },
      { threshold: 0.1 }
    );
    const sentinel = document.getElementById('discover-category-sentinel');
    if (sentinel) observer.observe(sentinel);
    return () => observer.disconnect();
  }, [discoverHasMore, discoverLoading]);

  if (loading) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading category..." />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <ErrorState title="Error loading category" description={error} />
      </AppShell>
    );
  }

  const featured = content.find((c) => c.featured || c.type === 'featured');
  const rest = content.filter((c) => !(c.featured || c.type === 'featured'));

  return (
    <AppShell>
      <section className="category-feed-page" style={{ marginBottom: 'var(--space-10)' }}>
        {/* Filter Bar */}
        <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-8)', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <input
              type="text"
              placeholder="Search articles…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-3) var(--space-4)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-xl)',
                color: 'var(--text-primary)',
                fontSize: 'var(--text-sm)',
              }}
            />
          </div>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            style={{
              padding: 'var(--space-3) var(--space-4)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--radius-xl)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-sm)',
            }}
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            style={{
              padding: 'var(--space-3) var(--space-4)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-primary)',
              borderRadius: 'var(--radius-xl)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-sm)',
            }}
          >
            <option value="newest">Newest</option>
            <option value="popular">Popular</option>
            <option value="rating">Top Rated</option>
          </select>
          <div style={{ display: 'flex', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
            <span style={{ fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Region:</span>
            {REGIONS.map((r) => (
              <button
                key={r.value}
                onClick={() => setRegion(r.value)}
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 'var(--font-weight-medium)',
                  color: region === r.value ? '#ffffff' : 'var(--text-secondary)',
                  backgroundColor: region === r.value ? 'var(--color-primary)' : 'transparent',
                  border: 'none',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <CategoryHeader
          name={category.name}
          description={category.description}
          itemCount={content.length}
        />

        {featured && (
          <FeaturedArticle
            title={featured.title}
            excerpt={featured.excerpt!}
            category={category.name}
            categoryColor={category.color}
            author={featured.author?.displayName || 'Staff'}
            publishedAt={featured.publishedAt}
            readingTimeMin={featured.readingTimeMin}
            imageUrl={featured.imageUrl}
            slug={featured.slug}
          />
        )}

        <SectionHeader
          title={`Latest in ${category.name}`}
          subtitle={`Recent ${category.name} stories from our editorial team.`}
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-6)' }}>
          {rest.map((item) => (
            <ArticleCard
              key={item.id}
              {...item}
              category={item.category?.name || item.categoryId || item.category}
            />
          ))}
          {rest.length === 0 && (
            <div style={{ gridColumn: '1 / -1', color: 'var(--text-muted)', fontSize: 'var(--text-sm)', padding: 'var(--space-8)', textAlign: 'center' }}>
              No articles in this category yet.
            </div>
          )}
        </div>

        {categorySlug === 'gaming' && games.length > 0 && (
          <section style={{ marginTop: 'var(--space-10)' }}>
            <SectionHeader
              title="Trending Games"
              subtitle="Live from IGDB — latest and most popular games."
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-4)' }}>
              {games.map((game) => (
                <article
                  key={game.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: 'var(--radius-xl)',
                    overflow: 'hidden',
                    height: '100%',
                    transition: 'all var(--transition-base)',
                  }}
                >
                  <div
                    style={{ position: 'relative', width: '100%', height: '200px', overflow: 'hidden' }}
                  >
                    {game.coverImageUrl ? (
                      <img
                        src={game.coverImageUrl}
                        alt={game.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className="image-placeholder"
                        style={{ height: '100%', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}
                      >
                        Cover Art
                      </div>
                    )}
                    {game.rating && (
                      <div style={{ position: 'absolute', bottom: 'var(--space-2)', right: 'var(--space-2)', zIndex: 10 }}>
                        <ScoreHexagon score={Math.round(game.rating)} size="sm" />
                      </div>
                    )}
                  </div>
                  <div style={{ padding: 'var(--space-3)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    {game.genres?.slice(0, 1) && (
                      <span
                        style={{
                          fontSize: 'var(--text-xs)',
                          fontWeight: 'var(--font-weight-semibold)',
                          color: 'var(--color-primary)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          marginBottom: 'var(--space-1)',
                          display: 'block',
                        }}
                      >
                        {game.genres[0]}
                      </span>
                    )}
                    <Link
                      to={`/games/${game.slug}`}
                      style={{
                        fontSize: 'var(--text-base)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--text-primary)',
                        textDecoration: 'none',
                        marginBottom: 'var(--space-1)',
                        lineHeight: 'var(--text-base-line-height)',
                        display: '-webkit-box',
                        WebkitLineClamp: 1,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {game.title}
                    </Link>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>
                      {game.platforms?.join(' • ') || 'Multiplatform'}
                    </div>
                    <div style={{ marginTop: 'auto', fontSize: 'var(--text-sm)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--text-secondary)' }}>
                      {game.rating ? game.rating.toFixed(1) : 'TBA'}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Discover Infinite Feed */}
        <section style={{ marginTop: 'var(--space-10)' }}>
          <SectionHeader
            title={`Discover Infinite Feed — ${category.name}`}
            subtitle={`Live aggregated stories for ${category.name} from ${region}. Scroll to load more.`}
          />
          <div className="discover-grid">
            {discoverItems.map((item, i) => (
              <DiscoverCard key={`discover-cat-${item.id || item.slug || i}`} item={item} index={i} />
            ))}
          </div>
          <div id="discover-category-sentinel" style={{ height: '1px', width: '1px', opacity: 0 }} />
          {discoverLoading && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)' }}>
              <LoadingSpinner size="sm" label="Loading more discover stories…" />
            </div>
          )}
          {!discoverHasMore && discoverItems.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-8)', color: 'var(--text-muted)' }}>
              No more stories to discover for this category.
            </div>
          )}
        </section>

        {/* Load More Button */}
        {hasMore && (
          <div style={{ marginTop: 'var(--space-10)', textAlign: 'center' }}>
            <Button
              onClick={loadMore}
              disabled={loadingMore}
              style={{ width: 'auto' }}
            >
              {loadingMore ? 'Loading more…' : 'Load More'}
            </Button>
          </div>
        )}
      </section>
    </AppShell>
  );
}
