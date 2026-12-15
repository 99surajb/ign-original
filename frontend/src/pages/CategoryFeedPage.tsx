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
} from '@/components';
import { api } from '@/lib/api';
import type { NormalizedGame } from '@/lib/types';

export default function CategoryFeedPage() {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  // Routes like /gaming, /anime have no :slug param — derive categorySlug from pathname
  const categorySlug = slug || pathname.replace(/^\//, '').split('/')[0] || '';
  const [category, setCategory] = useState<any>(null);
  const [content, setContent] = useState<any[]>([]);
  const [games, setGames] = useState<NormalizedGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!categorySlug) return;
    let mounted = true;
    async function loadData() {
      setLoading(true);
      setError(null);
      // Hard loading timeout — never stay on spinner forever
      const hardTimeout = setTimeout(() => {
        if (mounted && loading) {
          setError('Category took too long to load. Please try again.');
          setLoading(false);
        }
      }, 10000);

      try {
        // Fetch category metadata + content filtered by category slug
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        const [categoriesRes, contentRes] = await Promise.all([
          api.getCategories({ signal: controller.signal }),
          api.getContent({ category: categorySlug, limit: 20 }, { signal: controller.signal }),
        ]);
        clearTimeout(timeoutId);
        clearTimeout(hardTimeout);

        const cat =
          categoriesRes.data.find((c: any) => c.slug === categorySlug) ||
          { name: categorySlug, description: '', color: '#6b7280' };

        // Defensively accept { category, items }, { data, items }, { articles }, or raw array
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
          // { data: <category> } only — no items
          items = [];
        } else {
          items = [];
        }

        if (mounted) {
          setCategory(cat);
          setContent(items);
        }

        // For /gaming, also fetch live IGDB trending games
        if (categorySlug === 'gaming') {
          try {
            const gamesRes = await api.getGames({ limit: 8 });
            if (mounted) setGames(gamesRes.data || []);
          } catch {
            // IGDB unavailable — games section stays empty
          }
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
  }, [categorySlug]);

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
      </section>
    </AppShell>
  );
}
