import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner } from '@/components';

interface MangaItem {
  id: string;
  slug: string;
  title: string;
  description?: string;
  posterUrl?: string | null;
  releaseDate?: string;
  externalId?: string;
  source?: string;
}

function cleanDescription(text: string): string {
  return text
    .split(/\n---\n/)[0]
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export default function ComicsPage() {
  const [items, setItems] = useState<MangaItem[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [selected, setSelected] = useState<MangaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const loadManga = async (targetPage: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const res = await fetch(`/api/v1/manga?page=${targetPage}&limit=24`);
      const json = await res.json();
      const list: MangaItem[] = Array.isArray(json?.data) ? json.data : [];
      setItems((prev) => (append ? [...prev, ...list] : list));
      setPage(targetPage);
      setHasMore(list.length >= 20);
    } catch {
      if (!append) setItems([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadManga(1, false);
    fetch('/api/v1/discover?category=comics&limit=6')
      .then((r) => r.json())
      .then((d) => setNews(Array.isArray(d?.items) ? d.items : []))
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            TORN RING COMICS &amp; MANGA
          </h1>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
            Cover art gallery, trending series &amp; comics news powered by MangaDex
          </p>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-16)' }}>
            <LoadingSpinner size="lg" label="Loading comics & manga..." />
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '18px', marginBottom: 'var(--space-8)' }}>
              {items.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelected(m)}
                  style={{ textAlign: 'left', padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden' }}
                >
                  <div style={{ position: 'relative', aspectRatio: '2/3', width: '100%', background: '#111' }}>
                    {m.posterUrl && (
                      <img src={m.posterUrl} alt={m.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                    {m.releaseDate && (
                      <span style={{ position: 'absolute', bottom: '8px', left: '8px', background: 'rgba(10,10,15,0.85)', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '4px' }}>
                        {m.releaseDate.slice(0, 4)}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: '10px', width: '100%' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {cleanDescription(m.description || '') || 'MangaDex Series'}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {hasMore && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-10)' }}>
                <button
                  type="button"
                  onClick={() => loadManga(page + 1, true)}
                  disabled={loadingMore}
                  style={{ padding: '10px 24px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {loadingMore ? 'Loading...' : 'Load More Comics'}
                </button>
              </div>
            )}

            {news.length > 0 && (
              <section>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
                  Latest Comics News
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                  {news.map((n: any, idx: number) => (
                    <Link
                      key={n.slug || idx}
                      to={`/articles/${n.slug}`}
                      style={{ textDecoration: 'none', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                    >
                      {n.imageUrl && (
                        <div style={{ aspectRatio: '16/9', background: '#111' }}>
                          <img src={n.imageUrl} alt={n.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                      <div style={{ padding: '12px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                          {n.sourceName || 'Comics'}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                          {n.title}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Detail Modal */}
        {selected && (
          <div
            onClick={() => setSelected(null)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: '680px', width: '100%', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '14px', padding: '24px', display: 'flex', flexWrap: 'wrap', gap: '20px', maxHeight: '85vh', overflowY: 'auto' }}
            >
              {selected.posterUrl && (
                <img src={selected.posterUrl} alt={selected.title} style={{ width: '180px', borderRadius: '8px', objectFit: 'cover', aspectRatio: '2/3' }} />
              )}
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                  MangaDex • {selected.releaseDate ? selected.releaseDate.slice(0, 4) : 'Series'}
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 12px 0' }}>
                  {selected.title}
                </h2>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.65, margin: '0 0 16px 0' }}>
                  {cleanDescription(selected.description || '') || 'No synopsis available.'}
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {selected.externalId && (
                    <a
                      href={`https://mangadex.org/title/${selected.externalId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ padding: '8px 16px', borderRadius: '999px', background: 'var(--color-primary)', color: '#fff', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}
                    >
                      Read on MangaDex ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    style={{ padding: '8px 16px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
