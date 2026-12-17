import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner, ErrorState } from '@/components';

export default function PersonDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [person, setPerson] = useState<any>(null);
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/v1/person/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error('Actor not found');
        return r.json();
      })
      .then((j) => {
        setPerson(j?.data || null);
        setError(null);
        if (j?.data?.name) {
          fetch(`/api/v1/discover?search=${encodeURIComponent(j.data.name)}&limit=4`)
            .then((nr) => nr.json())
            .then((nj) => setNews(Array.isArray(nj?.items) ? nj.items : []))
            .catch(() => {});
        }
      })
      .catch((e) => setError(e.message || 'Failed to load profile'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <AppShell>
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-12)' }}>
          <LoadingSpinner size="base" label="Loading actor profile..." />
        </div>
      </AppShell>
    );
  }

  if (error || !person) {
    return (
      <AppShell>
        <ErrorState title="Profile not found" description={error || 'Could not load actor details'} />
      </AppShell>
    );
  }

  const socials = [
    { label: 'IMDb', url: person.externalIds?.imdb },
    { label: 'Instagram', url: person.externalIds?.instagram },
    { label: 'X / Twitter', url: person.externalIds?.twitter },
    { label: 'Facebook', url: person.externalIds?.facebook },
  ].filter((s) => Boolean(s.url));

  return (
    <AppShell>
      <div style={{ maxWidth: 'var(--container-xl)', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
        <button
          type="button"
          onClick={() => navigate(-1)}
          style={{ marginBottom: 'var(--space-4)', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 'var(--text-xs)' }}
        >
          ← Back
        </button>

        {/* Profile Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-6)', marginBottom: 'var(--space-8)', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-xl)', padding: 'var(--space-6)' }}>
          <div style={{ width: '220px', flex: '0 0 220px', aspectRatio: '2/3', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: '#111' }}>
            {person.profileUrl && (
              <img src={person.profileUrl} alt={person.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
          </div>
          <div style={{ flex: 1, minWidth: '260px' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
              {person.knownFor || 'Acting'}
            </div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 10px 0' }}>
              {person.name}
            </h1>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '16px' }}>
              {person.birthday && <span>Born: {person.birthday}</span>}
              {person.placeOfBirth && <span>From: {person.placeOfBirth}</span>}
            </div>

            {socials.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ padding: '6px 12px', borderRadius: '999px', border: '1px solid var(--border-primary)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}
                  >
                    {s.label} ↗
                  </a>
                ))}
              </div>
            )}

            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
              {person.biography || 'No biography available.'}
            </p>
          </div>
        </div>

        {/* Known For / Filmography */}
        {Array.isArray(person.credits) && person.credits.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
              Known For &amp; Filmography
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px' }}>
              {person.credits.map((c: any, idx: number) => (
                <Link
                  key={`${c.id}-${idx}`}
                  to={`/${c.mediaType === 'tv' ? 'tv' : 'movies'}/${c.slug}`}
                  style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column' }}
                >
                  <div style={{ aspectRatio: '2/3', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-primary)', background: '#111', marginBottom: '6px' }}>
                    {c.posterUrl && <img src={c.posterUrl} alt={c.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                  {c.releaseDate && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.releaseDate.slice(0, 4)}</div>}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Latest News */}
        {news.length > 0 && (
          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
              Latest News on {person.name}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
              {news.map((n: any, idx: number) => (
                <Link
                  key={n.slug || idx}
                  to={`/articles/${n.slug}`}
                  style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-primary)', background: 'var(--bg-surface)', textDecoration: 'none' }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>{n.sourceName || 'News'}</div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>{n.title}</div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
