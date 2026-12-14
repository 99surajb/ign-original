import { Link } from 'react-router-dom';

interface RelatedArticleProps {
  title: string;
  slug: string;
}

interface RelatedArticlesProps {
  articles: RelatedArticleProps[];
}

export function RelatedArticles({ articles }: RelatedArticlesProps) {
  return (
    <section
      className="related-articles"
      style={{
        marginTop: 'var(--space-10)',
      }}
    >
      <h2
        style={{
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--font-weight-bold)',
          color: 'var(--text-primary)',
          marginBottom: 'var(--space-4)',
        }}
      >
        Related Stories
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        {articles.map((article) => (
          <Link
            key={article.slug}
            to={`/article/${article.slug}`}
            style={{
              color: 'var(--text-primary)',
              textDecoration: 'none',
              fontSize: 'var(--text-base)',
              fontWeight: 'var(--font-weight-medium)',
              padding: 'var(--space-3) 0',
              borderBottom: '1px solid var(--border-primary)',
            }}
          >
            {article.title}
          </Link>
        ))}
      </div>
    </section>
  );
}

RelatedArticles.displayName = 'RelatedArticles';
