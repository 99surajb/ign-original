import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { api } from '@/lib/api';
import { LoadingSpinner, EmptyState, ErrorState } from '@/components';



export default function ArticleDetailPage() {
  const { slug } = useParams();
  const [article, setArticle] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiPoints, setAiPoints] = useState<string[] | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSummarize = async () => {
    if (!article || aiLoading) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/v1/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: article.title,
          content: article.body || article.excerpt || '',
          sourceName: article.sourceName || '',
        }),
      });
      const data = await res.json();
      setAiPoints(Array.isArray(data?.keyPoints) ? data.keyPoints : []);
    } catch {
      setAiPoints([article.excerpt || article.title]);
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.getContentItem(slug || '');
        if (mounted) {
          setArticle(res.data);
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Article not found');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
          <LoadingSpinner size="lg" label="Loading article..." />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <ErrorState title="Article not found" description={error} />
      </AppShell>
    );
  }

  if (!article) {
    return (
      <AppShell>
        <EmptyState title="No article data" description="Unable to load article details." />
      </AppShell>
    );
  }

  // Safe date formatting - never "Invalid Date"
  let formattedDate = '';
  try {
    const d = new Date(article.publishedAt);
    if (!isNaN(d.getTime())) {
      formattedDate = d.toLocaleDateString(undefined, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }
  } catch {
    formattedDate = '';
  }

  return (
    <AppShell>
      <article
        className="article-detail"
        style={{
          maxWidth: '800px',
          margin: '0 auto var(--space-10)',
        }}
      >
        {/* Hero image with fallback */}
        <div
          style={{
            width: '100%',
            height: '400px',
            backgroundColor: 'var(--bg-tertiary)',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            marginBottom: 'var(--space-6)',
            position: 'relative',
          }}
        >
          {article.imageUrl ? (
            <img
              src={article.imageUrl}
              alt={article.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #1a1d24 0%, #111318 100%)',
                color: 'var(--text-secondary)',
                fontSize: '1rem',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              {article.sourceName || article.category?.name || 'TORN RING'}
            </div>
          )}
        </div>

        <div
          style={{
            fontSize: 'var(--text-xs)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-primary)',
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            marginBottom: 'var(--space-3)',
          }}
        >
          {typeof article.category === 'string' ? article.category : article.category?.name || article.type}
        </div>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-5xl)',
            fontWeight: 'var(--font-weight-extrabold)',
            color: 'var(--text-primary)',
            lineHeight: 'var(--text-5xl-line-height)',
            letterSpacing: '-0.02em',
            marginBottom: 'var(--space-6)',
          }}
        >
          {article.title}
        </h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-6)' }}>
          <span>{typeof article.author === 'string' ? article.author : article.author?.displayName || 'TORN RING Editorial'}</span>
          <span>•</span>
          <span>{formattedDate}</span>
          <span>•</span>
          <span>{article.readingTimeMin || Math.max(1, Math.ceil(((article.body || article.excerpt || '').split(/\s+/).length) / 200))} min read</span>
          <button
            type="button"
            onClick={handleSummarize}
            disabled={aiLoading}
            style={{
              marginLeft: 'auto',
              padding: '6px 12px',
              borderRadius: '999px',
              border: '1px solid var(--color-primary)',
              background: 'rgba(229, 9, 20, 0.12)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-xs)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {aiLoading ? 'Summarizing...' : '✨ AI Key Points'}
          </button>
        </div>

        {aiPoints && aiPoints.length > 0 && (
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--color-primary)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-4)',
              marginBottom: 'var(--space-6)',
            }}
          >
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 'var(--space-2)' }}>
              ✨ AI Key Takeaways
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.6 }}>
              {aiPoints.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(window.location.href)}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-primary)', color: 'var(--text-secondary)', fontSize: 'var(--text-xs)', textDecoration: 'none' }}
          >
            Share on X
          </a>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${article.title} ${window.location.href}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-primary)', color: 'var(--text-secondary)', fontSize: 'var(--text-xs)', textDecoration: 'none' }}
          >
            WhatsApp
          </a>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            style={{ padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-primary)', background: 'transparent', color: 'var(--text-secondary)', fontSize: 'var(--text-xs)', cursor: 'pointer' }}
          >
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
        </div>
        <div
          className="article-body"
          style={{
            fontSize: 'var(--text-base)',
            color: 'var(--text-secondary)',
            lineHeight: 'var(--text-base-line-height)',
          }}
          dangerouslySetInnerHTML={{ __html: article.body || article.excerpt || '' }}
        />
        {article.sourceName || article.sourceUrl && (
          <div style={{ marginTop: 'var(--space-8)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--border-primary)' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--space-1)' }}>
              Source
            </div>
            <Link
              to={article.sourceUrl || `#`}
              target={article.sourceUrl ? '_blank' : undefined}
              rel={article.sourceUrl ? 'noopener noreferrer' : undefined}
              style={{
                color: 'var(--color-primary)',
                textDecoration: 'none',
                fontWeight: 'var(--font-weight-semibold)',
              }}
            >
              Source: {article.sourceName || 'IGN India'}
            </Link>
          </div>
        )}
      </article>
    </AppShell>
  );
}
