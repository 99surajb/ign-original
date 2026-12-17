import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSpinner, ErrorState } from '@/components';

interface PersonAiBrief {
  careerBrief: string;
  summaryPointers: string[];
  milestones: string[];
}

export default function PersonDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [person, setPerson] = useState<any>(null);
  const [aiBrief, setAiBrief] = useState<PersonAiBrief | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [showFullBio, setShowFullBio] = useState(false);
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setAiBrief(null);
    setShowFullBio(false);

    fetch(`/api/v1/person/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error('Actor not found');
        return r.json();
      })
      .then((j) => {
        const data = j?.data || null;
        setPerson(data);
        setError(null);

        if (data?.name) {
          fetch(`/api/v1/discover?search=${encodeURIComponent(data.name)}&limit=4`)
            .then((nr) => nr.json())
            .then((nj) => setNews(Array.isArray(nj?.items) ? nj.items : []))
            .catch(() => {});

          setAiLoading(true);
          fetch('/api/v1/ai/person-brief', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: data.id,
              name: data.name,
              biography: data.biography || '',
              knownFor: data.knownFor || 'Acting',
              upcomingTitles: (data.upcomingProjects || []).map((u: any) => u.title),
            }),
          })
            .then((ar) => (ar.ok ? ar.json() : null))
            .then((aj) => {
              if (aj) setAiBrief(aj);
            })
            .catch(() => {})
            .finally(() => setAiLoading(false));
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

  const upcomingProjects = Array.isArray(person.upcomingProjects) ? person.upcomingProjects : [];
  const credits = Array.isArray(person.credits) ? person.credits : [];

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
          <div style={{ flex: 1, minWidth: '280px' }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
              {person.knownFor || 'Acting'}
            </div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 10px 0' }}>
              {person.name}
            </h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '14px' }}>
              {person.birthday && <span>Born: <strong style={{ color: 'var(--text-secondary)' }}>{person.birthday}</strong></span>}
              {person.placeOfBirth && <span>From: <strong style={{ color: 'var(--text-secondary)' }}>{person.placeOfBirth}</strong></span>}
              {person.totalCredits > 0 && <span>Credits: <strong style={{ color: 'var(--text-secondary)' }}>{person.totalCredits}</strong></span>}
              {upcomingProjects.length > 0 && (
                <span>Upcoming: <strong style={{ color: 'var(--color-primary)' }}>{upcomingProjects.length} Projects</strong></span>
              )}
            </div>

            {socials.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '18px' }}>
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

            {/* TORN RING AI Career Brief & Summary Pointers */}
            <div style={{ background: 'rgba(191, 19, 19, 0.06)', border: '1px solid rgba(191, 19, 19, 0.28)', borderRadius: 'var(--radius-lg)', padding: '16px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  ✦ TORN RING AI Career Brief
                </span>
                {aiBrief?.milestones && aiBrief.milestones.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {aiBrief.milestones.map((m, idx) => (
                      <span key={idx} style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}>
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {aiLoading ? (
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Generating career brief &amp; key pointers...</div>
              ) : aiBrief ? (
                <>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', lineHeight: 1.6, margin: '0 0 12px 0' }}>
                    {aiBrief.careerBrief}
                  </p>
                  {aiBrief.summaryPointers && aiBrief.summaryPointers.length > 0 && (
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                        Career Summary Pointers
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {aiBrief.summaryPointers.map((pt, idx) => (
                          <li key={idx} style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                            {pt}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                  {person.biography ? `${person.biography.slice(0, 260)}...` : 'No biography available.'}
                </p>
              )}
            </div>

            {/* Collapsible Full Biography */}
            {person.biography && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowFullBio((v) => !v)}
                  style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border-primary)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {showFullBio ? 'Hide Full Biography ▴' : 'Read Full Biography ▾'}
                </button>
                {showFullBio && (
                  <p style={{ marginTop: '12px', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                    {person.biography}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Projects */}
        {upcomingProjects.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
              Upcoming Projects ({upcomingProjects.length})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '16px' }}>
              {upcomingProjects.map((u: any, idx: number) => (
                <Link
                  key={`up-${u.id}-${idx}`}
                  to={`/${u.mediaType === 'tv' ? 'tv' : 'movies'}/${u.slug}`}
                  style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', background: 'var(--bg-surface)', border: '1px solid var(--border-primary)', borderRadius: '10px', overflow: 'hidden' }}
                >
                  <div style={{ position: 'relative', aspectRatio: '2/3', background: '#111' }}>
                    {u.posterUrl ? (
                      <img src={u.posterUrl} alt={u.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '12px', padding: '10px', textAlign: 'center' }}>
                        {u.title}
                      </div>
                    )}
                    <span style={{ position: 'absolute', top: '8px', left: '8px', background: 'var(--color-primary)', color: '#fff', fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', letterSpacing: '0.05em' }}>
                      UPCOMING
                    </span>
                  </div>
                  <div style={{ padding: '10px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.title}</div>
                    {u.character && (
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '2px' }}>as {u.character}</div>
                    )}
                    {u.releaseDate && <div style={{ fontSize: '11px', color: 'var(--color-primary)', fontWeight: 600, marginTop: '4px' }}>{u.releaseDate}</div>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Known For / Filmography */}
        {credits.length > 0 && (
          <section style={{ marginBottom: 'var(--space-8)' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 'var(--space-4)' }}>
              Known For &amp; Filmography ({credits.length})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px' }}>
              {credits.map((c: any, idx: number) => (
                <Link
                  key={`${c.id}-${idx}`}
                  to={`/${c.mediaType === 'tv' ? 'tv' : 'movies'}/${c.slug}`}
                  style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column' }}
                >
                  <div style={{ aspectRatio: '2/3', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-primary)', background: '#111', marginBottom: '6px' }}>
                    {c.posterUrl && <img src={c.posterUrl} alt={c.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                  {c.character && (
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>as {c.character}</div>
                  )}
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
