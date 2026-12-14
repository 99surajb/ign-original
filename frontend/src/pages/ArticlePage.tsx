import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  AuthorCard,
  SectionHeader,
  ImageGallery,
  RelatedArticles,
  Badge,
  Button,
  LoadingSpinner,
  EmptyState,
} from '@/components';
import { api } from '@/lib/api';

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<any>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    async function loadData() {
      try {
        setLoading(true);
        const [articleRes] = await Promise.all([
          api.getContentItem(slug as string),
        ]);
        setArticle(articleRes.data);

        if (articleRes.data.category?.id) {
          const catRes = await api.getContent({ category: articleRes.data.category.id, limit: 5 });
          setRelated(catRes.data.filter((c: any) => c.slug !== slug));
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load article');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [slug]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
        <LoadingSpinner size="lg" label="Loading article..." />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
        <EmptyState
          title="Article not found"
          description={error || 'The article you are looking for does not exist.'}
          action={
            <Button variant="primary" asChild>
              <Link to="/" style={{ textDecoration: 'none', color: 'var(--text-inverse)' }}>
                Go to Homepage
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="article-page">
      <article
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 320px',
          gap: 'var(--space-8)',
        }}
      >
        <div className="article-content" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <Badge variant="primary" style={{ width: 'fit-content', padding: 'var(--space-1) var(--space-3)' }}>
              {article.category?.name || article.categoryId}
            </Badge>
            <h1
              style={{
                fontSize: 'var(--text-5xl)',
                fontWeight: 'var(--font-weight-extrabold)',
                color: 'var(--text-primary)',
                lineHeight: 'var(--text-5xl-line-height)',
                letterSpacing: '-0.02em',
              }}
            >
              {article.title}
            </h1>
            <p
              style={{
                fontSize: 'var(--text-lg)',
                color: 'var(--text-secondary)',
                lineHeight: 'var(--text-lg-line-height)',
              }}
            >
              {article.excerpt}
            </p>
          </section>

          <section
            className="article-hero"
            style={{
              position: 'relative',
              width: '100%',
              height: '450px',
              borderRadius: 'var(--radius-2xl)',
              overflow: 'hidden',
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-primary)',
            }}
          >
            <ImageGallery
              images={[{ src: article.imageUrl || '', alt: article.title }]}
            />
          </section>

          <section
            className="article-body"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-6)',
              lineHeight: '1.75',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-base)',
            }}
          >
            {article.body ? (
              <div
                style={{ marginBottom: 'var(--space-4)' }}
                dangerouslySetInnerHTML={{ __html: article.body }}
              />
            ) : (
              <p>No content available for this article.</p>
            )}
          </section>

          <section
            className="article-footer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-6)',
              paddingTop: 'var(--space-6)',
              borderTop: '1px solid var(--border-primary)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-4)',
              }}
            >
              <AuthorCard
                name={article.author?.displayName || 'Staff'}
                role={article.author?.role || 'author'}
                avatarUrl={article.author?.avatarUrl}
                bio="TORN RING editorial team member."
              />
            </div>
            <div
              style={{
                display: 'flex',
                gap: 'var(--space-3)',
              }}
            >
              <Button variant="ghost" size="sm">
                <span style={{ fontSize: 'var(--text-lg)' }}>{'📱'}</span>
              </Button>
              <Button variant="ghost" size="sm">
                <span style={{ fontSize: 'var(--text-lg)' }}>{'𝕏'}</span>
              </Button>
              <Button variant="ghost" size="sm">
                <span style={{ fontSize: 'var(--text-lg)' }}>{'f'}</span>
              </Button>
              <Button variant="ghost" size="sm">
                <span style={{ fontSize: 'var(--text-lg)' }}>{'📧'}</span>
              </Button>
            </div>
          </section>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <section style={{ position: 'sticky', top: 'var(--space-6)' }}>
            <SectionHeader title="Related Stories" />
            {related.length > 0 ? (
              <RelatedArticles articles={related.map((r: any) => ({ title: r.title, slug: r.slug }))} />
            ) : (
              <EmptyState title="No related stories" description="Check back soon for related content." />
            )}
          </section>
        </aside>
      </article>
    </div>
  );
}
