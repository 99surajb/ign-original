import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  CategoryHeader,
  SectionHeader,
  FeaturedArticle,
  ArticleCard,
  NewsCard,
  VideoPlayer,
  LoadingSpinner,
  EmptyState,
} from '@/components';
import { api } from '@/lib/api';

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<any>(null);
  const [content, setContent] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    async function loadData() {
      try {
        setLoading(true);
        const [categoriesRes, contentRes, videosRes] = await Promise.all([
          api.getCategories(),
          api.getContent({ category: slug as string, limit: 20 }),
          api.getVideos(),
        ]);
        const cat = categoriesRes.data.find((c: any) => c.slug === slug);
        setCategory(cat || { name: slug, description: '', color: '#6b7280' });
        setContent(contentRes.data);
        setVideos(videosRes.data);
      } catch (err: any) {
        setError(err.message || 'Failed to load category');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [slug]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
        <LoadingSpinner size="lg" label="Loading category..." />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
        <EmptyState title="Error loading category" description={error} />
      </div>
    );
  }

  const featured = content.find((c) => c.featured);
  const rest = content.filter((c) => !c.featured);

  return (
    <div className="category-page">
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
      <div className="grid-3">
        {rest.map((item) => (
          <ArticleCard key={item.id} {...item} category={item.category?.name || item.categoryId} />
        ))}
      </div>

      <SectionHeader
        title="Quick Reads"
        subtitle="Short-form news and updates."
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {rest.slice(0, 5).map((item) => (
          <NewsCard
            key={item.id}
            title={item.title}
            category={item.category?.name || item.categoryId}
            author={item.author?.displayName || 'Staff'}
            publishedAt={item.publishedAt}
            slug={item.slug}
          />
        ))}
      </div>

      <SectionHeader
        title="Featured Video"
        subtitle={`Video content from the ${category.name} section.`}
      />
      <div style={{ width: '100%', maxWidth: '800px' }}>
        {videos.length > 0 ? (
          <VideoPlayer
            src={videos[0].mp4FallbackUrl || ''}
            title={`Featured ${category.name} Video`}
            height="300px"
          />
        ) : (
          <EmptyState title="No videos available" description="Check back later for video content." />
        )}
      </div>
    </div>
  );
}
